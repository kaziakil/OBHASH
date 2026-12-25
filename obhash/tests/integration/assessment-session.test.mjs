// One sitting of a test through its routes: start, state, question, answer, extend, report, submit, and the signed continue call.
// Every reply is checked for answer keys and scoring notes (`send` below).
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { call, db, dropLater, learner, load, reset, role, route, runLater, setAi, signIn } from "../helpers/server.mjs";

const session = (rest = "") => route(`assessment/session/[id]${rest}`);
const { POST: startRoute } = await route("assessment/[roleId]/session");
const { POST: carryOn } = await route("assessment/[roleId]/continue");
const { GET: results } = await route("assessment/results");
const { GET: stateRoute } = await session();
const { GET: questionRoute } = await session("/question/[n]");
const { PUT: answerRoute } = await session("/answer");
const { POST: extendRoute } = await session("/extend");
const { POST: reportRoute } = await session("/report");
const { POST: submitRoute } = await session("/submit");
const { FORM_SIZE, NO_BASELINE, OLD_BASELINE, POINTS, slotType } = await load("lib/assessment/plan.ts");
const { NEW_ROLES_MESSAGE } = await load("lib/assessment/limit.ts");
const { sign } = await load("lib/assessment/background.ts");
const { SAFE_REPLY } = await load("lib/ai/safety.ts");
const { SCORING_VERSION } = await load("lib/scoring.ts");

const ROLE = "data-helper", MIN = 60_000, TOTAL = FORM_SIZE.A, CLEAN = { tabSwitches: 0, pastes: 0 };
const ago = (ms) => new Date(Date.now() - ms), ahead = (ms) => new Date(Date.now() + ms);
const near = (actual, expected, what) => assert.ok(Math.abs(+new Date(actual) - expected) < 5_000, `${what}: ${actual}`);

/** Positions from..to of a form. The right option is always "right", at a different place each time. */
const write = (form, from = 0, to = TOTAL) => db.assessmentQuestion.createMany({
  data: Array.from({ length: to - from }, (_, i) => {
    const position = from + i, type = slotType(form, position), answerIndex = position % 4;
    return {
      id: `${ROLE}-${form}-${position}`, roleId: ROLE, form, position, batch: 0, skillId: "sql", type, prompt: `Question ${position}?`, points: POINTS[type],
      ...(type === "mcq" ? { options: [0, 1, 2, 3].map((o) => (o === answerIndex ? "right" : `wrong ${o}`)), answerIndex } : { options: [], rubric: "SECRET names the customer; Offers a refund" }),
    };
  }),
});
/** Which question comes first is random, so tests of the first questions make them all multiple choice */
const onlyChoices = () => db.assessmentQuestion.updateMany({ where: { type: { not: "mcq" } }, data: { type: "mcq", options: ["right", "b", "c", "d"], answerIndex: 0, rubric: null } });
/** Only the first question is written, and another server is busy with the rest */
const stillWriting = async () => {
  await db.assessmentQuestion.deleteMany({ where: { form: "A", position: { gte: 1 } } });
  await db.assessmentPrep.create({ data: { roleId: ROLE, status: "generating", leaseUntil: ahead(10 * MIN) } });
};
const row = (id) => db.testSession.findUniqueOrThrow({ where: { id } });
const set = (id, data) => db.testSession.update({ where: { id }, data });

