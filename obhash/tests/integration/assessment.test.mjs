// /api/assessment/[roleId] (how far a test is written), prepare (write it), open (is a test running) and results.
// A sitting itself is in assessment-session.test.mjs.
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { call, db, dropLater, learner, load, reset, role, route, runLater, setAi, setAuthDown, setFetch, signIn } from "../helpers/server.mjs";

const { GET: status } = await route("assessment/[roleId]");
const { POST: prepare } = await route("assessment/[roleId]/prepare");
const { POST: carryOn } = await route("assessment/[roleId]/continue");
const { GET: open } = await route("assessment/open");
const { GET: results } = await route("assessment/results");
const { FORM_SIZE, POINTS, slotType } = await load("lib/assessment/plan.ts");
const { NEW_ROLES_MESSAGE } = await load("lib/assessment/limit.ts");
const { SCORING_VERSION } = await load("lib/scoring.ts");

const ROLE = "data-helper", MIN = 60_000, HOUR = 60 * MIN, params = { roleId: ROLE };
const ago = (ms) => new Date(Date.now() - ms);
const EMPTY = { waiting: [], results: {} };

/** Finished questions, from position 0 up to `to` */
const write = (form, to = FORM_SIZE[form]) => db.assessmentQuestion.createMany({
  data: Array.from({ length: to }, (_, position) => {
    const type = slotType(form, position);
    return {
      id: `${ROLE}-${form}-${position}`, roleId: ROLE, form, position, batch: 0, skillId: "sql", type, prompt: `Question ${position}?`, points: POINTS[type],
      ...(type === "mcq" ? { options: ["a", "b", "c", "d"], answerIndex: 1 } : { options: [], rubric: "SECRET notes" }),
    };
  }),
});
const prep = (data) => db.assessmentPrep.create({ data: { roleId: ROLE, status: "generating", ...data } });
const prepRow = () => db.assessmentPrep.findUnique({ where: { roleId: ROLE } });
const sitting = (learnerId, data = {}) => db.testSession.create({ data: { learnerId, roleId: ROLE, form: "A", deadline: new Date(Date.now() + 10 * MIN), questionIds: [], ...data } });
const result = (learnerId, data = {}) => db.testResult.create({ data: {
  learnerId, roleId: ROLE, form: "A", takenAt: ago(HOUR), scorePct: 40, bySkill: { sql: 40 }, answers: { "q-1": 2 }, integrity: { tabSwitches: 1, pastes: 0 }, scoringVersion: SCORING_VERSION, ...data,
} });
/** A learner of this test only: the limits per minute are kept for a whole file */
const enter = async (id, data) => { const me = await learner(id, data); signIn(id); return me; };

/** AI that writes two good questions, and that finds the right answers when it checks them */
const WRITTEN = [
  ["A monthly sales total looks far too high. Which step comes first?", "Right, compare it with the source"],
  ["Two customer lists use different spellings of one city. How do you join them?", "Right, make the spelling equal"],
].map(([prompt, right]) => ({ skill: "sql", prompt, options: [right, "Send the report out and wait for a reply", "Delete the rows that seem to be wrong", "Ask a colleague to write a new report"], answerIndex: 0, rubric: "" }));
const goodAi = ({ system, prompt }) => {
  if (!system.startsWith("You check questions")) return JSON.stringify({ questions: WRITTEN });
  return JSON.stringify({ answers: [...prompt.matchAll(/([A-D])\) Right/g)].map((m, i) => ({ n: i + 1, answer: m[1], ambiguous: false, unsafe: false })) });
};

beforeEach(async () => {
  await reset();
  await role(ROLE);
});

test("status and prepare refuse anyone without an open account", async () => {
  await learner("closed", { deletionRequestedAt: new Date() });
  for (const [who, code] of [[null, 401], ["stranger", 403], ["closed", 403]]) {
    signIn(who);
    for (const handler of [status, prepare]) {
      const r = await call(handler, { params });
      assert.equal(r.status, code, `${who}`);
      assert.equal(typeof r.body.error, "string");
    }
  }
  await runLater();
  assert.equal(await prepRow(), null);
  assert.equal(await db.roleStart.count(), 0);
});

