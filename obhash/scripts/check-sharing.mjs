// Tests sharing a result by link: names, what a shared page may show, and who can make, open and stop a link.
// The real code runs on an empty database in memory. What that can't prove (such as locks): see test-db.mjs.
// Run: npm run check:sharing
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { db, empty, learner, load, setSharing } from "./test-db.mjs";

const { nameWithInitial } = await load("lib/uplift/name.ts");
const { publicResult } = await load("lib/uplift/shared.ts");
const { readPublicResult } = await load("lib/uplift/public.ts");
const { shareReport, stopSharing } = await load("lib/uplift/share.ts");
const { createReport, readReport } = await load("lib/uplift/server.ts");
const { SCORING_VERSION } = await load("lib/scoring.ts");

const ROLE = "data-helper", DAY = 86_400_000, T = Date.parse("2026-01-01T10:00:00Z");
/** A saved test with things that must stay private, at every level */
const saved = (scorePct, takenAt) => ({
  takenAt, scorePct, bySkill: { sql: scorePct }, answers: { q1: "PRIVATE" }, email: "PRIVATE", note: "PRIVATE",
  integrity: { tabSwitches: 2, pastes: 1, ip: "PRIVATE" },
});
const before = saved(40, "2026-01-01T10:11:12.000Z"), after = saved(75, "2026-02-01T10:11:12.000Z");
const shown = (scorePct, date) => ({ date, scorePct, bySkill: { sql: scorePct }, integrity: { tabSwitches: 2, pastes: 1 } });
const PAGE = {
  name: "Nadia R.", roleTitle: "Data helper", before: shown(40, "2026-01-01"), after: shown(75, "2026-02-01"), skillNames: { sql: "SQL" },
};

/** A learner with a report that may be shared */
async function withReport(authUserId, report = {}) {
  const p = await learner(authUserId);
  await db.upliftReport.create({ data: { learnerId: p.id, roleId: ROLE, before, after, cvMatchPct: 50, scoringVersion: SCORING_VERSION, ...report } });
  return p;
}
const retest = (learnerId, submittedAt = new Date()) =>
  db.testSession.create({ data: { learnerId, roleId: ROLE, form: "B", deadline: new Date(), questionIds: [], submittedAt } });
const report = (learnerId) => db.upliftReport.findFirstOrThrow({ where: { learnerId } });

beforeEach(async () => {
  await empty();
  await db.role.create({ data: { id: ROLE, title: "Data helper", description: "", onetId: "1", onetTitle: "", onetVersion: "1" } });
  await db.skill.createMany({ data: [["sql", "SQL"], ["excel", "Excel"]].map(([id, name]) => ({ id, name, kind: "tool", onetVersion: "1" })) });
  setSharing(true);
});

test("a shared name is the first name and one letter", () => {
  for (const [full, name] of [
    ["Nadia Rahman", "Nadia R."], ["  Nadia   Islam  rahman ", "Nadia R."], ["Nadia", "Nadia"], ["Md. Karim Uddin", "Karim U."],
    ["Dr Nadia", "Nadia"], ["Md", "Md"], ["নাদিয়া রহমান", "নাদিয়া র."], ["করিম মিয়া", "করিম মি."], ["", null], ["   ", null],
    ["nadia@example.com", null], ["https://example.com/n", null], ["Nadia 01712345678", null], ["<b>Nadia</b>", null],
  ]) assert.equal(nameWithInitial(full), name, full);
  assert.equal(nameWithInitial("a".repeat(100)).length, 40);
});

test("only the listed fields are copied", () => {
  const page = publicResult({ before, after }, "Nadia R.", "Data helper", [{ id: "sql", name: "SQL", note: "PRIVATE" }, { id: "excel", name: "Excel" }]);
  assert.deepEqual(page, PAGE);
});

test("a report keeps the numbers of both tests, not the answers", async () => {
  const p = await learner("nadia");
  const result = (form, days, more = {}) => db.testResult.create({ data: {
    learnerId: p.id, roleId: ROLE, form, takenAt: new Date(T + days * DAY), scorePct: 40, bySkill: { sql: 40 }, answers: { q1: "PRIVATE" },
    integrity: { tabSwitches: 2, ip: "PRIVATE" }, scoringVersion: SCORING_VERSION, ...more,
  } });
  await result("A", 0);
  await createReport(db, p.id, ROLE);
  assert.equal(await db.upliftReport.count(), 0); // one test is not enough
  const b = await result("B", 30, { scoringVersion: SCORING_VERSION - 1 });
  await createReport(db, p.id, ROLE);
  assert.equal(await db.upliftReport.count(), 0); // scored in two ways
  await db.testResult.update({ where: { id: b.id }, data: { scoringVersion: SCORING_VERSION } });
  await createReport(db, p.id, ROLE);
  assert.deepEqual((await report(p.id)).after, { takenAt: new Date(T + 30 * DAY).toISOString(), scorePct: 40, bySkill: { sql: 40 }, integrity: { tabSwitches: 2, pastes: 0 } });
});

