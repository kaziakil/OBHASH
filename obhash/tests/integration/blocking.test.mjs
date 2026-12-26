// A blocked account (blockedAt, set by an admin) is stopped in every place the plan lists, and keeps its own download and delete
import { call, db, learner, load, push, reset, role, route, setSharing, signIn } from "../helpers/server.mjs";
import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";

mock.method(console, "error", () => {}); // the failures below are on purpose
const BLOCKED = "This account is blocked. Contact us if you think this is a mistake.";
const ROLE = "junior-data-analyst";
const profile = await route("profile"), close = await route("account/close"), exporting = await route("account/export");
const interview = await route("interview"), session = await route("assessment/session/[id]");
const { accountState } = await load("lib/profile/server.ts");
const { admit } = await load("lib/agent/access.ts");
const { sendDueReminders } = await load("lib/reminders/server.ts");
const { readPublicResult } = await load("lib/uplift/public.ts");

const OLD = new Date("2026-01-01T00:00:00Z");
const row = (authUserId) => db.learnerProfile.findUnique({ where: { authUserId } });
const body = () => ({
  profile: { name: "Nadia Rahman", status: "student", education: "bachelor", weeklyHours: 5, language: "en" },
  targetRoleId: null, cvConsent: false, ageConfirmed: true, cvProfile: null, cvFile: null, confirmedSkills: [],
});
const blocked = (more = {}) => learner("blocked", { blockedAt: OLD, ...more });
const sessionEmail = globalThis.testDb.getSession;

beforeEach(async () => { await reset(); signIn("blocked", "Nadia"); });

test("blocked is a state of its own, and blocked wins over closed", async () => {
  await learner("open");
  await blocked({ deletionRequestedAt: OLD });
  assert.equal(await accountState("open"), "open");
  assert.equal(await accountState("blocked"), "blocked");
  await learner("closed", { deletionRequestedAt: OLD });
  assert.equal(await accountState("closed"), "closed");
});

test("the learner's own routes refuse a blocked account with the words for learners", async () => {
  await blocked();
  const r = await call(interview.GET);
  assert.equal(r.status, 403); assert.deepEqual(r.body, { error: BLOCKED });
  const s = await call(session.GET, { params: { id: "00000000-0000-7000-8000-000000000000" } });
  assert.equal(s.status, 403); assert.deepEqual(s.body, { error: BLOCKED });
});

test("the agent check refuses a blocked account and reads nothing", async () => {
  await blocked();
  const answer = await admit({ authUserId: "blocked", clientId: "some-app" }, "readiness", "readiness");
  assert.equal(answer, "This OBHASH account is blocked.");
  assert.equal(await db.agentCall.count(), 0);
});

test("GET /api/profile says blocked and sends no profile", async () => {
  await blocked();
  const r = await call(profile.GET);
  assert.equal(r.status, 200);
  assert.equal(r.body.profile, null); assert.equal(r.body.closed, true); assert.equal(r.body.blocked, true);
  assert.ok(!r.text.includes("Nadia Rahman"));
});

test("GET /api/profile for an open account still gives the profile, with no blocked flag", async () => {
  signIn("open", "Nadia");
  await learner("open", { name: "Nadia Rahman" });
  const r = await call(profile.GET);
  assert.equal(r.body.profile.profile.name, "Nadia Rahman");
  assert.equal(r.body.blocked, undefined);
});

test("PUT /api/profile changes nothing and says blocked", async () => {
  await blocked({ name: "Before" });
  const r = await call(profile.PUT, { json: body() });
  assert.equal(r.status, 403); assert.deepEqual(r.body, { error: BLOCKED, closed: true, blocked: true });
  assert.equal((await row("blocked")).name, "Before");
});

test("closing or reopening the account does not unblock it", async () => {
  await blocked();
  assert.equal((await call(close.PUT)).status, 200);
  assert.equal((await call(close.DELETE)).status, 200);
  assert.equal(await accountState("blocked"), "blocked");
  assert.ok((await row("blocked")).blockedAt);
});

test("the learner can still export their data", async () => {
  await blocked({ name: "Nadia Rahman" });
  globalThis.testDb.getSession = async () => ({ data: { user: { id: "blocked", name: "Nadia", email: "blocked@example.com", emailVerified: true, createdAt: OLD } } });
  try {
    const r = await call(exporting.GET);
    assert.equal(r.status, 200);
  } finally {
    globalThis.testDb.getSession = sessionEmail;
  }
});

test("a due reminder of a blocked account is skipped, and the reminder moves on", async () => {
  const { id: learnerId } = await blocked();
  await db.reminder.create({ data: { learnerId, days: [1, 3, 5], time: "18:00", timeZone: "Asia/Dhaka", nextAt: new Date(Date.now() - 1000) } });
  await db.pushDevice.create({ data: { endpoint: "https://fcm.googleapis.com/blocked", learnerId, p256dh: "p", auth: "a" } });
  const report = await sendDueReminders(new Date());
  assert.equal(report.sent, 0); assert.equal(report.skipped, 1);
  assert.equal(push.sent.length, 0);
  assert.equal(await db.reminder.count({ where: { nextAt: { gt: new Date() } } }), 1);
});

test("a shared before-and-after result of a blocked account is not public, and an open one is", async () => {
  await role(ROLE, ["sql"], { title: "Data--Helper" });
  setSharing(true);
  const result = { takenAt: "2026-01-01T00:00:00.000Z", scorePct: 40, bySkill: { sql: 40 }, integrity: { tabSwitches: 0, pastes: 0 } };
  const shared = (learnerId, publicId) => db.upliftReport.create({ data: { learnerId, roleId: ROLE, before: result, after: { ...result, scorePct: 70 }, cvMatchPct: 0, scoringVersion: 1, publicId, sharedAt: new Date(), displayName: "Nadia R." } });
  await shared((await blocked()).id, "A".repeat(22));
  await shared((await learner("open")).id, "B".repeat(22));
  assert.equal(await readPublicResult("A".repeat(22)), null);
  assert.notEqual(await readPublicResult("B".repeat(22)), null);
});