test("an unknown role and the 'other' role have no test and leave nothing behind", async () => {
  await enter("unknown-role");
  for (const roleId of ["no-such-role", "other", "x".repeat(5_000)]) for (const handler of [status, prepare]) {
    assert.deepEqual([(await call(handler, { params: { roleId } })).status], [404], roleId.slice(0, 20));
  }
  await runLater();
  assert.deepEqual([await db.assessmentPrep.count(), await db.roleStart.count()], [0, 0]);
});

test("the status of a finished test holds counts only and starts no work", async () => {
  await enter("counts", { ageConfirmedAt: null }); // the age question only stops the start of a test
  await write("A"); await write("B");
  const r = await call(status, { params });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, { roleId: ROLE, durationMinutes: 20, status: "ready", expected: { A: 18, B: 18 }, written: { A: 18, B: 18 } });
  assert.equal(r.headers.get("cache-control"), "private, no-store");
  await runLater();
  assert.equal(await prepRow(), null);
});

test("the first look at a new role counts as a start, and writing that keeps failing stops", async () => {
  const me = await enter("first-look");
  const r = await call(status, { params });
  assert.deepEqual([r.status, r.body.status, r.body.written], [200, "generating", { A: 0, B: 0 }]);
  assert.deepEqual((await db.roleStart.findMany()).map((s) => [s.learnerId, s.roleId]), [[me.id, ROLE]]);
  await runLater(); // no AI is set, so each request fails
  const after = await prepRow();
  assert.deepEqual([after.status, after.failures, after.leaseUntil], ["failed", 5, null]);
  const again = await call(status, { params });
  assert.equal(again.body.status, "failed");
  await runLater();
  assert.deepEqual(await prepRow(), after); // it rests before the next try
});

test("a failed role that has rested is tried again and says so", async () => {
  await enter("rested");
  await prep({ status: "failed", failures: 5, updatedAt: ago(11 * MIN) });
  assert.equal((await call(status, { params })).body.status, "generating");
  setAi(() => { throw Object.assign(new Error("down"), { statusCode: 500 }); });
  await runLater();
  assert.ok((await prepRow()).updatedAt > ago(MIN));
});

test("a learner can be the first to ask for three roles a day", async () => {
  const me = await enter("many-roles");
  await db.roleStart.createMany({ data: ["r1", "r2", "r3"].map((roleId) => ({ learnerId: me.id, roleId })) });
  for (const handler of [status, prepare]) {
    const r = await call(handler, { params });
    assert.deepEqual([r.status, r.body], [429, { error: NEW_ROLES_MESSAGE }]);
  }
  await runLater();
  assert.equal(await prepRow(), null);
  // A role that anyone started before is open to all.
  await prep({ leaseUntil: new Date(Date.now() + 5 * MIN) });
  assert.equal((await call(status, { params })).status, 200);
  assert.equal(await db.roleStart.count(), 3);
});

test("role starts from yesterday no longer count and are removed", async () => {
  const me = await enter("yesterday");
  await db.roleStart.createMany({ data: ["r1", "r2", "r3"].map((roleId) => ({ learnerId: me.id, roleId, startedAt: ago(25 * HOUR) })) });
  assert.equal((await call(status, { params })).status, 200);
  assert.deepEqual((await db.roleStart.findMany()).map((s) => s.roleId), [ROLE]);
});

test("over the limit the status is still answered, but starts no work", async () => {
  await enter("busy-reader");
  await prep();
  for (let i = 0; i < 10; i++) assert.equal((await call(status, { params })).status, 200);
  dropLater();
  assert.equal((await call(status, { params })).body.status, "generating");
  await runLater();
  assert.deepEqual([(await prepRow()).failures, (await prepRow()).status], [0, "generating"]);
});