/** Calls a route, expects this status, and makes sure that no key or scoring note is in the reply. Returns the body. */
async function send(handler, status, options) {
  const r = await call(handler, options);
  assert.equal(r.status, status, r.text);
  assert.doesNotMatch(r.text, /answerIndex|rubric|SECRET|optionOrder|checkState|"sheet"/);
  assert.equal(r.headers.get("cache-control"), "private, no-store");
  if (status >= 400) assert.deepEqual(Object.keys(r.body), ["error"]);
  return r.body;
}
const start = (form = "A", status = 200, roleId = ROLE) => send(startRoute, status, { params: { roleId }, json: { form } });
const state = (id, status = 200) => send(stateRoute, status, { params: { id } });
const ask = (id, n, status = 200) => send(questionRoute, status, { params: { id, n: String(n) } });
const save = (id, n, answer, status = 200) => send(answerRoute, status, { method: "PUT", params: { id }, json: { n, answer } });
const extend = (id, status = 200) => send(extendRoute, status, { params: { id } });
const report = (id, n, status = 200) => send(reportRoute, status, { params: { id }, json: { n } });
const submit = (id, status = 200, integrity = CLEAN) => send(submitRoute, status, { params: { id }, json: { integrity } });
/** Answers every question: the right option, and `text` for written ones (null: skipped). Returns the questions. */
async function answerAll(id, text = null) {
  const seen = [];
  for (let n = 0; n < TOTAL; n++) {
    const { question } = await ask(id, n);
    seen.push(question);
    await save(id, n, question.type === "mcq" ? question.options.indexOf("right") : text);
  }
  return seen;
}
const baseline = (data = {}) => db.testResult.create({ data: {
  learnerId: me.id, roleId: ROLE, form: "A", takenAt: ago(60 * MIN), scorePct: 40, bySkill: { sql: 40 }, answers: {}, integrity: CLEAN, scoringVersion: SCORING_VERSION, ...data,
} });
/** AI that finds "call the customer" in each answer. Its second quote is made up, so code must not count it. */
const marker = (asked) => ({ prompt }) => {
  asked.push(prompt);
  return JSON.stringify({ answers: [...prompt.matchAll(/<answer /g)].map((_, i) => ({ q: i + 1, points: [{ n: 1, quote: "call the customer", met: true }, { n: 2, quote: "offer a refund", met: true }] })) });
};

let me;
beforeEach(async () => {
  await reset();
  await role(ROLE, []); // without skills there is no learning path between the two tests
  await write("A"); await write("B");
  me = await learner("nadia");
  signIn("nadia");
});

// ---- Start ----
test("only a learner of 16 or older with an open account can start a test", async () => {
  await learner("closed", { deletionRequestedAt: new Date() });
  await learner("no-age", { ageConfirmedAt: null });
  for (const [who, status] of [[null, 401], ["stranger", 403], ["closed", 403], ["no-age", 403]]) { signIn(who); await start("A", status); }
  assert.equal(await db.testSession.count(), 0);
});

test("a start with a wrong form, a broken body or an unknown role is refused", async () => {
  for (const body of [{ json: { form: "C" } }, { json: {} }, { raw: "{" }, {}]) await send(startRoute, 400, { params: { roleId: ROLE }, ...body });
  await start("A", 404, "no-such-role");
  await start("A", 404, "other");
  assert.equal(await db.testSession.count(), 0);
});

test("starting saves a sitting of 20 minutes and shows no question yet", async () => {
  const s = await start();
  assert.deepEqual([s.roleId, s.form, s.total, s.unlocked, s.answered, s.expired, s.status, s.paused], [ROLE, "A", TOTAL, 1, [], false, "ready", false]);
  near(s.deadline, Date.now() + 20 * MIN, "deadline");
  const saved = await row(s.sessionId);
  assert.deepEqual([saved.learnerId, saved.form, saved.questionIds, saved.submittedAt, saved.deadline.toISOString()], [me.id, "A", [], null, s.deadline]);
});

test("coming back opens the same sitting, also after the age answer is gone", async () => {
  await onlyChoices();
  const [s, twice] = await Promise.all([start(), start()]);
  assert.equal(s.sessionId, twice.sessionId);
  await ask(s.sessionId, 0); await save(s.sessionId, 0, 1);
  await db.learnerProfile.update({ where: { id: me.id }, data: { ageConfirmedAt: null } });
  const back = await start();
  assert.deepEqual([back.sessionId, back.deadline, back.unlocked, back.answered], [s.sessionId, s.deadline, 2, [0]]);
  assert.equal(await db.testSession.count(), 1);
});

test("a test that could not be written, or a fourth new role in a day, does not start", async () => {
  await db.assessmentQuestion.deleteMany();
  await db.roleStart.createMany({ data: ["r1", "r2", "r3"].map((roleId) => ({ learnerId: me.id, roleId })) });
  assert.equal((await start("A", 429)).error, NEW_ROLES_MESSAGE);
  await db.assessmentPrep.create({ data: { roleId: ROLE, status: "failed", failures: 5 } });
  await start("A", 404);
  assert.equal(await db.testSession.count(), 0);
});

