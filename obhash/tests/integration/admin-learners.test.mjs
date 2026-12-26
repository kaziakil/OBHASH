// The admin learner list and one learner's details: search, filters, pages, what is left out, and the log of opening one
import { call, db, learner, reset, role, route } from "../helpers/server.mjs";
import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { hashPassword } from "better-auth/crypto";

process.env.ADMIN_AUTH_SECRET = "test-admin-secret-1234567890-abcdefgh";
const session = await route("admin/session"), list = await route("admin/learners"), one = await route("admin/learners/[id]");
const PASSWORD = "right-password-1234567890", HASH = await hashPassword(PASSWORD); // slow on purpose, so only once
const OLD = new Date("2026-01-01T00:00:00Z"), DAY = 86_400_000;
const UID = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`; // a uuid, as the sign-in table holds
let net = 0;

/** Signs an admin in and returns the headers for the admin routes */
async function signedIn() {
  await db.adminUser.create({ data: { id: "boss", name: "boss@example.com", email: "boss@example.com", role: "admin",
    accounts: { create: { id: "acc-boss", accountId: "boss", providerId: "credential", password: HASH } } } });
  const r = await call(session.PUT, { method: "PUT", json: { email: "boss@example.com", password: PASSWORD }, headers: { "x-forwarded-for": `10.2.${++net}.1` } });
  assert.equal(r.status, 200, r.text);
  return { cookie: r.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ") };
}
/** Makes the sign-in table of Neon Auth, as it is in the live database (id and email are all we use) */
async function authTable(rows) {
  await db.$executeRawUnsafe(`CREATE SCHEMA IF NOT EXISTS neon_auth`);
  await db.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS neon_auth."user" ("id" uuid PRIMARY KEY, "email" text NOT NULL)`);
  for (const [id, email] of rows) await db.$executeRawUnsafe(`INSERT INTO neon_auth."user" ("id", "email") VALUES ($1::uuid, $2)`, id, email);
}

beforeEach(reset);
afterEach(async () => { await db.$executeRawUnsafe(`DROP SCHEMA IF EXISTS neon_auth CASCADE`); }); // reset() empties only the public tables

test("without the sign-in table, names still show and the page is told emails are unavailable", async () => {
  const h = await signedIn();
  await learner(UID(1), { name: "Nadia Rahman" });
  const r = await call(list.GET, { headers: h });
  assert.equal(r.status, 200);
  assert.equal(r.body.emailsAvailable, false);
  assert.deepEqual(r.body.rows.map((x) => [x.name, x.email]), [["Nadia Rahman", null]]);
});

test("search finds by part of the name and of the email, and % and _ are plain characters", async () => {
  const h = await signedIn();
  await authTable([[UID(1), "nadia.rahman@example.com"], [UID(2), "karim_ali@example.com"], [UID(3), "other@example.com"]]);
  await learner(UID(1), { name: "Nadia Rahman" }); await learner(UID(2), { name: "Karim Ali" }); await learner(UID(3), { name: "Sara 100% Sure" });
  const names = async (q) => (await call(list.GET, { headers: h, query: { q } })).body.rows.map((x) => x.name).sort();
  assert.deepEqual(await names("nadia"), ["Nadia Rahman"]);
  assert.deepEqual(await names("karim_ali"), ["Karim Ali"]);
  assert.deepEqual(await names("100%"), ["Sara 100% Sure"]);
  assert.deepEqual(await names("%"), ["Sara 100% Sure"]);
  assert.deepEqual(await names("_"), ["Karim Ali"]);
  const nadia = (await call(list.GET, { headers: h, query: { q: "nadia" } })).body;
  assert.equal(nadia.emailsAvailable, true);
  assert.equal(nadia.rows[0].email, "nadia.rahman@example.com");
});

