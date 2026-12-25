// The profile: its shape and limits, bringing two devices together, and the data export.
import { load, stub } from "../helpers/unit.mjs";
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

const fake = globalThis.profileFake = {};
stub("@/lib/prisma", `const f = globalThis.profileFake;
const many = (name) => ({ findMany: async (q) => { f.asked.push([name, q]); return f[name] ?? []; } });
export const db = () => ({ learnerProfile: { findUnique: async (q) => { f.asked.push(["profile", q]); return f.row; } },
  contactMessage: many("messages"), aiRequestLog: many("ai"), aiTextErase: many("erased") });`);
stub("@/lib/assessment/server", "export const fullQuestions = async () => profileFake.forms;");
stub("@vercel/blob", "export const list = async (q) => profileFake.list(q); export const del = async () => {};");

const { profileSchema } = await load("lib/profile/schema.ts");
const { consentPart, mergeProfile } = await load("lib/profile/merge.ts");
const { exportAccount } = await load("lib/profile/export.ts");
const { cvFolder } = await load("lib/cv/file-owner.ts");

const base = {
  profile: { name: "Nadia", status: "student", education: "BSc", weeklyHours: 5, language: "en" },
  targetRoleId: "data-helper", cvConsent: true, ageConfirmed: true,
  cvProfile: { headline: "x", experience: [], education: [], allSkills: ["SQL"], certifications: [], languages: [], readAt: "" },
  cvFile: null, skillOrder: {}, confirmedSkills: [],
};
const change = (o, profile = {}) => ({ ...base, ...o, profile: { ...base.profile, ...profile } });
const ok = (o, profile) => profileSchema.safeParse(change(o, profile)).success;
const skill = (skillId, more = {}) => ({ skillId, confidence: "high", evidence: "", ...more });

/* ---------- Shape and limits ---------- */

test("a full profile and one from an older page are both accepted", () => {
  assert.ok(ok());
  const { ageConfirmed, skillOrder, ...older } = base;
  assert.ok(ageConfirmed && skillOrder);
  const got = profileSchema.parse(older);
  assert.ok(!("ageConfirmed" in got) && !("skillOrder" in got), "what was left out stays left out, so the saved value is kept");
});

test("a name is trimmed, needed and at most 120 characters", () => {
  assert.equal(profileSchema.parse(change({}, { name: "  Nadia " })).profile.name, "Nadia");
  assert.ok(ok({}, { name: "n".repeat(120) }));
  for (const name of ["", "   ", "n".repeat(121), null]) assert.ok(!ok({}, { name }), String(name));
});

test("weekly hours are a whole number from 0 to 80", () => {
  for (const weeklyHours of [0, 80]) assert.ok(ok({}, { weeklyHours }));
  for (const weeklyHours of [-1, 81, 2.5, "5", NaN]) assert.ok(!ok({}, { weeklyHours }), String(weeklyHours));
});

test("an unknown status is refused, and no target role is fine", () => {
  assert.ok(!ok({}, { status: "retired" }));
  assert.ok(ok({ targetRoleId: null }));
  assert.ok(!ok({ targetRoleId: "r".repeat(81) }));
});

test("each skill is saved once, with a known confidence, and at most 300", () => {
  assert.ok(ok({ confirmedSkills: Array.from({ length: 300 }, (_, i) => skill(`s${i}`)) }));
  assert.ok(!ok({ confirmedSkills: Array.from({ length: 301 }, (_, i) => skill(`s${i}`)) }));
  assert.ok(!ok({ confirmedSkills: [skill("sql"), skill("sql")] }));
  assert.ok(!ok({ confirmedSkills: [skill("")] }));
  assert.ok(!ok({ confirmedSkills: [skill("sql", { confidence: "sure" })] }));
});