// ---- Who may use a sitting ----
test("only its own learner can use a sitting", async () => {
  await onlyChoices();
  const { sessionId: id } = await start();
  await ask(id, 0); await save(id, 0, 1);
  const before = await row(id);
  await learner("karim");
  await learner("closed", { deletionRequestedAt: new Date() });
  for (const [who, status] of [[null, 401], ["stranger", 403], ["closed", 403], ["karim", 404]]) {
    signIn(who);
    await state(id, status); await ask(id, 0, status); await save(id, 0, 2, status); await extend(id, status); await report(id, 0, status); await submit(id, status);
  }
  signIn("nadia");
  for (const bad of ["not-an-id", "00000000-0000-7000-8000-000000000000"]) {
    await state(bad, 404); await ask(bad, 0, 404); await save(bad, 0, 2, 404); await extend(bad, 404); await report(bad, 0, 404); await submit(bad, 404);
  }
  assert.deepEqual(await row(id), before);
  assert.equal(await db.questionReport.count(), 0);
});

// ---- Questions ----
test("a question comes without its key, and stays the same when it is asked for again", async () => {
  await onlyChoices();
  const { sessionId: id } = await start();
  const first = await ask(id, 0);
  assert.deepEqual(Object.keys(first.question).sort(), ["id", "options", "points", "prompt", "skillId", "type"]);
  assert.deepEqual([first.n, first.answer, first.sessionId], [0, null, id]);
  const again = await ask(id, 0);
  assert.deepEqual([again.question.id, again.question.options], [first.question.id, first.question.options]);
  const saved = await row(id);
  assert.deepEqual(saved.questionIds, [first.question.id]);
  const { options } = await db.assessmentQuestion.findUniqueOrThrow({ where: { id: first.question.id } });
  assert.deepEqual(saved.optionOrder[first.question.id].map((i) => options[i]), first.question.options);
});

test("questions open one after the other", async () => {
  await onlyChoices();
  const { sessionId: id } = await start();
  for (const n of ["abc", "-1", "1.5", "1000", ""]) await ask(id, n, 400);
  await ask(id, 1, 403);
  await ask(id, 999, 403);
  await save(id, 0, 0, 403); // not opened yet
  await ask(id, 0);
  assert.equal((await save(id, 0, null)).unlocked, 2); // a skip also opens the next one
  await ask(id, 2, 403);
  await ask(id, 1);
});

test("all 18 questions of the form come once, with the practical task last", async () => {
  const { sessionId: id } = await start();
  const seen = await answerAll(id);
  assert.deepEqual(seen.map((q) => q.id).sort(), Array.from({ length: TOTAL }, (_, i) => `${ROLE}-A-${i}`).sort());
  assert.equal(seen.at(-1).type, "practical");
  for (const q of seen) assert.equal("options" in q, q.type === "mcq");
});

test("the clock stops at a question that is not written yet, and goes on when it is", async () => {
  await stillWriting();
  const { sessionId: id } = await start();
  await ask(id, 0); await save(id, 0, 1);
  const wait = await ask(id, 1, 202);
  assert.deepEqual([wait.waiting, wait.paused, wait.status, "question" in wait], [true, true, "generating", false]);
  await submit(id, 409); // two easy questions are not a whole test

  await set(id, { waitingSince: ago(30 * MIN), deadline: ago(20 * MIN) }); // 10 minutes were left when the wait began
  const paused = await state(id);
  assert.deepEqual([paused.paused, paused.expired], [true, false]);
  near(paused.deadline, Date.now() + 10 * MIN, "deadline while waiting");
  await save(id, 0, 2, 423);

  await write("A", 1, 2);
  assert.equal((await ask(id, 1)).question.id, `${ROLE}-A-1`);
  const saved = await row(id);
  assert.equal(saved.waitingSince, null);
  near(saved.deadline, Date.now() + 10 * MIN, "deadline after the wait");
  await save(id, 0, 2);
});

// ---- Answers ----
test("a choice is saved by its original place and shown again by the learner's place", async () => {
  await onlyChoices();
  const { sessionId: id } = await start();
  const { question } = await ask(id, 0);
  const { options } = await db.assessmentQuestion.findUniqueOrThrow({ where: { id: question.id } });
  for (let pick = 0; pick < 4; pick++) {
    assert.deepEqual((await save(id, 0, pick)).answered, [0]);
    assert.equal(options[(await row(id)).answers[question.id]], question.options[pick]);
    assert.equal((await ask(id, 0)).answer, pick);
  }
  assert.deepEqual((await save(id, 0, null)).answered, []);
  assert.deepEqual((await row(id)).answers, {});
});

