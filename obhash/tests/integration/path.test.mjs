// The learning path routes: /api/path/[roleId], progress, check, time and report.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, test } from "node:test";
import { call, db, dropLater, learner, load, reset, role, route, runLater, setAi, setAuthDown, signIn } from "../helpers/server.mjs";

const { GET } = await route("path/[roleId]");
const { PUT: progress } = await route("path/progress");
const { POST: check } = await route("path/check");
const { POST: time } = await route("path/time");
const { POST: report } = await route("path/report");
const { SCORING_VERSION } = await load("lib/scoring.ts");

const ROLE = "data-helper", SKILLS = ["sql", "excel", "talk", "charts"];
const weakIn = (...weak) => Object.fromEntries(SKILLS.map((s) => [s, weak.includes(s) ? 20 : 95]));
const result = (learnerId, data = {}) => db.testResult.create({ data: {
  learnerId, roleId: ROLE, form: "A", takenAt: new Date(), scorePct: 40, bySkill: weakIn("sql"), answers: {}, integrity: {}, scoringVersion: SCORING_VERSION, ...data,
} });
/** A learner with a baseline who is weak in these skills, signed in */
async function withBaseline(id, ...weak) {
  const p = await learner(id);
  await result(p.id, { bySkill: weakIn(...(weak.length ? weak : ["sql"])) });
  signIn(id);
  return p;
}
const lesson = (data = {}) => db.lesson.create({ data: { skillId: "sql", position: 0, kind: "learn", title: "The first steps", why: "It helps.", body: "Read this.", minutes: 10, ...data } });
const threeLessons = async () => [await lesson(), await lesson({ position: 1, title: "The next steps" }), await lesson({
  position: 2, kind: "practice", title: "Try it", practice: "Write a query.", checklist: ["Uses a filter"], coachSteps: [{ level: "explain", text: "SECRET SOLUTION" }],
})];
const QUIZ = [
  { prompt: "What does a filter do?", options: ["Keeps some rows", "Adds rows", "Sorts rows"], answerIndex: 0 },
  { prompt: "What does a sort do?", options: ["Removes rows", "Orders rows", "Copies rows"], answerIndex: 1 },
];
const path = (roleId = ROLE) => call(GET, { params: { roleId } });
const row = (learnerId, lessonId) => db.lessonProgress.findUnique({ where: { learnerId_lessonId: { learnerId, lessonId } } });

const long = (s, n) => `${s} `.repeat(Math.ceil(n / (s.length + 1))).trim();
const written = (title) => ({ title, why: long("It helps you at work.", 30), body: [long("Read the words with care.", 420)], example: [long("One small case, step by step.", 40)], mistake: long("Going too fast.", 40), minutes: 10 });
const AI_LESSONS = JSON.stringify({ lessons: [written("The first steps"), written("The next steps")], practice: {
  title: "Try it yourself", why: long("It helps you at work.", 30), task: [long("Write what you would do.", 90)], minutes: 20, checklist: ["Says what to do", "Says why it helps", "Gives one example"],
  steps: { question: "What would you do first here?", hint: "Look at the first step again.", explain: "Do the first step, then the next one." },
} });

beforeEach(async () => { await reset(); await role(ROLE, SKILLS); });
afterEach(dropLater);

const ROUTES = (lessonId) => [
  ["path", GET, { params: { roleId: ROLE } }], ["progress", progress, { json: { lessonId, done: true } }], ["check", check, { json: { lessonId, answers: [0, 1] } }],
  ["time", time, { json: { lessonId, seconds: 30 } }], ["report", report, { json: { lessonId } }],
];

test("every path route refuses a visitor, a closed account and someone whose age is not confirmed", async () => {
  const { id } = await lesson();
  await learner("closed", { deletionRequestedAt: new Date() });
  await learner("young", { ageConfirmedAt: null });
  for (const [who, status] of [[null, 401], ["closed", 403], ["young", 403], ["no-profile", 403]]) {
    signIn(who);
    for (const [name, handler, options] of ROUTES(id)) assert.equal((await call(handler, options)).status, status, `${name}, ${who}`);
  }
  assert.equal(await db.lessonProgress.count(), 0);
});