test("a CV file must have a path our storage makes", () => {
  const file = (pathname) => ({ cvFile: { pathname, name: "cv.pdf", size: 1, type: "", uploadedAt: "" } });
  assert.ok(ok(file(`${cvFolder("nadia")}cv-Ab1.pdf`)));
  for (const path of ["cvs/../secret/cv-1.pdf", "other/abcdefgh/cv-1.pdf", "cvs/abcdefgh/cv-1.exe", "https://x.com/cvs/abcdefgh/cv-1.pdf", "cvs/abcdefgh/cv-1.pdf?x"]) assert.ok(!ok(file(path)), path);
});

test("a skill order holds at most 300 roles and 30 skills each", () => {
  const roles = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`r${i}`, ["sql"]]));
  assert.ok(ok({ skillOrder: roles(300) }));
  assert.ok(!ok({ skillOrder: roles(301) }));
  assert.ok(!ok({ skillOrder: { r: Array(31).fill("sql") } }));
});

/* ---------- Two devices ---------- */

test("changes to different fields on two devices are both kept", () => {
  assert.deepEqual(mergeProfile(base, change({}, { name: "Nadia R" }), change({ targetRoleId: "nurse" }, { weeklyHours: 9 })),
    { data: change({ targetRoleId: "nurse" }, { name: "Nadia R", weeklyHours: 9 }), kept: true, lost: false });
});

test("for the same field the saved change wins and the loss is told", () => {
  const { data, kept, lost } = mergeProfile(base, change({ targetRoleId: "cook" }), change({ targetRoleId: "nurse" }));
  assert.deepEqual([data.targetRoleId, kept, lost], ["nurse", false, true]);
});

test("one kept and one dropped change are both told", () => {
  const { data, kept, lost } = mergeProfile(base, change({ targetRoleId: "cook" }, { name: "B" }), change({}, { name: "C" }));
  assert.deepEqual([data.targetRoleId, data.profile.name, kept, lost], ["cook", "C", true, true]);
});

test("the same change on both devices is no conflict", () => {
  const both = change({ confirmedSkills: [skill("sql")] });
  assert.deepEqual(mergeProfile(base, both, both), { data: both, kept: false, lost: false });
});

test("without a base nothing local is kept, so deleted CV data stays deleted", () => {
  const saved = change({ cvConsent: false, cvProfile: null });
  assert.deepEqual(mergeProfile(null, change({}, { name: "B" }), saved), { data: saved, kept: false, lost: true });
});

test("the order of keys is not a change, the order of a list is", () => {
  const order = (skillOrder) => change({ skillOrder });
  assert.equal(mergeProfile(null, order({ a: ["x"], b: ["y"] }), order({ b: ["y"], a: ["x"] })).lost, false);
  assert.equal(mergeProfile(null, order({ a: ["x", "y"] }), order({ a: ["y", "x"] })).lost, true);
});

test("a field the page does not know keeps its saved value", () => {
  const older = change();
  delete older.skillOrder;
  const saved = change({ skillOrder: { nurse: ["care"] } });
  assert.deepEqual(mergeProfile(base, older, saved).data, saved);
});

test("only a new profile or a consent change alters the consent part of a version", () => {
  assert.equal(consentPart("1.2.0.5"), consentPart("1.2.0.9"));
  assert.notEqual(consentPart("1.2.0.5"), consentPart("1.2.3.5"));
  assert.equal(consentPart(null), null);
});

/* ---------- Export ---------- */

const user = { id: "nadia", name: "Nadia", email: " Nadia@Example.com ", emailVerified: true, createdAt: "2026-01-01" };
const question = (id, more) => ({ id, skillId: "sql", points: 1, prompt: `Prompt ${id}`, ...more });
beforeEach(() => {
  for (const k of Object.keys(fake)) delete fake[k];
  Object.assign(fake, {
    asked: [], row: null, list: async () => ({ blobs: [], hasMore: false }),
    forms: { A: [question("q1", { type: "mcq", options: ["Left", "Right"], answerIndex: 0 }), question("q2", { type: "short", rubric: "SECRET RUBRIC" }), question("q3", { type: "short", rubric: "SECRET RUBRIC" })], B: [question("q9", { type: "short" })] },
  });
  delete process.env.BLOB_READ_WRITE_TOKEN;
});