test("a page holds 25, newest first, and page 2 repeats nobody from page 1", async () => {
  const h = await signedIn();
  for (let i = 0; i < 30; i++) await learner(UID(100 + i), { name: `Learner ${i}`, createdAt: new Date(OLD.getTime() + i * DAY) });
  const p1 = await call(list.GET, { headers: h, query: { page: "1" } }), p2 = await call(list.GET, { headers: h, query: { page: "2" } });
  assert.equal(p1.body.rows.length, 25); assert.equal(p2.body.rows.length, 5);
  assert.deepEqual([p1.body.total, p1.body.pages, p2.body.page], [30, 2, 2]);
  assert.equal(p1.body.rows[0].name, "Learner 29");
  const first = new Set(p1.body.rows.map((x) => x.id));
  assert.equal(p2.body.rows.some((x) => first.has(x.id)), false);
});

test("each state filter gives the right learners, and an unknown state means all", async () => {
  const h = await signedIn();
  await learner(UID(1), { name: "Open" });
  await learner(UID(2), { name: "Closed", deletionRequestedAt: OLD });
  await learner(UID(3), { name: "Blocked", blockedAt: OLD });
  await learner(UID(4), { name: "Both", blockedAt: OLD, deletionRequestedAt: OLD });
  const shown = async (state) => (await call(list.GET, { headers: h, query: { state } })).body.rows.map((x) => x.name).sort();
  assert.deepEqual(await shown("active"), ["Open"]);
  assert.deepEqual(await shown("closed"), ["Closed"]);
  assert.deepEqual(await shown("blocked"), ["Blocked", "Both"]);
  assert.deepEqual(await shown("all"), ["Blocked", "Both", "Closed", "Open"]);
  assert.deepEqual(await shown("nonsense"), ["Blocked", "Both", "Closed", "Open"]);
  const both = (await call(list.GET, { headers: h, query: { state: "blocked" } })).body.rows.find((x) => x.name === "Both");
  assert.equal(both.state, "blocked");
});

test("nothing private reaches an admin answer: no CV, answer, evidence, reflection, turn, chat, portfolio, push address or auth id", async () => {
  const h = await signedIn();
  await authTable([[UID(7), "leak@example.com"]]);
  const p = await learner(UID(7), {
    name: "Leak Test", cvConsent: true, cvProfile: { headline: "SECRET-CV" },
    cvFile: { pathname: "SECRET-CVFILE/path.pdf", name: "SECRET-FILE-NAME.pdf", size: 4, type: "pdf", uploadedAt: "2026-01-01" },
    skills: { create: { skillId: "sql", confidence: "high", evidence: "SECRET-EVIDENCE", position: 0 } },
  });
  const role = "junior-data-analyst";
  await db.testSession.create({ data: { learnerId: p.id, roleId: role, form: "A", deadline: new Date(), answers: { q1: "SECRET-ANSWER" }, sheet: { q1: 1 } } });
  await db.testResult.create({ data: { learnerId: p.id, roleId: role, form: "A", takenAt: OLD, scorePct: 50, bySkill: { sql: 50 }, answers: { q1: "SECRET-ANSWER" }, integrity: { tabSwitches: 2, pastes: 1, webcam: "SECRET-WEBCAM" }, scoringVersion: 1 } });
  await db.interviewSession.create({ data: { learnerId: p.id, roleId: role, mode: "text", questionIds: [], turns: { 0: { answer: "SECRET-TURN" } }, scorePct: 60 } });
  const lesson = await db.lesson.create({ data: { skillId: "sql", position: 1, kind: "learn", title: "Lesson", why: "why", body: "body", minutes: 5, checklist: [] } });
  await db.lessonProgress.create({ data: { learnerId: p.id, lessonId: lesson.id, doneAt: OLD, seconds: 600, reflection: "SECRET-REFLECTION" } });
  await db.portfolioItem.create({ data: { learnerId: p.id, title: "SECRET-PORTFOLIO", doneOn: OLD, skillIds: [], otherSkills: [] } });
  await db.pushDevice.create({ data: { endpoint: "https://SECRET-PUSH.example/endpoint", learnerId: p.id, p256dh: "SECRET-PUSHKEY", auth: "a" } });
  await db.aiRequestLog.create({ data: { authUserId: UID(7), feature: "assistant", requestedModel: "m", durationMs: 1, status: "ok", environment: "test", text: { create: { input: "SECRET-CHAT", output: "SECRET-CHAT-OUT" } } } });
  const markers = ["SECRET", UID(7)];
  for (const r of [await call(list.GET, { headers: h }), await call(one.GET, { headers: h, params: { id: p.id } })]) {
    assert.equal(r.status, 200);
    for (const m of markers) assert.ok(!r.text.includes(m), `found ${m}`);
  }
});

