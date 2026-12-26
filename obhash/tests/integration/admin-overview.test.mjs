// The admin's numbers and top roles, and the contact messages: paging, marking as answered, and the log of each change
import { call, db, learner, reset, role, route } from "../helpers/server.mjs";
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { hashPassword } from "better-auth/crypto";

process.env.ADMIN_AUTH_SECRET = "test-admin-secret-1234567890-abcdefgh";
const session = await route("admin/session"), overviewRoute = await route("admin/overview"), messages = await route("admin/messages");
const message = await route("admin/messages/[id]");
const PASSWORD = "right-password-1234567890", HASH = await hashPassword(PASSWORD);
const DAY = 86_400_000, OLD = new Date("2026-01-01T00:00:00Z");
const UID = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
let net = 0;

async function signedIn() {
  await db.adminUser.create({ data: { id: "boss", name: "boss@example.com", email: "boss@example.com", role: "admin",
    accounts: { create: { id: "acc-boss", accountId: "boss", providerId: "credential", password: HASH } } } });
  const r = await call(session.PUT, { method: "PUT", json: { email: "boss@example.com", password: PASSWORD }, headers: { "x-forwarded-for": `10.4.${++net}.1` } });
  assert.equal(r.status, 200, r.text);
  return { cookie: r.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ") };
}
const LOG = { feature: "assistant", requestedModel: "m", durationMs: 1, environment: "test" };

beforeEach(reset);

test("the numbers are right for a small set, and a role shows only from 10 learners", async () => {
  const h = await signedIn();
  await role("small", ["sql"], { title: "Small--Role" });
  await role("junior-data-analyst", ["sql"]);
  for (let i = 0; i < 3; i++) await learner(UID(10 + i), { name: `New ${i}` });
  await learner(UID(20), { name: "Old", createdAt: new Date(Date.now() - 30 * DAY) });
  await learner(UID(21), { name: "Closed", deletionRequestedAt: OLD });
  await learner(UID(22), { name: "Blocked", blockedAt: OLD });
  await learner(UID(23), { name: "Blocked and closed", blockedAt: OLD, deletionRequestedAt: OLD });
  for (let i = 0; i < 9; i++) await learner(UID(100 + i), { name: `Small ${i}`, targetRoleId: "small" });
  for (let i = 0; i < 10; i++) await learner(UID(200 + i), { name: `Analyst ${i}`, targetRoleId: "junior-data-analyst" });
  for (let i = 0; i < 12; i++) await learner(UID(300 + i), { name: `Other ${i}`, targetRoleId: "other" });
  const p = await learner(UID(400), { name: "Tester" });
  await db.testResult.create({ data: { learnerId: p.id, roleId: "small", form: "A", takenAt: new Date(), scorePct: 50, bySkill: {}, answers: {}, integrity: {}, scoringVersion: 1 } });
  await db.testResult.create({ data: { learnerId: p.id, roleId: "junior-data-analyst", form: "A", takenAt: new Date(Date.now() - 10 * DAY), scorePct: 50, bySkill: {}, answers: {}, integrity: {}, scoringVersion: 1 } });
  await db.contactMessage.create({ data: { name: "A", email: "a@example.com", topic: "learner", message: "m1" } });
  await db.contactMessage.create({ data: { name: "B", email: "b@example.com", topic: "learner", message: "m2" } });
  await db.contactMessage.create({ data: { name: "C", email: "c@example.com", topic: "learner", message: "m3", handledAt: OLD } });
  await db.aiRequestLog.create({ data: { ...LOG, feature: "assistant", status: "error" } });
  await db.aiRequestLog.create({ data: { ...LOG, feature: "cv", status: "error" } });
  await db.aiRequestLog.create({ data: { ...LOG, feature: "cv", status: "error", createdAt: new Date(Date.now() - 2 * DAY) } });
  await db.aiRequestLog.create({ data: { ...LOG, feature: "cv", status: "ok" } });

  const r = await call(overviewRoute.GET, { headers: h });
  assert.equal(r.status, 200);
  assert.equal(r.body.learners, 3 + 1 + 1 + 1 + 1 + 9 + 10 + 12 + 1);
  assert.equal(r.body.newLearners, 3 + 1 + 1 + 1 + 1 + 9 + 10 + 12 + 1 - 1);
  assert.equal(r.body.closed, 1);
  assert.equal(r.body.blocked, 2);
  assert.equal(r.body.testsWeek, 1);
  assert.equal(r.body.messagesWaiting, 2);
  assert.equal(r.body.failedAi, 2);
  assert.deepEqual(r.body.topRoles, [{ id: "junior-data-analyst", title: "Junior Data Analyst", learners: 10 }]);
});

test("the top roles keep the ten biggest, with the title shown the way the app shows it", async () => {
  const h = await signedIn();
  for (let r = 0; r < 11; r++) {
    await role(`role-${r}`, ["sql"], { title: `Role ${r}--Team` });
    for (let i = 0; i < 10 + r; i++) await learner(UID(1000 + r * 100 + i), { name: `L${r}-${i}`, targetRoleId: `role-${r}` });
  }
  const top = (await call(overviewRoute.GET, { headers: h })).body.topRoles;
  assert.equal(top.length, 10);
  assert.equal(top[0].id, "role-10"); assert.equal(top[0].learners, 20); assert.equal(top[0].title, "Role 10: Team");
  assert.ok(!top.some((t) => t.id === "role-0"));
});

test("messages: waiting ones come first, then the newest, 25 to a page with nobody repeated", async () => {
  const h = await signedIn();
  for (let i = 0; i < 30; i++) {
    const waiting = i < 4;
    await db.contactMessage.create({ data: { name: `N${i}`, email: `n${i}@example.com`, topic: "learner", message: `m${i}`,
      createdAt: waiting ? new Date(OLD.getTime() + i * 1000) : new Date(Date.now() - (i + 1) * DAY), handledAt: waiting ? null : OLD } });
  }
  const p1 = await call(messages.GET, { headers: h, query: { page: "1" } }), p2 = await call(messages.GET, { headers: h, query: { page: "2" } });
  assert.deepEqual([p1.body.rows.length, p2.body.rows.length, p1.body.total, p1.body.pages], [25, 5, 30, 2]);
  assert.deepEqual(p1.body.rows.slice(0, 4).map((m) => m.handledAt), [null, null, null, null]);
  assert.equal(p1.body.rows[0].name, "N3"); // newest of the waiting ones
  assert.ok(p1.body.rows.slice(4).every((m) => m.handledAt !== null));
  const first = new Set(p1.body.rows.map((m) => m.id));
  assert.equal(p2.body.rows.some((m) => first.has(m.id)), false);
});

test("marking a message answered sets the date, undoing clears it, each change is logged, and a repeat adds no row", async () => {
  const h = await signedIn();
  const m = await db.contactMessage.create({ data: { name: "Ask", email: "ask@example.com", topic: "employer", message: "Hi" } });
  const put = (handled) => call(message.PUT, { method: "PUT", json: { handled }, headers: h, params: { id: m.id } });
  assert.deepEqual((await put(true)).body, { ok: true });
  const answered = (await db.contactMessage.findUnique({ where: { id: m.id } })).handledAt;
  assert.ok(answered);
  await put(true);
  assert.equal((await db.contactMessage.findUnique({ where: { id: m.id } })).handledAt.getTime(), answered.getTime());
  await put(false);
  assert.equal((await db.contactMessage.findUnique({ where: { id: m.id } })).handledAt, null);
  assert.deepEqual((await db.adminLog.findMany({ orderBy: { createdAt: "asc" } })).map((l) => [l.action, l.targetId, l.adminEmail]),
    [["message_handled", m.id, "boss@example.com"], ["message_reopened", m.id, "boss@example.com"]]);
});

test("a wrong message id is 404, a wrong body is 400, and neither writes a log row", async () => {
  const h = await signedIn();
  const m = await db.contactMessage.create({ data: { name: "Ask", email: "ask@example.com", topic: "employer", message: "Hi" } });
  assert.equal((await call(message.PUT, { method: "PUT", json: { handled: true }, headers: h, params: { id: "nope" } })).status, 404);
  assert.equal((await call(message.PUT, { method: "PUT", json: { handled: true }, headers: h, params: { id: "00000000-0000-4000-8000-000000000999" } })).status, 404);
  assert.equal((await call(message.PUT, { method: "PUT", json: { handled: "yes" }, headers: h, params: { id: m.id } })).status, 400);
  assert.equal(await db.adminLog.count(), 0);
});