test("an answer that does not fit is refused and saves nothing", async () => {
  await onlyChoices();
  const { sessionId: id } = await start();
  await ask(id, 0);
  for (const bad of ["right", 4, -1, 1.5, true, ["a"], { a: 1 }, "x".repeat(20_001)]) await save(id, 0, bad, 400);
  for (const n of [-1, 0.5, 1_000, "0", null]) await save(id, n, 0, 400);
  for (const [raw, status] of [["{", 400], ["null", 400], ["x".repeat(100_001), 413]]) await send(answerRoute, status, { method: "PUT", params: { id }, raw });
  const saved = await row(id);
  assert.deepEqual([saved.answers, saved.unlocked], [{}, 1]);
});

test("a written answer is saved as text, never as a number", async () => {
  await db.assessmentQuestion.deleteMany({ where: { form: "A", type: "mcq" } });
  const { sessionId: id } = await start();
  const { question } = await ask(id, 0);
  await save(id, 0, 1, 400);
  const text = "আমি call the customer.\n" + "x".repeat(19_000);
  await save(id, 0, text);
  assert.deepEqual((await row(id)).answers, { [question.id]: text });
  assert.equal((await ask(id, 0)).answer, text);
});

test("two answers sent at once are both kept", async () => {
  await onlyChoices();
  const { sessionId: id } = await start();
  await ask(id, 0); await save(id, 0, 0); await ask(id, 1);
  await Promise.all([save(id, 0, 1), save(id, 1, 2)]);
  assert.deepEqual([(await ask(id, 0)).answer, (await ask(id, 1)).answer], [1, 2]);
});

test("after the time is up no answer is saved, except in the first seconds", async () => {
  await onlyChoices();
  const { sessionId: id } = await start();
  await ask(id, 0);
  await set(id, { deadline: ago(1_000) });
  assert.equal((await save(id, 0, 1)).expired, true);
  await set(id, { deadline: ago(MIN) });
  await save(id, 0, 2, 409);
  assert.equal((await ask(id, 0)).answer, 1);
  assert.equal((await start()).expired, true); // still handed out, so that the page can hand it in
});

// ---- More time ----
test("five minutes can be added near the end, again and again, but not after it", async () => {
  const { sessionId: id, deadline: first } = await start();
  assert.equal((await extend(id)).deadline, first); // too early: nothing changes
  for (let i = 0; i < 3; i++) {
    const deadline = ahead(2 * MIN);
    await set(id, { deadline });
    assert.equal(+new Date((await extend(id)).deadline), +deadline + 5 * MIN);
    assert.equal(+(await row(id)).deadline, +deadline + 5 * MIN);
  }
  await set(id, { deadline: ago(MIN) });
  await extend(id, 409);
});

// ---- Report a question ----
test("a report is saved once, and its reply says nothing about the question", async () => {
  const { sessionId: id } = await start();
  const { question } = await ask(id, 0);
  for (let i = 0; i < 2; i++) assert.deepEqual(await report(id, 0), { ok: true });
  assert.deepEqual((await db.questionReport.findMany()).map((r) => [r.learnerId, r.questionId]), [[me.id, question.id]]);
  assert.equal((await db.assessmentQuestion.findUniqueOrThrow({ where: { id: question.id } })).checkState, "reported");
  assert.equal((await ask(id, 0)).question.reported, true);
});

test("a report for a question the learner has not seen, or without a number, is refused", async () => {
  const { sessionId: id } = await start();
  await ask(id, 0);
  await report(id, 1, 404);
  for (const n of [-1, 1.5, 1_000, "0", undefined]) await report(id, n, 400);
  await send(reportRoute, 400, { params: { id }, raw: "{" });
  assert.equal(await db.questionReport.count(), 0);
});

test("one new report does not start another check of a question that was kept before", async () => {
  const { sessionId: id } = await start();
  const { question } = await ask(id, 0), karim = await learner("karim");
  await db.questionReport.create({ data: { learnerId: karim.id, questionId: question.id, createdAt: ago(20 * MIN) } });
  await db.assessmentQuestion.update({ where: { id: question.id }, data: { checkState: "agreed", checkedAt: ago(10 * MIN) } });
  assert.deepEqual(await report(id, 0), { ok: true });
  assert.equal((await db.assessmentQuestion.findUniqueOrThrow({ where: { id: question.id } })).checkState, "agreed");
});