test("a learner's page shows every section, and opening it is logged once in 15 minutes", async () => {
  const h = await signedIn();
  await role(); // the role and its skills, as the seed makes them
  await db.skill.update({ where: { id: "sql" }, data: { name: "SQL" } });
  const p = await learner(UID(8), { name: "Full", targetRoleId: "junior-data-analyst", cvConsent: true, cvFile: { pathname: "x.pdf" } });
  await db.learnerSkill.create({ data: { learnerId: p.id, skillId: "sql", confidence: "high", evidence: "e", position: 0 } });
  await db.testResult.create({ data: { learnerId: p.id, roleId: "junior-data-analyst", form: "A", takenAt: OLD, scorePct: 70, bySkill: {}, answers: {}, integrity: { tabSwitches: 2, pastes: 1 }, scoringVersion: 1 } });
  await db.upliftReport.create({ data: { learnerId: p.id, roleId: "junior-data-analyst", before: { scorePct: 40 }, after: { scorePct: 70 }, cvMatchPct: 0, scoringVersion: 1 } });
  const lesson = await db.lesson.create({ data: { skillId: "sql", position: 1, kind: "learn", title: "Lesson", why: "why", body: "body", minutes: 5, checklist: [] } });
  await db.lessonProgress.create({ data: { learnerId: p.id, lessonId: lesson.id, doneAt: OLD, seconds: 600 } });
  await db.interviewSession.create({ data: { learnerId: p.id, roleId: "junior-data-analyst", mode: "text", questionIds: [], scorePct: 60 } });
  await db.reminder.create({ data: { learnerId: p.id, days: [1], time: "08:00", timeZone: "Asia/Dhaka", nextAt: OLD } });
  const r = await call(one.GET, { headers: h, params: { id: p.id } });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.skills, ["SQL"]);
  assert.deepEqual([r.body.tests[0].scorePct, r.body.tests[0].windowChanges, r.body.tests[0].pastes], [70, 2, 1]);
  assert.deepEqual(r.body.uplift.map((u) => [u.before, u.after]), [[40, 70]]);
  assert.deepEqual(r.body.learning, { lessonsDone: 1, minutes: 10 });
  assert.equal(r.body.interviews[0].scorePct, 60);
  assert.deepEqual(r.body.account, { cvRead: true, cvFileKept: true, reminders: true });
  assert.equal(r.body.targetRole, "Junior Data Analyst");
  await call(one.GET, { headers: h, params: { id: p.id } });
  assert.equal(await db.adminLog.count({ where: { action: "view", targetId: p.id } }), 1);
  await db.adminLog.updateMany({ data: { createdAt: new Date(Date.now() - 16 * 60_000) } });
  await call(one.GET, { headers: h, params: { id: p.id } });
  assert.equal(await db.adminLog.count({ where: { action: "view", targetId: p.id } }), 2);
});

test("a wrong id and an unknown one are both 404, and write no log row", async () => {
  const h = await signedIn();
  for (const id of ["not-an-id", UID(999)]) {
    const r = await call(one.GET, { headers: h, params: { id } });
    assert.equal(r.status, 404); assert.deepEqual(r.body, { error: "No learner with this id." });
  }
  assert.equal(await db.adminLog.count(), 0);
});

test("a learner with nothing yet gets empty sections, not missing ones", async () => {
  const h = await signedIn();
  const p = await learner(UID(9), { name: "New" });
  const r = await call(one.GET, { headers: h, params: { id: p.id } });
  assert.equal(r.status, 200);
  assert.deepEqual([r.body.skills, r.body.tests, r.body.unfinishedTests, r.body.uplift, r.body.interviews], [[], [], [], [], []]);
  assert.deepEqual(r.body.learning, { lessonsDone: 0, minutes: 0 });
  assert.equal(r.body.targetRole, null);
});