test("without a database, or when sign-in is down, every path route answers 503", async (t) => {
  t.mock.method(console, "error", () => {});
  signIn("a");
  setAuthDown(true);
  for (const [name, handler, options] of ROUTES(randomUUID())) assert.equal((await call(handler, options)).status, 503, name);
  setAuthDown(false);
  delete process.env.DATABASE_URL;
  for (const [name, handler, options] of ROUTES(randomUUID())) assert.equal((await call(handler, options)).status, 503, name);
});

test("a role that is unknown, badly written or has too few skills has no path", async () => {
  await withBaseline("a");
  await role("small-role", ["sql", "excel"]);
  for (const id of ["unknown", "../profile", "a b", "x".repeat(121), "small-role"]) assert.equal((await path(id)).status, 404, id);
});

test("before the baseline the path is empty and locked", async () => {
  await learner("a");
  signIn("a");
  const { status, body } = await path();
  assert.equal(status, 200);
  assert.deepEqual([body.hasBaseline, body.unlocked, body.skills, body.modules], [false, false, [], []]);
});

test("the path holds the lessons and working links for the learner's own gaps, without any answers", async () => {
  await withBaseline("a", "sql");
  const [first] = await threeLessons();
  await db.lesson.update({ where: { id: first.id }, data: { quiz: QUIZ } });
  await lesson({ skillId: "excel" });
  await lesson({ position: 3, title: "A hidden one", status: "hidden" });
  const link = (n, data) => ({ skillId: "sql", url: `https://openstax.org/${n}`, title: `Page ${n}`, source: "OpenStax", checkedAt: new Date(), ...data });
  await db.resource.createMany({ data: [link(1, { failures: 1 }), link(2, { failures: 2 }), link(3, { checkedAt: null })] });

  const { status, body, text, headers } = await path();
  assert.equal(status, 200);
  assert.equal(headers.get("cache-control"), "private, no-store");
  assert.deepEqual(body.skills.map((s) => [s.id, s.state, s.links.map((l) => l.title)]), [["sql", "ready", ["Page 1"]]]);
  assert.deepEqual(body.modules.map((m) => [m.title, m.kind]), [["The first steps", "Lesson"], ["The next steps", "Lesson"], ["Try it", "Practice task"]]);
  assert.deepEqual(body.modules[0].quiz, QUIZ.map(({ prompt, options }) => ({ prompt, options })));
  for (const secret of ["answerIndex", "coachSteps", "SECRET SOLUTION"]) assert.ok(!text.includes(secret), secret);
});

test("another learner's progress and reflection are not on my path", async () => {
  const [first] = await threeLessons();
  await withBaseline("a");
  assert.equal((await call(progress, { json: { lessonId: first.id, done: true, reflection: "PRIVATE" } })).status, 200);
  assert.equal((await path()).body.modules[0].reflection, "PRIVATE");
  await withBaseline("b");
  const { body, text } = await path();
  assert.equal(body.modules[0].doneAt, null);
  assert.ok(!text.includes("PRIVATE"));
});

test("missing lessons are written after the response and saved for everyone", async () => {
  await withBaseline("a");
  let asked = 0;
  setAi(() => { asked++; return AI_LESSONS; });
  assert.equal((await path()).body.skills[0].state, "writing");
  assert.equal(asked, 0, "the learner does not wait for AI");
  await runLater();
  await runLater(); // the AI log
  assert.deepEqual([asked, await db.lesson.count({ where: { skillId: "sql", status: "published" } })], [1, 3]);
  assert.equal((await db.lessonPrep.findUnique({ where: { skillId: "sql" } })).status, "ready");
  const log = await db.aiRequestLog.findFirstOrThrow();
  assert.deepEqual([log.feature, log.status, log.authUserId], ["lesson_writing", "ok", null]);
  await withBaseline("b");
  assert.equal((await path()).body.modules.length, 3);
});

