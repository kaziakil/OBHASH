// The uplift report (public name, report shape, sharing rules) and the rules for a work sample.
import { load, stub } from "../helpers/unit.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";

stub("@/lib/prisma", "export const db = () => { globalThis.askedDb = true; throw new Error('Unit tests have no database'); };");
const { nameWithInitial } = await load("lib/uplift/name.ts");
const { bothTestsDone, publicResult, SHARING_OPEN } = await load("lib/uplift/shared.ts");
const { readPublicResult } = await load("lib/uplift/public.ts");
const { sharingProblem } = await load("lib/uplift/share.ts");
const { createReport } = await load("lib/uplift/server.ts");
const { SCORING_VERSION } = await load("lib/scoring.ts");
const { changeSchema, importSchema, itemSchema, MAX_ITEMS, oldItemSchema, removeSchema } = await load("lib/portfolio/schema.ts");
const { today } = await load("lib/portfolio/today.ts");

/* ---------- Public name ---------- */

test("a public name is the first name and one letter", () => {
  for (const [full, name] of [["Nadia Rahman", "Nadia R."], ["  Nadia   Islam  rahman ", "Nadia R."], ["Nadia", "Nadia"], ["Md. Karim Uddin", "Karim U."], ["Dr Nadia", "Nadia"], ["Md", "Md"], ["করিম মিয়া", "করিম মি."]]) assert.equal(nameWithInitial(full), name, full);
  assert.equal(nameWithInitial("a".repeat(100)).length, 40);
});

test("an empty name, an email, a link, a phone number or code is never shown", () => {
  for (const full of ["", "   ", "Md Dr", "nadia@example.com", "https://example.com/n", "Nadia 01712345678", "<b>Nadia</b>"]) assert.equal(nameWithInitial(full), null, full);
});

test("a phone number in Bangla digits is never shown", () => {
  assert.equal(nameWithInitial("০১৭১২৩৪৫৬৭৮ নাদিয়া"), null);
});

/* ---------- Report ---------- */

const saved = (form, takenAt, scorePct, more = {}) => ({
  form, takenAt: new Date(takenAt), scorePct, scoringVersion: SCORING_VERSION, bySkill: { sql: scorePct },
  answers: { q1: "PRIVATE" }, integrity: { tabSwitches: 2, ip: "PRIVATE" }, ...more,
});
/** What createReport saves for these results, or null */
async function reportFrom(...results) {
  let made = null;
  const rows = (list) => ({ findMany: async () => list });
  await createReport({
    testResult: rows(results), learnerSkill: rows([{ skillId: "sql" }]), roleSkill: rows([{ skillId: "sql", importance: "core" }, { skillId: "excel", importance: "useful" }]),
    upliftReport: { create: async ({ data }) => { made = data; } },
  }, "learner", "role");
  return made;
}

test("a report keeps the numbers of both tests and nothing private", async () => {
  const made = await reportFrom(saved("B", "2026-02-01", 75), saved("A", "2026-01-01", 40));
  const test = (takenAt, scorePct) => ({ takenAt: `${takenAt}T00:00:00.000Z`, scorePct, bySkill: { sql: scorePct }, integrity: { tabSwitches: 2, pastes: 0 } });
  assert.deepEqual(made, { learnerId: "learner", roleId: "role", scoringVersion: SCORING_VERSION, before: test("2026-01-01", 40), after: test("2026-02-01", 75), cvMatchPct: 75 });
});

test("no report is made from one test, a re-test before the baseline, or two ways of scoring", async () => {
  assert.equal(await reportFrom(saved("A", "2026-01-01", 40)), null);
  assert.equal(await reportFrom(saved("B", "2026-02-01", 40)), null);
  assert.equal(await reportFrom(saved("A", "2026-02-01", 40), saved("B", "2026-01-01", 75)), null);
  assert.equal(await reportFrom(saved("A", "2026-01-01", 40, { scoringVersion: SCORING_VERSION - 1 }), saved("B", "2026-02-01", 75)), null);
});

test("both tests are done only when the re-test is not older than the baseline", () => {
  const at = (takenAt) => ({ takenAt });
  assert.ok(bothTestsDone(at("2026-01-01"), at("2026-02-01")));
  assert.ok(bothTestsDone(at("2026-01-01"), at("2026-01-01")));
  for (const [a, b] of [[at("2026-02-01"), at("2026-01-01")], [null, at("2026-01-01")], [at("2026-01-01"), null], [null, null]]) assert.equal(bothTestsDone(a, b), false);
});

test("a public result copies only the listed fields and the skills it uses", () => {
  const full = (takenAt, scorePct) => ({ takenAt: `${takenAt}T10:11:12.000Z`, scorePct, bySkill: { sql: scorePct }, email: "PRIVATE", answers: { q: "PRIVATE" }, integrity: { tabSwitches: 2, pastes: 1, ip: "PRIVATE" } });
  const shown = (date, scorePct) => ({ date, scorePct, bySkill: { sql: scorePct }, integrity: { tabSwitches: 2, pastes: 1 } });
  assert.deepEqual(publicResult({ before: full("2026-01-01", 40), after: full("2026-02-01", 75), note: "PRIVATE" }, null, "Data helper", [{ id: "sql", name: "SQL", note: "PRIVATE" }, { id: "excel", name: "Excel" }]),
    { name: null, roleTitle: "Data helper", before: shown("2026-01-01", 40), after: shown("2026-02-01", 75), skillNames: { sql: "SQL" } });
});

test("while sharing is closed no report can be shared and no link opens", { skip: SHARING_OPEN && "sharing is open" }, async () => {
  globalThis.askedDb = false;
  assert.match(await sharingProblem({ learnerId: "a", roleId: "r", scoringVersion: SCORING_VERSION }), /not open yet/);
  assert.equal(await readPublicResult("A".repeat(22)), null);
  assert.equal(globalThis.askedDb, false, "the database is not even asked");
});

