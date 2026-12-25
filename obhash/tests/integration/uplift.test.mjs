// The before-and-after report: /api/uplift/[roleId], its share route, and what the public page can read (lib/uplift/public.ts).
// Each test uses its own learners, because the limit per minute is kept between tests.
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { call, db, learner, load, reset, role, route, setSharing, signIn } from "../helpers/server.mjs";

const { GET } = await route("uplift/[roleId]");
const { PUT, DELETE } = await route("uplift/[roleId]/share");
const { readPublicResult } = await load("lib/uplift/public.ts");
const { SCORING_VERSION } = await load("lib/scoring.ts");

const ROLE = "data-helper", CLOSED = "Sharing a result is not open yet.";
const saved = (scorePct, takenAt) => ({ takenAt, scorePct, bySkill: { sql: scorePct }, integrity: { tabSwitches: 2, pastes: 1 } });
const before = saved(40, "2026-01-01T10:11:12.000Z"), after = saved(75, "2026-02-01T10:11:12.000Z");
const shown = ({ takenAt, ...t }) => ({ date: takenAt.slice(0, 10), ...t });
const PAGE = { name: "Nadia R.", roleTitle: "Data: Helper", before: shown(before), after: shown(after), skillNames: { sql: "sql" } };

/** A signed-in learner with a report */
async function withReport(id, data = {}) {
  const p = await learner(id);
  await db.upliftReport.create({ data: { learnerId: p.id, roleId: ROLE, before, after, cvMatchPct: 50, scoringVersion: SCORING_VERSION, ...data } });
  signIn(id);
  return p;
}
const params = { roleId: ROLE };
const read = (roleId = ROLE) => call(GET, { params: { roleId } });
const share = (name = "initial", roleId = ROLE) => call(PUT, { params: { roleId }, json: { name } });
const stop = (roleId = ROLE) => call(DELETE, { params: { roleId } });
const row = (learnerId) => db.upliftReport.findFirstOrThrow({ where: { learnerId } });

beforeEach(async () => { await reset(); await role(ROLE, ["sql", "excel"], { title: "Data--Helper" }); setSharing(true); });

test("every report route refuses a visitor, a closed account and someone whose age is not confirmed", async () => {
  const closed = await withReport("closed", { publicId: "A".repeat(22) });
  await db.learnerProfile.update({ where: { id: closed.id }, data: { deletionRequestedAt: new Date() } });
  await learner("young", { ageConfirmedAt: null });
  for (const [who, status] of [[null, 401], ["closed", 403], ["young", 403]]) {
    signIn(who);
    for (const r of [await read(), await share(), await stop()]) assert.equal(r.status, status, String(who));
  }
  assert.equal((await row(closed.id)).publicId, "A".repeat(22));
});

test("a learner reads their own report, without internal ids", async () => {
  const p = await withReport("reads");
  const { status, body, text, headers } = await read();
  assert.equal(status, 200);
  assert.equal(headers.get("cache-control"), "private, no-store");
  const { createdAt, ...rest } = body;
  assert.ok(Date.parse(createdAt));
  assert.deepEqual(rest, {
    roleId: ROLE, before, after, cvMatchPct: 50, scoringVersion: SCORING_VERSION,
    sharing: { publicId: null, displayName: null, nameWithInitial: "Nadia R.", problem: null },
  });
  assert.ok(!text.includes(p.id));
});

test("without a report of their own, a learner can't read or share one", async () => {
  const p = await withReport("owner");
  await learner("stranger");
  signIn("stranger");
  assert.deepEqual([(await read()).status, (await share()).status], [404, 404]);
  assert.equal((await row(p.id)).publicId, null);
  signIn("owner");
  assert.equal((await read("other-role")).status, 404);
});

test("wrong input is refused and shares nothing", async () => {
  const p = await withReport("input");
  for (const roleId of ["", "x".repeat(121)]) for (const r of [await read(roleId), await share("none", roleId), await stop(roleId)]) assert.equal(r.status, 400);
  for (const json of [{}, { name: "full" }, { name: null }, { name: "none", note: "a".repeat(1_000) }]) assert.equal((await call(PUT, { params, json })).status, 400);
  assert.equal((await call(PUT, { params, raw: "{not json" })).status, 400);
  assert.equal((await row(p.id)).publicId, null);
});