test("prepare writes and checks the first two questions, and sends only their number", async () => {
  await enter("prepare");
  const asked = [];
  setAi((request) => { asked.push(request); return goodAi(request); });
  const r = await call(prepare, { params });
  assert.deepEqual([r.status, r.body], [200, { status: "generating", questions: 2 }]);
  assert.equal(asked.length, 2);
  const rows = await db.assessmentQuestion.findMany({ orderBy: { position: "asc" } });
  assert.deepEqual(rows.map((q) => [q.form, q.position, q.type, q.skillId, q.points, q.checkState, q.prompt]), WRITTEN.map((q, i) => ["A", i, "mcq", "sql", 1, "once", q.prompt]));
  for (const q of rows) assert.match(q.options[q.answerIndex], /^Right/); // the options were mixed, and the key moved along
  assert.equal((await prepRow()).leaseUntil, null); // free for the background run
});

test("a question that AI answers differently without the key is taken out of use", async () => {
  await enter("disputed");
  setAi((request) => {
    if (!request.system.startsWith("You check questions")) return goodAi(request);
    const { answers } = JSON.parse(goodAi(request));
    answers[0].answer = answers[0].answer === "A" ? "B" : "A";
    return JSON.stringify({ answers });
  });
  assert.equal((await call(prepare, { params })).body.questions, 1);
  const out = await db.assessmentQuestion.findFirstOrThrow({ where: { retiredAt: { not: null } } });
  assert.deepEqual([out.prompt, out.checkState, out.position], [WRITTEN[0].prompt, "disputed", -1]);
});

test("prepare still answers when AI is down", async () => {
  await enter("ai-down");
  setAi(() => { throw new Error("down"); });
  const r = await call(prepare, { params });
  assert.deepEqual([r.status, r.body], [200, { status: "generating", questions: 0 }]);
  assert.equal((await prepRow()).failures, 1);
});

test("a role without skills can't have a test written", async () => {
  await enter("no-skills");
  await role("empty-role", []);
  assert.deepEqual((await call(prepare, { params: { roleId: "empty-role" } })).body, { status: "failed", questions: 0 });
});

test("prepare writes nothing in the request when questions exist or someone else is writing", async () => {
  await enter("already");
  let asked = 0;
  setAi(() => { asked++; return ""; });
  await prep({ leaseUntil: new Date(Date.now() + 5 * MIN) });
  assert.deepEqual((await call(prepare, { params })).body, { status: "generating", questions: 0 });
  await runLater(); // the background run sees the lease as well
  await db.assessmentPrep.deleteMany();
  await write("A", 6);
  assert.deepEqual((await call(prepare, { params })).body, { status: "generating", questions: 6 });
  assert.equal(asked, 0);
});

test("prepare leaves a finished or a failed test alone", async () => {
  await enter("alone");
  await prep({ status: "failed", failures: 5 });
  assert.deepEqual((await call(prepare, { params })).body, { status: "failed", questions: 0 });
  await runLater();
  assert.equal((await prepRow()).failures, 5);
  await db.assessmentPrep.deleteMany();
  await write("A"); await write("B");
  assert.deepEqual((await call(prepare, { params })).body, { status: "ready", questions: 18 });
  await runLater();
  assert.equal(await prepRow(), null);
});

test("prepare refuses the eleventh try in a minute, for that learner only", async () => {
  await write("A"); await write("B");
  await enter("eager");
  for (let i = 0; i < 10; i++) assert.equal((await call(prepare, { params })).status, 200);
  assert.equal((await call(prepare, { params })).status, 429);
  await enter("calm");
  assert.equal((await call(prepare, { params })).status, 200);
});

test("a background run that is out of time hands over with a signed call that continue accepts", async (t) => {
  await enter("hand-over");
  const now = Date.now;
  let skip = 0;
  t.mock.method(Date, "now", () => now() + skip);
  setAi((request) => { skip += 46_000; return goodAi(request); }); // the first batch takes all the time of a run
  const sent = [];
  setFetch((url, init) => { sent.push([url, init]); return new Response(null, { status: 202 }); });
  await call(status, { params });
  await runLater();
  assert.equal(sent.length, 1);
  const [url, { method, headers }] = sent[0];
  assert.deepEqual([url, method], [`http://localhost:3000/api/assessment/${ROLE}/continue`, "POST"]);
  assert.equal((await call(carryOn, { params, headers })).status, 202);
});