test("a busy AI is not a failure, and three bad replies let the learner go on without the skill", async (t) => {
  t.mock.method(console, "error", () => {});
  t.mock.method(console, "warn", () => {});
  await withBaseline("a");
  const prep = () => db.lessonPrep.findUnique({ where: { skillId: "sql" } });
  setAi(() => { throw Object.assign(new Error("busy"), { statusCode: 429 }); });
  await path();
  await runLater();
  assert.equal((await prep()).failures, 0);
  setAi(() => "no lessons here");
  for (const failures of [1, 2, 3]) {
    const { body } = await path();
    assert.deepEqual([body.skills[0].state, body.unlocked], ["writing", false]);
    await runLater();
    assert.equal((await prep()).failures, failures);
  }
  const { body } = await path();
  assert.deepEqual([body.skills[0].state, body.unlocked, (await prep()).status], ["failed", true, "failed"]);
  assert.equal(await db.lesson.count(), 0);
  await runLater(); // the last AI log
});

test("lessons for a third new role wait until tomorrow", async () => {
  const p = await withBaseline("a");
  for (const roleId of ["one", "two"]) await result(p.id, { roleId, takenAt: new Date(Date.now() - 3_600_000) });
  assert.equal((await path()).body.skills[0].state, "tomorrow");
  await runLater(); // a request to AI would be an error
  assert.equal(await db.lessonPrep.count(), 0);
});

test("the re-assessment unlocks at 60% of the lessons, and stays open once it was started", async () => {
  const p = await withBaseline("a");
  const [one, two] = await threeLessons();
  const state = async () => { const { needed, unlocked } = (await path()).body; return [needed, unlocked]; };
  await call(progress, { json: { lessonId: one.id, done: true } });
  assert.deepEqual(await state(), [2, false]);
  await call(progress, { json: { lessonId: two.id, done: true } });
  assert.deepEqual(await state(), [2, true]);
  await call(progress, { json: { lessonId: two.id, done: false } });
  assert.deepEqual(await state(), [2, false]);
  await db.testSession.create({ data: { learnerId: p.id, roleId: ROLE, form: "B", deadline: new Date(), questionIds: [] } });
  assert.deepEqual(await state(), [2, true]);
});

test("progress saves done, not done and a trimmed reflection, each without changing the other", async () => {
  const p = await withBaseline("a");
  const { id } = await lesson();
  const save = async (json) => { assert.deepEqual((await call(progress, { json: { lessonId: id, ...json } })).body, { ok: true }); return row(p.id, id); };
  const { doneAt } = await save({ done: true });
  assert.ok(doneAt);
  const again = await save({ done: true, reflection: "  I learned filters.  " });
  assert.deepEqual([again.doneAt, again.reflection], [doneAt, "I learned filters."]);
  const undone = await save({ done: false });
  assert.deepEqual([undone.doneAt, undone.reflection], [null, "I learned filters."]);
  assert.equal((await save({ reflection: "   " })).reflection, null);
  assert.equal(await db.lessonProgress.count(), 1);
});

test("a lesson with a quick check is done only after every answer is right", async () => {
  const p = await withBaseline("a");
  const { id } = await lesson({ quiz: QUIZ });
  const done = () => call(progress, { json: { lessonId: id, done: true } });
  const answer = (...answers) => call(check, { json: { lessonId: id, answers } });
  assert.equal((await done()).status, 409);
  assert.deepEqual((await answer(0, 0)).body, { right: [true, false], passed: false });
  assert.equal(await row(p.id, id), null);
  assert.deepEqual((await answer(0, 1)).body, { right: [true, true], passed: true });
  const saved = await row(p.id, id);
  assert.ok(saved.doneAt && saved.passedAt);
  const first = new Date("2026-01-02T03:04:05Z");
  await db.lessonProgress.updateMany({ data: { doneAt: first, passedAt: first } });
  assert.equal((await answer(0, 1)).body.passed, true);
  const again = await row(p.id, id);
  assert.deepEqual([again.doneAt, again.passedAt], [first, first], "passing it again keeps the first dates");
  await call(progress, { json: { lessonId: id, done: false } });
  assert.equal((await done()).status, 200, "a passed check is not asked again");
});

test("a check with another number of answers, no questions or a hidden lesson has changed", async () => {
  await withBaseline("a");
  const { id } = await lesson({ quiz: QUIZ }), plain = await lesson({ position: 1 }), hidden = await lesson({ position: 2, quiz: QUIZ, status: "hidden" });
  for (const [lessonId, answers] of [[id, [0]], [id, [0, 1, 1]], [plain.id, [0]], [hidden.id, [0, 1]], [randomUUID(), [0, 1]]])
    assert.equal((await call(check, { json: { lessonId, answers } })).status, 409);
  assert.equal(await db.lessonProgress.count(), 0);
});

