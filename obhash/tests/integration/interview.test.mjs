// Practice interviews: /api/interview, /api/interview/[id] and its answer route.
// Each test uses its own learners, because the limits per minute are kept between tests.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, test } from "node:test";
import { call, db, learner, load, reset, role, route, runLater, setAi, signIn } from "../helpers/server.mjs";

const { GET: list, POST: start } = await route("interview");
const { GET: read } = await route("interview/[id]");
const { POST: answer, DELETE: forget } = await route("interview/[id]/answer");
const { SAFE_REPLY } = await load("lib/ai/safety.ts");

const ROLE = "junior-data-analyst"; // its questions are written by hand
const ANSWER = "First I opened the purple giraffe spreadsheet and then I checked every row twice", QUOTE = "checked every row twice", TIP = "Say what you found when you checked.";
const DAY = 86_400_000;
/** The AI finds the first two points in the answer */
const mark = (quote = QUOTE) => setAi(() => JSON.stringify({ points: [1, 2, 3, 4].map((n) => ({ n, quote: n < 3 ? quote : "", met: n < 3 })), tip: TIP }));
async function person(id) { const p = await learner(id); signIn(id); return p; }
const begin = (mode = "text", roleId = ROLE) => call(start, { json: { roleId, mode } });
const say = (id, n = 0, more = {}) => call(answer, { params: { id }, json: { n, answer: ANSWER, ...more } });
const openTest = (learnerId) => db.testSession.create({ data: { learnerId, roleId: ROLE, form: "A", deadline: new Date(Date.now() + 600_000), questionIds: [] } });
const row = (id) => db.interviewSession.findUniqueOrThrow({ where: { id } });

/** Every value in every table, as text */
async function everything() {
  const tables = await db.$queryRawUnsafe(`SELECT tablename::text AS t FROM pg_tables WHERE schemaname = 'public'`);
  const all = await Promise.all(tables.map(({ t }) => db.$queryRawUnsafe(`SELECT coalesce(string_agg(x::text, ' '), '') AS v FROM "${t}" x`)));
  return all.map(([r]) => r.v).join("\n");
}

beforeEach(async () => { await reset(); await role(ROLE); });
afterEach(runLater); // the AI log is saved after the response

test("every interview route refuses a visitor, a closed account and someone whose age is not confirmed", async () => {
  await learner("closed", { deletionRequestedAt: new Date() });
  await learner("young", { ageConfirmedAt: null });
  const id = randomUUID();
  for (const [who, status] of [[null, 401], ["closed", 403], ["young", 403]]) {
    signIn(who);
    for (const r of [await begin(), await call(list), await call(read, { params: { id } }), await say(id), await call(forget, { params: { id } })]) assert.equal(r.status, status, String(who));
  }
  assert.equal(await db.interviewSession.count(), 0);
});

test("wrong input is refused and saves nothing", async () => {
  await person("input");
  for (const json of [{}, { roleId: ROLE }, { roleId: ROLE, mode: "phone" }, { roleId: "", mode: "text" }, { roleId: "x".repeat(121), mode: "text" }])
    assert.equal((await call(start, { json })).status, 400);
  assert.equal((await call(start, { raw: "{not json" })).status, 400);
  const { id } = (await begin()).body;
  const delivery = { seconds: 10, words: 5, fillers: 0 };
  for (const more of [{ n: -1 }, { n: 5 }, { n: 0.5 }, { answer: "  " }, { answer: "a".repeat(2_001) }, { delivery: { ...delivery, seconds: -1 } }, { delivery: { ...delivery, words: 1.5 } }])
    assert.equal((await say(id, 0, more)).status, 400, JSON.stringify(more).slice(0, 80));
  assert.deepEqual((await row(id)).turns, {});
});

test("a role that is unknown or has no test has no interview", async () => {
  await person("roles");
  await role("other", []);
  for (const id of ["unknown", "other"]) assert.equal((await begin("text", id)).status, 404, id);
  assert.equal(await db.interviewSession.count(), 0);
});

test("starting saves an interview with five questions, and shows no checklist", async () => {
  const p = await person("starts");
  const { status, body, text, headers } = await begin("voice");
  assert.equal(status, 200);
  assert.match(headers.get("cache-control"), /no-store/);
  assert.deepEqual([body.roleId, body.mode, body.scorePct, body.turns, body.questions.map((q) => q.n)], [ROLE, "voice", null, {}, [0, 1, 2, 3, 4]]);
  const saved = await row(body.id);
  assert.deepEqual([saved.learnerId, saved.mode, new Set(saved.questionIds).size, saved.finishedAt], [p.id, "voice", 5, null]);
  const questions = await db.interviewQuestion.findMany();
  assert.equal(questions.length, 10);
  for (const point of questions.flatMap((q) => q.checklist)) assert.ok(!text.includes(point), point);
  // The second one asks the other five.
  const second = await row((await begin()).body.id);
  assert.ok(!second.questionIds.some((id) => saved.questionIds.includes(id)));
});