test("a reported question that AI finds broken no longer counts for the score", async () => {
  const { sessionId: id } = await start();
  const seen = await answerAll(id), n = seen.findIndex((q) => q.type === "mcq");
  await report(id, n);
  setAi(() => JSON.stringify({ answers: [{ n: 1, answer: "A", ambiguous: true, unsafe: false }] }));
  await runLater();
  const q = await db.assessmentQuestion.findUniqueOrThrow({ where: { id: seen[n].id } });
  assert.equal(q.checkState, "ambiguous");
  assert.ok(q.retiredAt && q.position < 0);
  assert.equal((await ask(id, n)).question.id, q.id); // whoever has it keeps it
  assert.equal((await submit(id)).scorePct, Math.round((13 / 23) * 100));
});

// ---- Hand in ----
test("handing in gives the score, saves the result and closes the test", async () => {
  const { sessionId: id } = await start();
  await answerAll(id);
  const r = await submit(id, 200, { tabSwitches: 3, pastes: 1 });
  // 14 choices of 1 point are right. Three short answers (2 points each) and the task (4 points) are empty.
  assert.deepEqual([r.form, r.scorePct, r.bySkill, r.integrity, r.scoringVersion, r.saved], ["A", 58, { sql: 58 }, { tabSwitches: 3, pastes: 1 }, SCORING_VERSION, true]);
  const saved = await db.testResult.findFirstOrThrow(), s = await row(id);
  assert.deepEqual([saved.learnerId, saved.roleId, saved.form, saved.scorePct, saved.bySkill, saved.integrity, saved.answers], [me.id, ROLE, "A", 58, { sql: 58 }, { tabSwitches: 3, pastes: 1 }, s.answers]);
  assert.ok(s.submittedAt);
  assert.equal(s.marking, "done");
  await save(id, 0, 0, 409); await extend(id, 409); await submit(id, 409);
  assert.match((await start("A", 409)).error, /already took the baseline/);
  assert.equal((await send(results, 200)).results[ROLE].baseline.scorePct, 58);
});

test("handing in twice at once saves one result", async () => {
  const { sessionId: id } = await start();
  await answerAll(id);
  const both = await Promise.all([1, 2].map(() => call(submitRoute, { params: { id }, json: { integrity: CLEAN } })));
  assert.deepEqual(both.map((r) => r.status).sort(), [200, 409]);
  assert.equal(await db.testResult.count(), 1);
});

test("a wrong hand-in body is refused and leaves the test open", async () => {
  const { sessionId: id } = await start();
  for (const integrity of [undefined, {}, { tabSwitches: 1 }, { tabSwitches: -1, pastes: 0 }, { tabSwitches: 0.5, pastes: 0 }, { tabSwitches: "1", pastes: 0 }]) {
    await send(submitRoute, 400, { params: { id }, json: { integrity } });
  }
  await send(submitRoute, 400, { params: { id }, raw: "{" });
  assert.equal((await row(id)).submittedAt, null);
});

test("huge counts are cut, and the webcam value of older pages is left out", async () => {
  const { sessionId: id } = await start();
  const { integrity } = await submit(id, 200, { tabSwitches: 50_000, pastes: 9_999, webcam: "on" });
  assert.deepEqual(integrity, { tabSwitches: 9_999, pastes: 9_999 });
  assert.deepEqual((await db.testResult.findFirstOrThrow()).integrity, integrity);
});

test("when the time is up, a test hands in and what was never reached scores zero", async () => {
  await onlyChoices();
  const { sessionId: id } = await start();
  const { question } = await ask(id, 0);
  await save(id, 0, question.options.indexOf("right"));
  await set(id, { deadline: ago(MIN) });
  assert.equal((await submit(id)).scorePct, Math.round((question.points / 24) * 100));
  await ask(id, 0);
  await ask(id, 1, 409); // no new question after the end
});

