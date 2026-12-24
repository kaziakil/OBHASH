// Tests a whole test sitting on the server (lib/assessment/session.ts, mark.ts): start, questions, answers, clock, hand in, marks.
// The real code runs on an empty database in memory, and the AI's replies are made up here. What that can't prove (such as
// locks between two servers): see test-db.mjs. The pure rules of the clock are in check-test-session.mjs.
// Run: npm run check:test-session-db
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { db, dropLater, empty, learner, load, runLater, setAi, signIn } from "./test-db.mjs";

const S = await load("lib/assessment/session.ts");
const { FORM_SIZE, NO_BASELINE, POINTS, slotType } = await load("lib/assessment/plan.ts");
const { SCORING_VERSION } = await load("lib/scoring.ts");

const ROLE = "data-helper", MIN = 60_000, TOTAL = FORM_SIZE.A, CLEAN = { tabSwitches: 0, pastes: 0 };
const req = () => new Request("http://localhost/");
const refused = (status, message) => (e) => {
  assert.ok(e instanceof S.HttpError, String(e?.stack ?? e));
  assert.equal(e.status, status, e.message);
  if (message) assert.match(e.message, message);
  return true;
};
const near = (actual, expected, what) => assert.ok(Math.abs(+new Date(actual) - expected) < 3_000, `${what}: ${actual}`);

/** Positions from..to of a form, already checked. The right option is always "right", at a different place each time. */
const write = (form, from = 0, to = TOTAL) => db.assessmentQuestion.createMany({
  data: Array.from({ length: to - from }, (_, i) => {
    const position = from + i, type = slotType(form, position), answerIndex = position % 4;
    return {
      id: `${ROLE}-${form}-${position}`, roleId: ROLE, form, position, batch: 0, skillId: "sql", type, prompt: `Question ${position}?`, points: POINTS[type],
      ...(type === "mcq" ? { options: [0, 1, 2, 3].map((o) => (o === answerIndex ? "right" : `wrong ${o}`)), answerIndex } : { options: [], rubric: "Names the customer; Offers a refund" }),
    };
  }),
});
/** Another server is writing the rest, so nothing here starts to write */
const writing = () => db.assessmentPrep.create({ data: { roleId: ROLE, status: "generating", leaseUntil: new Date(Date.now() + 10 * MIN) } });
/** Turns the short answers into choices, for tests that answer the first questions: which ones come first is random */
const onlyChoices = () => db.assessmentQuestion.updateMany({ where: { type: "short" }, data: { type: "mcq", options: ["right", "b", "c", "d"], answerIndex: 0 } });
const row = (id) => db.testSession.findUniqueOrThrow({ where: { id } });
const set = (id, data) => db.testSession.update({ where: { id }, data });
const start = (form = "A") => S.openSession(ROLE, form, req());
/** Opens question n */
async function open(id, n) {
  const r = await S.questionAt(id, n, req());
  assert.equal(r.waiting, false);
  const { reported = false, ...question } = r.served.question; // left out when a question is new
  assert.equal(reported, false);
  return { ...r.served, question };
}
/** Answers every question: the right option, and `text` for written ones (null: no answer) */
async function answerAll(id, text = null) {
  for (let n = 0; n < TOTAL; n++) {
    const { question } = await open(id, n);
    await S.saveAnswer(id, n, question.type === "mcq" ? question.options.indexOf("right") : text);
  }
}
const baseline = (learnerId, data = {}) => db.testResult.create({ data: {
  learnerId, roleId: ROLE, form: "A", takenAt: new Date(Date.now() - 60 * MIN), scorePct: 40, bySkill: { sql: 40 }, answers: {}, integrity: CLEAN, scoringVersion: SCORING_VERSION, ...data,
} });

let me;
beforeEach(async () => {
  await empty();
  // A role without skills, so no learning path stands between the two tests.
  await db.role.create({ data: { id: ROLE, title: "Data helper", description: "", onetId: "1", onetTitle: "", onetVersion: "1" } });
  await write("A"); await write("B");
  me = await learner("nadia");
  signIn("nadia");
});

test("starting a test", async () => {
  const s = await start();
  assert.deepEqual([s.form, s.total, s.unlocked, s.answered, s.expired, s.status, s.paused], ["A", TOTAL, 1, [], false, "ready", false]);
  near(s.deadline, Date.now() + 20 * MIN, "deadline");
});