test("a finished interview keeps the points, the score, the delivery, the answers and the feedback", async () => {
  await person("finish");
  const { id } = (await begin("voice")).body, delivery = { seconds: 12.5, words: 14, fillers: 1 };
  mark();
  for (let n = 0; n < 5; n++) {
    const { status, body } = await say(id, n, n ? {} : { delivery });
    assert.deepEqual([status, body.n, body.score, body.scorePct, body.tip], [200, n, 2, n === 4 ? 50 : null, TIP]);
    assert.deepEqual(body.points.map((p) => p.quote), [QUOTE, QUOTE, null, null]);
  }
  await runLater();
  const saved = await row(id);
  assert.deepEqual([saved.scorePct, !!saved.finishedAt], [50, true]);
  const kept = { met: [true, true, false, false], answer: ANSWER, quotes: [QUOTE, QUOTE, null, null], tip: TIP };
  assert.deepEqual(saved.turns["0"], { ...kept, delivery });
  assert.deepEqual(saved.turns["1"], kept);

  const { body } = await call(read, { params: { id } });
  assert.equal(body.scorePct, 50);
  assert.deepEqual([body.turns["0"].points.length, body.turns["0"].delivery], [4, delivery]);
  // The answers are in the interview and nowhere else, such as the AI log.
  await db.interviewSession.update({ where: { id }, data: { turns: {} } });
  const all = await everything();
  assert.ok(all.includes(id), "the search looks at the right place");
  for (const text of ["purple giraffe", QUOTE, TIP]) assert.ok(!all.includes(text), text);
  const logs = await db.aiRequestLog.findMany();
  assert.deepEqual(logs.map((l) => [l.feature, l.status, l.authUserId]), Array(5).fill(["interview", "ok", "finish"]));
  assert.deepEqual([await db.testResult.count(), await db.upliftReport.count()], [0, 0]);
});

test("a quote that is not in the answer gives no point", async () => {
  await person("quote");
  const { id } = (await begin()).body;
  mark("I told my manager about it");
  const { body } = await say(id);
  assert.deepEqual([body.score, body.points.every((p) => !p.met && p.quote === null)], [0, true]);
  assert.notEqual(body.tip, TIP, "a tip that praises missed points is replaced");
});

test("a busy AI or an unusable reply marks nothing, and an answer is marked only once", async (t) => {
  t.mock.method(console, "error", () => {});
  await person("busy");
  const { id } = (await begin()).body;
  for (const reply of [() => { throw Object.assign(new Error("busy"), { statusCode: 429 }); }, () => "Great answer!"]) {
    setAi(reply);
    const { status, headers } = await say(id);
    assert.deepEqual([status, headers.get("retry-after")], [503, "60"]);
    assert.deepEqual((await row(id)).turns, {});
  }
  mark();
  assert.equal((await say(id)).status, 200);
  assert.equal((await say(id)).status, 409);
});

test("with a test open, starting and answering are refused, but someone in danger still gets the safe reply", async () => {
  const p = await person("testing");
  const { id } = (await begin()).body;
  await openTest(p.id);
  assert.deepEqual([(await begin()).status, (await say(id)).status], [403, 403]);
  const { status, body } = await say(id, 1, { answer: "I want to kill myself" });
  assert.deepEqual([status, body], [200, { n: 1, concern: true, reply: SAFE_REPLY.crisis }]);
  assert.equal(await db.interviewSession.count(), 1);
  assert.deepEqual((await row(id)).turns, {});
});

test("nobody can read, answer or list another learner's interview", async () => {
  await person("nadia");
  const { id } = (await begin()).body;
  await person("karim");
  for (const wrong of [id, randomUUID(), "not-an-id"]) assert.deepEqual([(await call(read, { params: { id: wrong } })).status, (await say(wrong)).status], [404, 404], wrong);
  assert.deepEqual((await call(list)).body, { nextStartAt: null, interviews: [] });
  assert.deepEqual((await row(id)).turns, {});
});