test("answers are exported in words, without keys, rubrics or questions not answered", async () => {
  fake.row = { name: "Nadia", cvFile: null, testResults: [{ roleId: "r", form: "A", answers: { q1: 1, q2: "My answer", q3: " " } }] };
  const out = await exportAccount(user);
  assert.deepEqual(out.testResults[0].answersInWords, [{ question: "Prompt q1", yourAnswer: "Right" }, { question: "Prompt q2", yourAnswer: "My answer" }]);
  assert.doesNotMatch(JSON.stringify(out), /SECRET|answerIndex|rubric|Prompt q3|Prompt q9/);
  assert.equal(out.profile.name, "Nadia");
});

test("a test's sheet is exported only as marks for written answers", async () => {
  fake.row = { cvFile: null, testSessions: [{ id: "s", sheet: { q1: { share: 1 }, q2: { share: 0.5, met: [true, false] }, q3: { share: null }, q4: { share: 0, out: true } } }, { id: "open", sheet: null }] };
  const { testSessions } = await exportAccount(user);
  assert.deepEqual(testSessions, [
    { id: "s", writtenAnswerMarks: [{ question: "q2", pointsCovered: 1, pointsPossible: 2 }, { question: "q3", waiting: true }, { question: "q4", leftOutOfScore: true }] },
    { id: "open", writtenAnswerMarks: [] },
  ]);
});

test("every query is limited to the person, and messages need a confirmed email", async () => {
  fake.messages = [{ id: "m" }];
  const out = await exportAccount(user);
  const where = (name) => fake.asked.find(([n]) => n === name)?.[1].where;
  assert.deepEqual([where("profile"), where("ai"), where("messages")], [{ authUserId: "nadia" }, { authUserId: "nadia" }, { email: "nadia@example.com" }]);
  assert.equal(out.contactMessages.length, 1);
  assert.deepEqual((await exportAccount({ ...user, emailVerified: false })).contactMessages, []);
});

test("someone without a saved profile still gets an export", async () => {
  const out = await exportAccount(user);
  assert.equal(out.profile, null);
  assert.deepEqual([out.skills, out.testResults, out.portfolio, out.storedCvFiles], [[], [], [], []]);
});

test("AI text counts as still stored only when it is not erased and not past 60 days", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-06-30T00:00:00Z") });
  fake.ai = [["new", "ai_text_20260629"], ["gone", "ai_text_20260629"], ["old", "ai_text_20260101"], ["never", null]].map(([id, textTable]) => ({ id, textTable, text: null }));
  fake.erased = [{ requestId: "gone" }];
  const { requests } = (await exportAccount(user)).aiRequests;
  assert.deepEqual(requests.map((r) => [r.id, r.textInBigQuery]), [["new", true], ["gone", false], ["old", false], ["never", false]]);
  assert.ok(requests.every((r) => !("textTable" in r)));
});

test("all CV files are listed over several pages, with an older one outside the folder", async () => {
  process.env.BLOB_READ_WRITE_TOKEN = "test";
  const folder = cvFolder("nadia"), old = "cvs/browser-id/cv-1.pdf";
  fake.row = { cvFile: { pathname: old } };
  fake.list = async ({ prefix, cursor }) => { assert.equal(prefix, folder); return cursor ? { blobs: [{ pathname: `${folder}b` }], hasMore: false } : { blobs: [{ pathname: `${folder}a` }], hasMore: true, cursor: "2" }; };
  assert.deepEqual((await exportAccount(user)).storedCvFiles.map((f) => f.pathname), [old, `${folder}a`, `${folder}b`]);
});

test("the export still works when file storage is down", async (t) => {
  t.mock.method(console, "error", () => {});
  process.env.BLOB_READ_WRITE_TOKEN = "test";
  fake.list = async () => { throw new Error("down"); };
  const out = await exportAccount(user);
  assert.match(out.storedCvFiles, /couldn't list your CV files/);
  assert.equal(out.signIn.id, "nadia");
});