test("a link shows the result and nothing private", async () => {
  await withReport("nadia");
  const { publicId, displayName } = await shareReport("nadia", ROLE, "initial");
  assert.match(publicId, /^[\w-]{22}$/);
  assert.equal(displayName, "Nadia R.");
  assert.deepEqual(await readPublicResult(publicId), PAGE);
  // Without a name, the same link stays.
  assert.deepEqual(await shareReport("nadia", ROLE, "none"), { publicId, displayName: null });
  assert.deepEqual(await readPublicResult(publicId), { ...PAGE, name: null });
});

test("wrong, stopped and closed-account links open nothing", async () => {
  const p = await withReport("nadia");
  const { publicId } = await shareReport("nadia", ROLE, "initial");
  for (const id of ["", "x", "A".repeat(22), `${publicId}x`, publicId.slice(1), `${publicId}\n`, "%".repeat(22)]) assert.equal(await readPublicResult(id), null, id);
  await db.learnerProfile.update({ where: { id: p.id }, data: { deletionRequestedAt: new Date() } });
  assert.equal(await readPublicResult(publicId), null);
  await db.learnerProfile.update({ where: { id: p.id }, data: { deletionRequestedAt: null } });
  assert.ok(await readPublicResult(publicId));
  await stopSharing("nadia", ROLE);
  assert.equal(await readPublicResult(publicId), null);
});

test("while sharing is closed, no link is made and none opens", async () => {
  const p = await withReport("nadia");
  const { publicId } = await shareReport("nadia", ROLE, "initial"); // made while it was open
  const other = await withReport("karim");
  setSharing(false);
  assert.equal(await readPublicResult(publicId), null);
  assert.deepEqual(await shareReport("karim", ROLE, "initial"), { problem: "Sharing a result is not open yet." });
  assert.equal((await report(other.id)).publicId, null);
  assert.equal((await readReport("karim", ROLE)).sharing.problem, "Sharing a result is not open yet.");
  await stopSharing("nadia", ROLE); // still possible
  assert.equal((await report(p.id)).publicId, null);
});

test("two requests make one link", async () => {
  await withReport("nadia");
  const [a, b] = await Promise.all([shareReport("nadia", ROLE, "initial"), shareReport("nadia", ROLE, "initial")]);
  assert.equal(a.publicId, b.publicId);
  assert.ok(await readPublicResult(a.publicId));
});

test("sharing again after stopping gives a new link", async () => {
  const p = await withReport("nadia");
  const first = await shareReport("nadia", ROLE, "initial");
  await stopSharing("nadia", ROLE);
  const { publicId, sharedAt, displayName } = await report(p.id);
  assert.deepEqual({ publicId, sharedAt, displayName }, { publicId: null, sharedAt: null, displayName: null });
  const second = await shareReport("nadia", ROLE, "initial");
  assert.notEqual(second.publicId, first.publicId);
  assert.equal(await readPublicResult(first.publicId), null);
  assert.ok(await readPublicResult(second.publicId));
});

test("a re-test taken more than once can't be shared", async () => {
  const p = await withReport("nadia");
  await retest(p.id);
  await retest(p.id, null); // not handed in, so it does not count
  assert.ok((await shareReport("nadia", ROLE, "none")).publicId);
  await stopSharing("nadia", ROLE);
  await retest(p.id);
  assert.match((await shareReport("nadia", ROLE, "none")).problem, /more than once/);
  assert.equal((await report(p.id)).publicId, null);
});

test("a result with older scoring can't be shared", async () => {
  const p = await withReport("nadia", { scoringVersion: SCORING_VERSION - 1 });
  assert.match((await shareReport("nadia", ROLE, "none")).problem, /older way of scoring/);
  assert.equal((await report(p.id)).publicId, null);
});

test("nobody can share or stop someone else's report", async () => {
  const p = await withReport("nadia");
  await learner("karim");
  for (const who of ["karim", "nobody"]) assert.equal(await shareReport(who, ROLE, "initial"), "none");
  assert.equal((await report(p.id)).publicId, null);
  const { publicId } = await shareReport("nadia", ROLE, "initial");
  await stopSharing("karim", ROLE);
  await stopSharing("nadia", "other-role");
  assert.ok(await readPublicResult(publicId));
  assert.equal(await readReport("karim", ROLE), null);
  // With a report of their own for the same role, only their own changes.
  await db.learnerProfile.delete({ where: { authUserId: "karim" } });
  await withReport("karim");
  assert.notEqual((await shareReport("karim", ROLE, "none")).publicId, publicId);
  await stopSharing("karim", ROLE);
  assert.deepEqual(await readPublicResult(publicId), PAGE);
});