test("an odd link id opens nothing and never reaches the database", async () => {
  globalThis.askedDb = false;
  for (const id of ["", "x", "A".repeat(21), "A".repeat(23), "%".repeat(22), `${"A".repeat(22)}\n`]) assert.equal(await readPublicResult(id), null, id);
  assert.equal(globalThis.askedDb, false);
});

/* ---------- Work samples ---------- */

const good = { title: "Sales sheet", date: "2024-05-01" };
/** The first message for a field, or null */
const problem = (change) => itemSchema.safeParse({ ...good, ...change }).error?.issues[0].message ?? null;
const names = (n) => Array.from({ length: n }, (_, i) => `skill ${i}`);

test("a work sample needs only a title and a date", () => {
  assert.deepEqual(itemSchema.parse({ ...good, title: "  Sales sheet " }), { ...good, summary: "", skillIds: [], skillNames: [], url: null });
  assert.match(problem({ title: "   " }), /Give your work sample a title/);
});

test("a title has at most 100 characters and a summary 1000", () => {
  assert.equal(problem({ title: "t".repeat(100), summary: "s".repeat(1000) }), null);
  assert.match(problem({ title: "t".repeat(101) }), /100 characters/);
  assert.match(problem({ summary: "s".repeat(1001) }), /1000 characters/);
});

test("a link is optional, and must be https without sign-in details", () => {
  for (const url of [null, undefined, "", "  ", "https://example.com/a", "HTTPS://example.com"]) assert.equal(problem({ url }), null, String(url));
  for (const url of ["http://example.com", "example.com", "javascript:alert(1)", "data:text/html,x"]) assert.match(problem({ url }), /must start with https/, url);
  assert.match(problem({ url: "https://" }), /not complete/);
  for (const url of ["https://name:pass@site.com", "https://name@site.com"]) assert.match(problem({ url }), /sign-in details/, url);
  const long = (n) => "https://example.com/".padEnd(n, "a");
  assert.equal(problem({ url: long(500) }), null);
  assert.match(problem({ url: long(501) }), /too long/);
});

test("a date is a real day from 1950 to today, with one day of room for time zones", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-03-10T20:00:00Z") });
  for (const date of ["1950-01-01", "2026-03-10", "2026-03-11"]) assert.equal(problem({ date }), null, date);
  assert.match(problem({ date: "1949-12-31" }), /1950 or later/);
  assert.match(problem({ date: "2026-03-12" }), /not in the future/);
  for (const date of ["", "soon", "2026-02-30", "10/03/2026"]) assert.match(problem({ date }), /Choose the day/, date);
});

test("a work sample holds up to 8 skills in all, 80 characters each", () => {
  assert.equal(problem({ skillIds: names(4), skillNames: names(4) }), null);
  for (const change of [{ skillIds: names(4), skillNames: names(5) }, { skillIds: names(9) }, { skillNames: names(9) }]) assert.match(problem(change), /up to 8/);
  assert.equal(problem({ skillNames: ["x".repeat(80)] }), null);
  assert.ok(problem({ skillNames: ["x".repeat(81)] }) && problem({ skillNames: [" "] }));
});

test("a change or removal may say which version it started from", () => {
  const updatedAt = "2026-12-24T10:00:00.123Z";
  assert.equal(changeSchema.parse({ ...good, updatedAt }).updatedAt, updatedAt);
  assert.equal(changeSchema.parse(good).updatedAt, undefined);
  assert.ok(!changeSchema.safeParse({ ...good, skillIds: names(4), skillNames: names(5) }).success, "the shared rules still count");
  assert.equal(removeSchema.parse({ updatedAt }).updatedAt, updatedAt);
  for (const nothing of [null, undefined, {}]) assert.equal(removeSchema.parse(nothing)?.updatedAt, undefined);
  for (const schema of [changeSchema, removeSchema]) assert.ok(!schema.safeParse({ ...good, updatedAt: "yesterday" }).success);
});

test("an item from an older version is always imported, with its long title kept in the text", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-03-10T12:00:00Z") });
  assert.deepEqual(oldItemSchema.parse({ id: "a", title: " ", summary: 5, skills: "x", date: "soon" }), { importKey: "a", title: "Work sample", summary: "", skillNames: [], date: "2026-03-10" });
  const long = "t".repeat(150), got = oldItemSchema.parse({ id: "a", title: long, summary: "More", skills: [" SQL ", "", "x".repeat(90)], date: "2024-05-01" });
  assert.deepEqual([got.title.length, got.title.at(-1), got.summary, got.date], [100, "…", `${long}\n\nMore`, "2024-05-01"]);
  assert.deepEqual(got.skillNames, ["SQL", "x".repeat(80)]);
  for (const date of ["1949-01-01", "2999-01-01"]) assert.equal(oldItemSchema.parse({ id: "a", title: "A", date }).date, "2026-03-10");
});

test("an import holds 1 to 50 items", () => {
  const items = (n) => importSchema.safeParse({ items: Array(n).fill({}) }).success;
  assert.ok(items(1) && items(MAX_ITEMS));
  assert.ok(!items(0) && !items(MAX_ITEMS + 1));
});

test("today is the learner's day, not the UTC one", (t) => {
  const was = process.env.TZ;
  t.after(() => { if (was === undefined) delete process.env.TZ; else process.env.TZ = was; });
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-01-01T20:00:00Z") });
  process.env.TZ = "Asia/Dhaka";
  assert.equal(today(), "2026-01-02");
  process.env.TZ = "America/New_York";
  assert.equal(today(), "2026-01-01");
});