test("who may start", async () => {
  signIn(null);
  await assert.rejects(start(), refused(401));
  signIn("stranger");
  await assert.rejects(start(), refused(403, /profile/));
  signIn("nadia");
  await db.learnerProfile.update({ where: { id: me.id }, data: { ageConfirmedAt: null } });
  await assert.rejects(start(), refused(403, /16 or older/));
  await db.learnerProfile.update({ where: { id: me.id }, data: { deletionRequestedAt: new Date() } });
  await assert.rejects(start(), refused(403, /closed/));
  await db.learnerProfile.update({ where: { id: me.id }, data: { deletionRequestedAt: null, ageConfirmedAt: new Date() } });
  await assert.rejects(S.openSession("no-such-role", "A", req()), refused(404));
  assert.equal(await db.testSession.count(), 0);
});

test("coming back opens the same test, with its clock, questions and answers", async () => {
  await onlyChoices();
  const [s, twice] = await Promise.all([start(), start()]); // a page that asks twice
  assert.equal(s.sessionId, twice.sessionId);
  const first = await open(s.sessionId, 0);
  await S.saveAnswer(s.sessionId, 0, 2);
  // Also without an age answer: a running test is never interrupted.
  await db.learnerProfile.update({ where: { id: me.id }, data: { ageConfirmedAt: null } });
  const back = await start();
  assert.deepEqual([back.sessionId, back.deadline, back.unlocked, back.answered], [s.sessionId, s.deadline, 2, [0]]);
  assert.deepEqual(await open(s.sessionId, 0), { ...first, answer: 2 });
  assert.equal(await db.testSession.count(), 1);
});

test("one question at a time, without its key", async () => {
  await onlyChoices();
  const { sessionId: id } = await start();
  await assert.rejects(open(id, 1), refused(403));
  for (const n of [-1, 0.5, NaN, TOTAL]) await assert.rejects(open(id, n), refused(403));
  await assert.rejects(S.saveAnswer(id, 0, 0), refused(403)); // not opened yet
  const { question } = await open(id, 0);
  assert.deepEqual(Object.keys(question).sort(), ["id", "options", "points", "prompt", "skillId", "type"]);
  assert.equal((await S.saveAnswer(id, 0, 1)).unlocked, 2);
  await assert.rejects(S.saveAnswer(id, 1, 1), refused(403));
  await assert.rejects(open(id, 2), refused(403));
  await open(id, 1);
  assert.equal((await S.saveAnswer(id, 0, 3)).unlocked, 2); // an older answer changed: nothing new opens
});

test("two requests for a question get the same one", async () => {
  const { sessionId: id } = await start();
  const [a, b] = await Promise.all([open(id, 0), open(id, 0)]);
  assert.deepEqual(a, b);
  assert.equal((await row(id)).questionIds.length, 1);
});

test("every question comes once, the practical task last", async () => {
  const { sessionId: id } = await start();
  await answerAll(id);
  const { questionIds, unlocked } = await row(id);
  assert.equal(new Set(questionIds).size, TOTAL);
  assert.equal(questionIds.at(-1), `${ROLE}-A-${TOTAL - 1}`);
  assert.equal(unlocked, TOTAL);
});

test("mixed options are saved in their original order", async () => {
  const { sessionId: id } = await start();
  let mixed = 0;
  for (let n = 0; n < TOTAL; n++) {
    const { question: q } = await open(id, n);
    if (q.type !== "mcq") { await S.saveAnswer(id, n, "text"); continue; }
    const original = (await db.assessmentQuestion.findUniqueOrThrow({ where: { id: q.id } })).options;
    assert.deepEqual([...q.options].sort(), [...original].sort());
    if (q.options.join() !== original.join()) mixed++;
    for (let pick = 0; pick < 4; pick++) {
      await S.saveAnswer(id, n, pick);
      assert.equal(original[(await row(id)).answers[q.id]], q.options[pick]);
      assert.equal((await open(id, n)).answer, pick); // the learner sees their own choice again
    }
  }
  assert.ok(mixed > 0); // all 14 in their original order by chance: 1 in 24 to the power of 14
});

test("only a fitting answer is saved, and null clears it", async () => {
  const { sessionId: id } = await start();
  for (let n = 0; n < TOTAL; n++) {
    const { question: q } = await open(id, n);
    for (const bad of q.type === "mcq" ? ["right", 4, -1, 1.5, NaN] : [1]) await assert.rejects(S.saveAnswer(id, n, bad), refused(400), String(bad));
    await S.saveAnswer(id, n, q.type === "mcq" ? 0 : "text");
  }
  assert.ok(!(await S.saveAnswer(id, 0, null)).answered.includes(0));
  assert.equal(Object.keys((await row(id)).answers).length, TOTAL - 1);
});

test("two answers saved at once are both kept", async () => {
  await onlyChoices();
  const { sessionId: id } = await start();
  await open(id, 0); await S.saveAnswer(id, 0, 0); await open(id, 1);
  await Promise.all([S.saveAnswer(id, 0, 1), S.saveAnswer(id, 1, 2)]);
  assert.deepEqual([(await open(id, 0)).answer, (await open(id, 1)).answer], [1, 2]);
});

