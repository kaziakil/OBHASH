// The admin's block, unblock and delete of a learner: what is logged, what changes, and what is left alone
import { blob, call, db, learner, load, reset, route } from "../helpers/server.mjs";
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { hashPassword } from "better-auth/crypto";

process.env.ADMIN_AUTH_SECRET = "test-admin-secret-1234567890-abcdefgh";
const session = await route("admin/session"), one = await route("admin/learners/[id]"), block = await route("admin/learners/[id]/block");
const { cvFolder } = await load("lib/cv/file-owner.ts");
const PASSWORD = "right-password-1234567890", HASH = await hashPassword(PASSWORD);
const OLD = new Date("2026-01-01T00:00:00Z");
const UID = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
let net = 0;

async function signedIn() {
  await db.adminUser.create({ data: { id: "boss", name: "boss@example.com", email: "boss@example.com", role: "admin",
    accounts: { create: { id: "acc-boss", accountId: "boss", providerId: "credential", password: HASH } } } });
  const r = await call(session.PUT, { method: "PUT", json: { email: "boss@example.com", password: PASSWORD }, headers: { "x-forwarded-for": `10.3.${++net}.1` } });
  assert.equal(r.status, 200, r.text);
  return { cookie: r.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ") };
}
const setBlock = (h, id, json) => call(block.PUT, { method: "PUT", json, headers: h, params: { id } });
const removeLearner = (h, id, json) => call(one.DELETE, { method: "DELETE", json, headers: h, params: { id } });

beforeEach(reset);

test("blocking logs the admin, the learner and the reason; another learner stays unchanged", async () => {
  const h = await signedIn();
  const target = await learner(UID(1), { name: "Target" });
  const other = await learner(UID(2), { name: "Other" });
  const otherBefore = await db.learnerProfile.findUnique({ where: { id: other.id } });
  const r = await setBlock(h, target.id, { blocked: true, reason: "Spam signups" });
  assert.equal(r.status, 200); assert.deepEqual(r.body, { ok: true });
  const logs = await db.adminLog.findMany({ where: { action: "block" } });
  assert.equal(logs.length, 1);
  assert.deepEqual([logs[0].adminEmail, logs[0].targetId, logs[0].reason], ["boss@example.com", target.id, "Spam signups"]);
  const after = await db.learnerProfile.findUnique({ where: { id: target.id } });
  assert.ok(after.blockedAt);
  assert.deepEqual(await db.learnerProfile.findUnique({ where: { id: other.id } }), otherBefore);
});

test("blocking twice keeps the first date and adds no second row; unblocking clears the date and logs it", async () => {
  const h = await signedIn();
  const target = await learner(UID(1), { name: "Target", updatedAt: OLD });
  await setBlock(h, target.id, { blocked: true, reason: "First reason" });
  const first = (await db.learnerProfile.findUnique({ where: { id: target.id } })).blockedAt;
  assert.equal((await setBlock(h, target.id, { blocked: true, reason: "Second reason" })).status, 200);
  const again = await db.learnerProfile.findUnique({ where: { id: target.id } });
  assert.equal(again.blockedAt.getTime(), first.getTime());
  assert.equal(await db.adminLog.count({ where: { action: "block" } }), 1);
  assert.deepEqual(again.updatedAt, OLD); // the learner's open page stays up to date
  assert.equal((await setBlock(h, target.id, { blocked: false, reason: "Found the cause" })).status, 200);
  assert.equal((await db.learnerProfile.findUnique({ where: { id: target.id } })).blockedAt, null);
  assert.deepEqual((await db.adminLog.findMany({ where: { action: "unblock" } })).map((l) => [l.targetId, l.reason]), [[target.id, "Found the cause"]]);
});

test("an empty, short or long reason, or a wrong body, gives 400 and changes nothing", async () => {
  const h = await signedIn();
  const target = await learner(UID(1), { name: "Target" });
  for (const json of [{ blocked: true, reason: "" }, { blocked: true, reason: "  ab  " }, { blocked: true, reason: "x".repeat(301) }, { blocked: "yes", reason: "Fine reason" }, {}]) {
    const r = await setBlock(h, target.id, json);
    assert.equal(r.status, 400, JSON.stringify(json));
  }
  assert.equal((await db.learnerProfile.findUnique({ where: { id: target.id } })).blockedAt, null);
  assert.equal(await db.adminLog.count(), 0);
  const raw = await call(block.PUT, { method: "PUT", raw: "{}", headers: h, params: { id: target.id } });
  assert.equal(raw.status, 415);
});

test("a wrong or unknown learner id gives 404 for blocking and deleting, and writes nothing", async () => {
  const h = await signedIn();
  for (const id of ["not-an-id", UID(999)]) {
    assert.equal((await setBlock(h, id, { blocked: true, reason: "Fine reason" })).status, 404);
    assert.equal((await removeLearner(h, id, { reason: "Fine reason" })).status, 404);
  }
  assert.equal(await db.adminLog.count(), 0);
});

test("deleting removes the profile, its rows and the CV files, and logs the start and the end", async () => {
  const h = await signedIn();
  const path = `${cvFolder(UID(3))}cv-A.pdf`;
  blob.files.set(path, { body: Buffer.from("%PDF"), contentType: "application/pdf" });
  const p = await learner(UID(3), { name: "Gone", cvConsent: true, cvFile: { pathname: path, name: "cv.pdf", size: 4, type: "pdf", uploadedAt: "2026-01-01" },
    skills: { create: { skillId: "sql", confidence: "high", evidence: "e", position: 0 } } });
  await db.testResult.create({ data: { learnerId: p.id, roleId: "junior-data-analyst", form: "A", takenAt: OLD, scorePct: 50, bySkill: {}, answers: {}, integrity: {}, scoringVersion: 1 } });
  await learner(UID(4), { name: "Stays" });
  const r = await removeLearner(h, p.id, { reason: "Asked to be removed" });
  assert.equal(r.status, 200); assert.deepEqual(r.body, { ok: true });
  assert.equal(await db.learnerProfile.count({ where: { id: p.id } }), 0);
  assert.equal(await db.learnerSkill.count({ where: { learnerId: p.id } }), 0);
  assert.equal(await db.testResult.count({ where: { learnerId: p.id } }), 0);
  assert.equal(blob.files.has(path), false);
  assert.equal(await db.learnerProfile.count(), 1);
  const logs = await db.adminLog.findMany({ orderBy: { createdAt: "asc" } });
  assert.deepEqual(logs.map((l) => [l.action, l.targetId, l.reason]), [["delete_started", p.id, "Asked to be removed"], ["delete_done", p.id, "Asked to be removed"]]);
});

test("when file storage is down, the profile stays and there is no delete_done", async () => {
  const h = await signedIn();
  const path = `${cvFolder(UID(5))}cv-B.pdf`;
  blob.files.set(path, { body: Buffer.from("%PDF"), contentType: "application/pdf" });
  const p = await learner(UID(5), { name: "Kept", cvFile: { pathname: path, name: "cv.pdf", size: 4, type: "pdf", uploadedAt: "2026-01-01" } });
  blob.fail = true;
  const r = await removeLearner(h, p.id, { reason: "Asked to be removed" });
  assert.equal(r.status, 502);
  assert.equal(await db.learnerProfile.count({ where: { id: p.id } }), 1);
  assert.equal(blob.files.has(path), true);
  assert.deepEqual((await db.adminLog.findMany({ select: { action: true } })).map((l) => l.action), ["delete_started"]);
});