test("wrong input is refused and saves nothing", async () => {
  await withBaseline("a");
  const { id: lessonId } = await lesson({ quiz: QUIZ });
  for (const [handler, ...bodies] of [
    [progress, {}, { lessonId }, { lessonId: "x", done: true }, { lessonId, done: "yes" }, { lessonId, reflection: "a".repeat(1001) }],
    [check, {}, { lessonId, answers: [] }, { lessonId, answers: [4] }, { lessonId, answers: [-1] }, { lessonId, answers: [0, 0, 0, 0, 0, 0] }, { lessonId: "x", answers: [0] }],
    [time, {}, { lessonId, seconds: 0 }, { lessonId, seconds: 61 }, { lessonId, seconds: 1.5 }, { lessonId: "x", seconds: 5 }],
    [report, {}, { lessonId: "x" }],
  ]) {
    for (const json of bodies) assert.equal((await call(handler, { json })).status, 400, JSON.stringify(json).slice(0, 80));
    assert.equal((await call(handler, { raw: "{not json" })).status, 400);
  }
  assert.equal(await db.lessonProgress.count(), 0);
});

test("a lesson that is unknown or hidden can't be used, unless the learner had begun it", async () => {
  const p = await withBaseline("a");
  const { id } = await lesson({ status: "hidden" });
  for (const lessonId of [randomUUID(), id]) for (const [handler, more] of [[progress, { done: true }], [time, { seconds: 5 }], [report, {}]])
    assert.equal((await call(handler, { json: { lessonId, ...more } })).status, 404);
  assert.equal(await db.lessonProgress.count(), 0);
  await db.lessonProgress.create({ data: { learnerId: p.id, lessonId: id } });
  assert.equal((await call(progress, { json: { lessonId: id, done: true } })).status, 200);
  assert.equal((await call(time, { json: { lessonId: id, seconds: 5 } })).status, 200);
  assert.equal((await path()).body.modules[0].id, id, "a finished lesson stays on the path");
});

test("time counts only what has really passed, up to three times the planned minutes", async () => {
  const p = await withBaseline("a");
  const { id } = await lesson({ minutes: 2 });
  const add = async (seconds) => { assert.equal((await call(time, { json: { lessonId: id, seconds } })).status, 200); return (await row(p.id, id)).seconds; };
  const put = (seconds, ago) => db.lessonProgress.updateMany({ data: { seconds, timedAt: new Date(Date.now() - ago) } });
  assert.equal(await add(60), 60);
  await put(60, 20_000);
  const later = await add(60);
  assert.ok(later >= 80 && later <= 90, `20 seconds passed, and ${later - 60} were added`);
  await put(350, 600_000);
  assert.equal(await add(60), 360);
  assert.equal(await add(60), 360);
});

test("a learner's report counts once, and the third learner's report hides the lesson", async () => {
  const { id } = await lesson();
  const send = async () => (await call(report, { json: { lessonId: id } })).status;
  const status = async () => (await db.lesson.findUnique({ where: { id } })).status;
  const a = await withBaseline("a");
  assert.equal(await send(), 200);
  const { reportedAt } = await row(a.id, id);
  assert.equal(await send(), 200);
  assert.deepEqual((await row(a.id, id)).reportedAt, reportedAt);
  assert.equal((await path()).body.modules[0].reported, true);
  await withBaseline("b");
  await send();
  assert.equal(await status(), "published");
  await withBaseline("c");
  await send();
  assert.equal(await status(), "hidden");
  assert.equal((await path()).body.modules.length, 0);
  await withBaseline("d");
  assert.equal(await send(), 404);
});

test("reports from before a person reviewed the lesson no longer count", async () => {
  const { id } = await lesson({ reviewedAt: new Date(Date.now() - 60_000) });
  for (const who of ["a", "b"]) await db.lessonProgress.create({ data: { learnerId: (await learner(who)).id, lessonId: id, reportedAt: new Date(Date.now() - 120_000) } });
  await withBaseline("c");
  await call(report, { json: { lessonId: id } });
  assert.equal((await db.lesson.findUnique({ where: { id } })).status, "published");
});