test("a link shows only the result, and changing the name keeps the link", async () => {
  const secret = { answers: { q1: "PRIVATE" }, email: "PRIVATE" };
  const p = await withReport("shares", { before: { ...before, ...secret }, after: { ...after, ...secret, integrity: { ...after.integrity, ip: "PRIVATE" } } });
  const { status, body } = await share();
  assert.equal(status, 200);
  assert.match(body.publicId, /^[\w-]{22}$/);
  assert.equal(body.displayName, "Nadia R.");
  const saved = await row(p.id);
  assert.deepEqual([saved.publicId, saved.displayName, !!saved.sharedAt], [body.publicId, "Nadia R.", true]);
  assert.deepEqual(await readPublicResult(body.publicId), PAGE);
  assert.equal((await read()).body.sharing.publicId, body.publicId);
  assert.deepEqual((await share("none")).body, { publicId: body.publicId, displayName: null });
  assert.deepEqual(await readPublicResult(body.publicId), { ...PAGE, name: null });
});

test("a stopped link never works again, and sharing again makes a new one", async () => {
  const p = await withReport("stops");
  const { publicId } = (await share()).body;
  assert.deepEqual((await stop()).body, { ok: true });
  const { publicId: id, sharedAt, displayName } = await row(p.id);
  assert.deepEqual([id, sharedAt, displayName], [null, null, null]);
  assert.equal(await readPublicResult(publicId), null);
  assert.equal((await stop()).status, 200, "stopping twice is fine");
  const next = (await share()).body.publicId;
  assert.notEqual(next, publicId);
  assert.equal(await readPublicResult(publicId), null);
  assert.ok(await readPublicResult(next));
});

test("nobody can stop another learner's link", async () => {
  await withReport("keeps");
  const { publicId } = (await share()).body;
  await withReport("meddles");
  assert.equal((await stop()).status, 200);
  assert.deepEqual(await readPublicResult(publicId), PAGE);
});

test("wrong links and links of a closed account open nothing", async () => {
  const p = await withReport("closes");
  const { publicId } = (await share()).body;
  for (const id of ["", "x", "A".repeat(22), `${publicId}x`, `${publicId}\n`, "%".repeat(22)]) assert.equal(await readPublicResult(id), null, id);
  await db.learnerProfile.update({ where: { id: p.id }, data: { deletionRequestedAt: new Date() } });
  assert.equal(await readPublicResult(publicId), null);
});

test("while sharing is closed no link is made or opened, but a learner can still stop one", async () => {
  const p = await withReport("early");
  const { publicId } = (await share()).body;
  setSharing(false);
  assert.equal(await readPublicResult(publicId), null);
  const { status, body } = await share("none");
  assert.deepEqual([status, body], [409, { error: CLOSED }]);
  assert.equal((await row(p.id)).displayName, "Nadia R.", "nothing changed");
  assert.equal((await read()).body.sharing.problem, CLOSED);
  assert.equal((await stop()).status, 200);
  assert.equal((await row(p.id)).publicId, null);
});

test("a result with older scoring, or a re-test handed in twice, can't be shared", async () => {
  const old = await withReport("old", { scoringVersion: SCORING_VERSION - 1 });
  const first = await share();
  assert.equal(first.status, 409);
  assert.match(first.body.error, /older way of scoring/);
  assert.equal((await row(old.id)).publicId, null);

  const twice = await withReport("twice");
  const retest = (submittedAt) => db.testSession.create({ data: { learnerId: twice.id, roleId: ROLE, form: "B", deadline: new Date(), questionIds: [], submittedAt } });
  await retest(new Date());
  await retest(null); // not handed in, so it does not count
  assert.equal((await share()).status, 200);
  await stop();
  await retest(new Date());
  const second = await share();
  assert.equal(second.status, 409);
  assert.match(second.body.error, /more than once/);
  assert.equal((await row(twice.id)).publicId, null);
});

test("the twenty-first change in a minute is refused, but stopping never is", async () => {
  const p = await withReport("fast");
  for (let i = 0; i < 20; i++) assert.equal((await share(i % 2 ? "none" : "initial")).status, 200);
  assert.equal((await share()).status, 429);
  assert.equal((await stop()).status, 200);
  assert.equal((await row(p.id)).publicId, null);
});