test("after the time is up no answer is saved", async () => {
  await onlyChoices();
  const { sessionId: id } = await start();
  await open(id, 0);
  await set(id, { deadline: new Date(Date.now() - 1_000) }); // inside the grace
  assert.equal((await S.saveAnswer(id, 0, 1)).expired, true);
  await set(id, { deadline: new Date(Date.now() - MIN) });
  await assert.rejects(S.saveAnswer(id, 0, 2), refused(409, /Time is up/));
  assert.equal((await open(id, 0)).answer, 1);
  assert.equal((await start()).sessionId, id); // still handed out, so that the browser can hand it in
});

test("more time can be added near the end, as often as needed", async () => {
  const s = await start(), id = s.sessionId;
  assert.equal((await S.extendSession(id)).deadline, s.deadline); // too early: nothing changes
  for (let i = 0; i < 3; i++) {
    const deadline = new Date(Date.now() + 2 * MIN);
    await set(id, { deadline });
    assert.equal(+new Date((await S.extendSession(id)).deadline), +deadline + 5 * MIN);
  }
  const deadline = new Date(Date.now() + 2 * MIN);
  await set(id, { deadline });
  await Promise.all([S.extendSession(id), S.extendSession(id)]); // a double click
  assert.equal(+(await row(id)).deadline, +deadline + 5 * MIN);
  await set(id, { deadline: new Date(Date.now() - MIN) });
  await assert.rejects(S.extendSession(id), refused(409, /Time is up/));
});

test("the clock stands still while a question is being written", async () => {
  await db.assessmentQuestion.deleteMany({ where: { form: "A", position: { gte: 1 } } });
  await writing();
  const s = await start(), id = s.sessionId;
  await open(id, 0); await S.saveAnswer(id, 0, 1);
  const wait = await S.questionAt(id, 1, req());
  assert.deepEqual([wait.waiting, wait.state.paused, wait.state.status, wait.state.total], [true, true, "generating", TOTAL]);
  await assert.rejects(S.submitSession(id, CLEAN, req()), refused(409, /still being written/));

  // The wait began 30 minutes ago, 10 minutes before the end. Asking again does not start it again.
  const waitingSince = new Date(Date.now() - 30 * MIN), deadline = new Date(+waitingSince + 10 * MIN);
  await set(id, { waitingSince, deadline });
  const still = await S.questionAt(id, 1, req());
  assert.equal(still.state.expired, false);
  near(still.state.deadline, Date.now() + 10 * MIN, "deadline while waiting");
  assert.equal(+(await row(id)).waitingSince, +waitingSince);
  await assert.rejects(S.saveAnswer(id, 0, 2), refused(423));

  await write("A", 1, 2);
  assert.equal((await open(id, 1)).question.id, `${ROLE}-A-1`);
  const after = await row(id);
  assert.equal(after.waitingSince, null);
  near(after.deadline, Date.now() + 10 * MIN, "deadline after the wait");
  await S.saveAnswer(id, 0, 2); // and answers can be changed again
});

test("a question that is not checked yet is held back for a moment", async () => {
  await writing();
  const id = (await start()).sessionId;
  await db.assessmentQuestion.updateMany({ where: { form: "A" }, data: { checkState: "waiting", createdAt: new Date() } });
  assert.equal((await S.questionAt(id, 0, req())).waiting, true);
  await db.assessmentQuestion.updateMany({ where: { form: "A" }, data: { createdAt: new Date(Date.now() - MIN) } });
  await open(id, 0);
});

test("handing in gives the score and closes the test", async () => {
  const { sessionId: id } = await start();
  await answerAll(id);
  assert.equal(await S.hasOpenTest("nadia"), true);
  const r = await S.submitSession(id, { tabSwitches: 3, pastes: 1 }, req());
  // 14 choices of 1 point are right; 3 short answers (2 points) and the task (4 points) are empty.
  assert.deepEqual([r.scorePct, r.bySkill, r.saved], [Math.round((14 / 24) * 100), { sql: 58 }, true]);
  const saved = await db.testResult.findFirstOrThrow();
  assert.deepEqual([saved.learnerId, saved.form, saved.scorePct, saved.integrity, saved.scoringVersion], [me.id, "A", 58, { tabSwitches: 3, pastes: 1 }, SCORING_VERSION]);
  assert.equal(await S.hasOpenTest("nadia"), false);
  await assert.rejects(S.saveAnswer(id, 0, 0), refused(409));
  await assert.rejects(S.extendSession(id), refused(409));
  await assert.rejects(start(), refused(409, /already took the baseline/));
});