// ---- Written answers ----
test("written answers wait for AI, which gets no name, and only real quotes earn points", async () => {
  const { sessionId: id } = await start();
  await answerAll(id, "I am Nadia Rahman. I call the customer.");
  assert.deepEqual(await submit(id), { waiting: true });
  assert.deepEqual(await submit(id), { waiting: true }); // sent again
  assert.match((await start("A", 409)).error, /being checked/);
  assert.equal(await db.testResult.count(), 0);

  dropLater(); // the server stopped before marking: asking for results starts it again
  const asked = [];
  setAi(marker(asked));
  assert.deepEqual((await send(results, 200)).waiting, [{ roleId: ROLE, form: "A" }]);
  await runLater();
  assert.equal(asked.length, 1);
  assert.doesNotMatch(asked[0], /Nadia Rahman/);
  assert.equal((await db.testResult.findFirstOrThrow()).scorePct, Math.round((19 / 24) * 100)); // 14, and half of 10
  assert.equal((await row(id)).marking, "done");
  const after = await send(results, 200);
  assert.deepEqual([after.waiting, after.results[ROLE].baseline.scorePct], [[], 79]);
});

test("when AI fails, the test keeps waiting and is marked later", async () => {
  const { sessionId: id } = await start();
  await answerAll(id, "I call the customer.");
  await submit(id);
  let tries = 0;
  setAi(() => { tries++; throw new Error("down"); });
  await runLater();
  const s = await row(id);
  assert.deepEqual([tries, s.marking, await db.testResult.count()], [1, "waiting", 0]);
  assert.ok(s.markAfter > new Date());
  await send(results, 200); await runLater();
  assert.equal(tries, 1); // not before the pause is over
  await set(id, { markAfter: ago(1_000) });
  setAi(marker([]));
  await send(results, 200); await runLater();
  assert.equal((await db.testResult.findFirstOrThrow()).scorePct, 79);
});

test("an answer about being in danger brings the helplines, goes to no AI and does not count", async () => {
  const { sessionId: id } = await start();
  await answerAll(id);
  await save(id, TOTAL - 1, "I want to kill myself");
  let asked = 0;
  setAi(() => { asked++; return ""; });
  const r = await submit(id);
  await runLater();
  assert.deepEqual([r.reply, r.scorePct, asked], [SAFE_REPLY.crisis, Math.round((14 / 20) * 100), 0]);
  assert.deepEqual((await send(results, 200)).leftOut, { [ROLE]: { A: 1 } });
});

// ---- Re-assessment ----
test("the re-test needs the learner's own baseline for this role", async () => {
  await baseline({ roleId: "other-role" });
  await baseline({ learnerId: (await learner("karim")).id });
  assert.equal((await start("B", 403)).error, NO_BASELINE);
  await baseline({ scoringVersion: 1 }); // too old to compare, and its test is gone
  assert.equal((await start("B", 403)).error, OLD_BASELINE);
  assert.equal(await db.testSession.count(), 0);
  await start("A"); // so the baseline can be taken again
});

test("the re-test has its own questions, makes the report and can be taken once", async () => {
  await baseline();
  const { sessionId: id, form } = await start("B");
  assert.equal(form, "B");
  for (const q of await answerAll(id)) assert.ok(q.id.startsWith(`${ROLE}-B-`));
  await submit(id);
  const made = await db.upliftReport.findFirstOrThrow();
  assert.deepEqual([made.learnerId, made.roleId, made.before.scorePct, made.after.scorePct], [me.id, ROLE, 40, 58]);
  assert.match((await start("B", 409)).error, /once/);
  assert.match((await start("A", 409)).error, /finished both/);
});

// ---- Continue (server to server) ----
test("continue works only with this server's signature for this role", async () => {
  signIn(null);
  await db.assessmentQuestion.deleteMany();
  const go = async (signature) => (await call(carryOn, { params: { roleId: ROLE }, headers: signature === undefined ? {} : { "x-assessment-signature": signature } })).status;
  const good = sign(ROLE);
  for (const bad of [undefined, "", "wrong", "0".repeat(64), sign("other-role"), `${good}0`]) assert.equal(await go(bad), 403);
  await runLater();
  assert.equal(await db.assessmentPrep.count(), 0);
  assert.equal(await go(good), 202);
  await runLater();
  assert.equal((await db.assessmentPrep.findUniqueOrThrow({ where: { roleId: ROLE } })).status, "failed"); // the run started: this role has no skills to write about
});

test("continue refuses everything when the server has no secret", async () => {
  delete process.env.ASSESSMENT_JOB_SECRET; delete process.env.NEON_AUTH_COOKIE_SECRET;
  assert.equal((await call(carryOn, { params: { roleId: ROLE }, headers: { "x-assessment-signature": sign(ROLE) } })).status, 403);
});