test("open names the running test, also for a learner who gave no age", async () => {
  const me = await enter("runner", { ageConfirmedAt: null });
  assert.deepEqual((await call(open)).body, { open: null });
  await sitting(me.id);
  const r = await call(open);
  assert.deepEqual([r.status, r.body], [200, { open: { roleId: ROLE, form: "A" } }]);
  await enter("someone-else");
  assert.deepEqual((await call(open)).body, { open: null });
});

test("open tells a test whose time ran out from one that is paused", async () => {
  const me = await enter("late");
  const { id } = await sitting(me.id, { deadline: ago(HOUR) });
  const set = (data) => db.testSession.update({ where: { id }, data });
  assert.deepEqual((await call(open)).body, { open: { roleId: ROLE, form: "A", timeUp: true } });
  await set({ waitingSince: ago(2 * HOUR) });
  assert.deepEqual((await call(open)).body, { open: { roleId: ROLE, form: "A" } });
  await set({ waitingSince: ago(25 * HOUR) }); // left behind: it no longer keeps the coach off
  assert.deepEqual((await call(open)).body, { open: null });
  await set({ waitingSince: null, submittedAt: new Date() });
  assert.deepEqual((await call(open)).body, { open: null });
});

test("results hold only the learner's own scores", async () => {
  const me = await enter("scores"), other = await learner("other-scores");
  await result(other.id, { scorePct: 99 });
  assert.deepEqual((await call(results)).body, { ...EMPTY, retake: [], leftOut: {} });
  const row = await result(me.id);
  const r = await call(results);
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, { waiting: [], retake: [], leftOut: {}, results: { [ROLE]: {
    baseline: { form: "A", takenAt: row.takenAt.toISOString(), scorePct: 40, bySkill: { sql: 40 }, answers: { "q-1": 2 }, integrity: { tabSwitches: 1, pastes: 0 }, scoringVersion: SCORING_VERSION },
    reassessment: null,
  } } });
});

test("results say how many answers were left out of a score", async () => {
  const me = await enter("left-out"), at = ago(HOUR);
  await result(me.id, { takenAt: at });
  await sitting(me.id, { submittedAt: at, marking: "done", sheet: { x: { skillId: "sql", points: 2, share: 0, out: true }, y: { skillId: "sql", points: 1, share: 1 } } });
  assert.deepEqual((await call(results)).body.leftOut, { [ROLE]: { A: 1 } });
});

test("results ask for a new baseline when the old score can't be compared, until the re-test has started", async () => {
  const me = await enter("old-score");
  await result(me.id, { scoringVersion: 1 });
  assert.deepEqual((await call(results)).body.retake, [ROLE]);
  await sitting(me.id, { form: "B" });
  assert.deepEqual((await call(results)).body.retake, []);
});

test("open and results are empty for anyone without an open account, and without a database", async () => {
  const closed = await learner("closed", { deletionRequestedAt: new Date() });
  await sitting(closed.id); await result(closed.id);
  const empty = async () => {
    const [o, r] = [await call(open), await call(results)];
    assert.deepEqual([o.status, o.body, r.status, r.body], [200, { open: null }, 200, EMPTY]);
  };
  for (const who of [null, "stranger", "closed"]) { signIn(who); await empty(); }
  await db.learnerProfile.update({ where: { id: closed.id }, data: { deletionRequestedAt: null } });
  delete process.env.DATABASE_URL;
  await empty();
});

test("when sign-in is down every route says so without details", async () => {
  await enter("unlucky");
  setAuthDown(true);
  for (const handler of [status, prepare, open, results]) {
    const r = await call(handler, { params });
    assert.deepEqual([r.status, r.body], [503, { error: "The test is not available right now." }]);
  }
});