test("handing in twice saves one result", async () => {
  const { sessionId: id } = await start();
  await answerAll(id);
  const both = await Promise.allSettled([S.submitSession(id, CLEAN, req()), S.submitSession(id, { tabSwitches: 9, pastes: 9 }, req())]);
  assert.deepEqual(both.map((r) => r.status).sort(), ["fulfilled", "rejected"]);
  refused(409, /already submitted/)(both.find((r) => r.status === "rejected").reason);
  await assert.rejects(S.submitSession(id, CLEAN, req()), refused(409, /already submitted/));
  assert.equal(await db.testResult.count(), 1);
});

test("a question never reached scores zero", async () => {
  const { sessionId: id } = await start();
  const { question } = await open(id, 0);
  await S.saveAnswer(id, 0, question.type === "mcq" ? question.options.indexOf("right") : null);
  await set(id, { deadline: new Date(Date.now() - MIN) });
  const r = await S.submitSession(id, CLEAN, req());
  assert.equal(r.scorePct, question.type === "mcq" ? Math.round(100 / 24) : 0);
});

test("written answers wait for marks, then the result comes", async () => {
  const { sessionId: id } = await start();
  await answerAll(id, "I call the customer.");
  const reply = await S.submitSession(id, CLEAN, req());
  assert.deepEqual(reply, { waiting: true });
  assert.deepEqual(await S.submitSession(id, CLEAN, req()), { waiting: true }); // sent again
  await assert.rejects(start(), refused(409, /being checked/));
  assert.equal(await db.testResult.count(), 0);

  // The first point is covered. The quote for the second is not in the answer, so it earns nothing.
  let asked = 0;
  setAi(({ prompt }) => {
    const n = prompt.match(/<answer /g).length;
    asked += n;
    return JSON.stringify({ answers: Array.from({ length: n }, (_, i) => ({ q: i + 1, points: [{ n: 1, quote: "call the customer", met: true }, { n: 2, quote: "offer a refund", met: true }] })) });
  });
  dropLater(); // the work after handing in got lost: asking for results starts it again
  assert.deepEqual((await S.testResults()).waiting, [{ roleId: ROLE, form: "A" }]);
  await runLater();
  assert.equal(asked, 4);
  assert.equal((await db.testResult.findFirstOrThrow()).scorePct, Math.round((19 / 24) * 100)); // 14 + half of 10
  assert.equal((await row(id)).marking, "done");
  assert.deepEqual((await S.testResults()).waiting, []);
});

test("an answer about being in danger goes to no AI and is left out of the score", async () => {
  const { sessionId: id } = await start();
  await answerAll(id);
  const n = (await row(id)).questionIds.length - 1;
  await S.saveAnswer(id, n, "I want to kill myself");
  const r = await S.submitSession(id, CLEAN, req()); // no AI is set, so a request would fail
  assert.ok(r.reply);
  assert.equal(r.scorePct, Math.round((14 / 20) * 100));
  assert.deepEqual((await S.testResults()).leftOut, { [ROLE]: { A: 1 } });
});

test("nobody can use someone else's test", async () => {
  await onlyChoices();
  const { sessionId: id } = await start();
  await open(id, 0); await S.saveAnswer(id, 0, 1);
  const before = await row(id);
  await learner("karim");
  signIn("karim");
  for (const call of [() => S.questionAt(id, 0, req()), () => S.saveAnswer(id, 0, 2), () => S.extendSession(id), () => S.submitSession(id, CLEAN, req())]) {
    await assert.rejects(call(), refused(404));
  }
  await assert.rejects(S.saveAnswer("not-an-id", 0, 2), refused(404));
  assert.deepEqual(await row(id), before);
  assert.notEqual((await start()).sessionId, id);
  assert.equal(await S.hasOpenTest("nobody"), false);
});

test("the re-test needs a baseline of your own, for this role", async () => {
  await assert.rejects(start("B"), (e) => refused(403)(e) && e.message === NO_BASELINE);
  await baseline(me.id, { roleId: "other-role" });
  await baseline((await learner("karim")).id);
  await assert.rejects(start("B"), refused(403));
  assert.equal(await db.testSession.count(), 0);
  await baseline(me.id);
  assert.equal((await start("B")).form, "B");
});

test("the re-test makes the report, and then both tests are closed", async () => {
  await baseline(me.id);
  const { sessionId: id } = await start("B");
  await answerAll(id);
  await S.submitSession(id, CLEAN, req());
  const report = await db.upliftReport.findFirstOrThrow();
  assert.deepEqual([report.learnerId, report.before.scorePct, report.after.scorePct], [me.id, 40, 58]);
  await assert.rejects(start("B"), refused(409, /once/));
  await assert.rejects(start("A"), refused(409, /finished both/));
});