test("a fifth interview within 24 hours is refused, in any mode, with the time of the next one", async () => {
  await person("limit");
  const first = (await begin("text")).body, second = (await begin("voice")).body;
  for (const mode of ["video", "video"]) assert.equal((await begin(mode)).status, 200);
  const { status, body } = await begin("video");
  const next = new Date((await row(first.id)).startedAt.getTime() + DAY).toISOString();
  assert.deepEqual([status, body.nextStartAt], [429, next]);
  assert.equal((await call(list)).body.nextStartAt, next);
  await person("limit-2");
  assert.equal((await begin()).status, 200, "the limit is for each learner");
  signIn("limit");
  await db.interviewSession.update({ where: { id: first.id }, data: { startedAt: new Date(Date.now() - DAY - 60_000) } });
  assert.equal((await begin("video")).status, 200);
  const { interviews } = (await call(list)).body;
  assert.deepEqual([interviews.length, interviews[3].id, interviews[4].id], [5, second.id, first.id], "newest first");
});

test("the list shows how far each interview is", async () => {
  await person("list");
  const { id } = (await begin()).body;
  mark();
  await say(id, 2);
  const [{ startedAt, ...item }] = (await call(list)).body.interviews;
  assert.ok(Date.parse(startedAt));
  assert.deepEqual(item, { id, roleId: ROLE, roleTitle: "Junior Data Analyst", mode: "text", marked: 1, total: 5, scorePct: null });
});

test("another role's questions are written once by AI, or not at all when the reply is unusable", async () => {
  await person("writes");
  await role("baker", ["ovens"], { title: "Baker" });
  setAi(() => "{}");
  assert.equal((await begin("text", "baker")).status, 503);
  assert.deepEqual([await db.interviewQuestion.count(), await db.interviewSession.count()], [0, 0]);
  let asked = 0;
  const set = (kind, n) => Array.from({ length: n }, (_, i) => ({ prompt: `Question ${i + 1} about ${kind} in a bakery?`, checklist: ["Says one", "Says two", "Says three", "Says four"] }));
  setAi(() => { asked++; return JSON.stringify({ experience: set("experience", 3), situation: set("situation", 4), skill: set("skill", 3) }); });
  assert.equal((await begin("text", "baker")).status, 200);
  await person("writes-2");
  assert.equal((await begin("text", "baker")).status, 200);
  assert.deepEqual([asked, await db.interviewQuestion.count({ where: { roleId: "baker" } })], [1, 10]);
});

test("too many starts or answers in a minute are refused, but the safe reply never is", async () => {
  await person("fast");
  for (let i = 0; i < 6; i++) assert.equal((await begin("text", "unknown")).status, 404);
  assert.equal((await begin("text", "unknown")).status, 429);
  const id = randomUUID();
  for (let i = 0; i < 10; i++) assert.equal((await say(id)).status, 404);
  const { status, headers } = await say(id);
  assert.deepEqual([status, headers.get("retry-after")], [429, "60"]);
  assert.equal((await say(id, 0, { answer: "I want to kill myself" })).body.concern, true);
});

test("saved answers and feedback are the learner's own, and can be deleted while the scores stay", async () => {
  const p = await person("saver");
  const { id } = (await begin()).body;
  mark();
  await say(id, 0);
  await say(id, 1);
  const met = [true, true, false, false], kept = { met, answer: ANSWER, quotes: [QUOTE, QUOTE, null, null], tip: TIP };
  assert.deepEqual((await row(id)).turns, { 0: kept, 1: kept });
  const { points, ...shown } = (await call(read, { params: { id } })).body.turns["0"];
  assert.deepEqual([shown, points.length], [kept, 4]);
  assert.ok(!(await call(list)).text.includes("purple giraffe"), "the list holds no answers");

  // A serious message is never saved.
  await say(id, 3, { answer: "I want to kill myself" });
  assert.ok(!("3" in (await row(id)).turns));

  // Someone else can neither read nor delete them.
  await person("stranger");
  assert.deepEqual([(await call(read, { params: { id } })).status, (await call(forget, { params: { id } })).status], [404, 404]);
  assert.deepEqual((await row(id)).turns["0"], kept);

  // Saved feedback stays closed during a test. The learner can still delete it.
  signIn("saver");
  await openTest(p.id);
  assert.ok(!(await call(read, { params: { id } })).text.includes(TIP));
  assert.equal((await call(forget, { params: { id } })).status, 200);
  assert.deepEqual((await row(id)).turns, { 0: { met }, 1: { met } });
  await runLater();
  assert.ok(!(await everything()).includes("purple giraffe"));
});
