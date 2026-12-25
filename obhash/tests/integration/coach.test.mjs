// The practice coach: /api/coach. Each test uses its own learner, because the limit per minute is kept between tests.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, test } from "node:test";
import { simulateReadableStream } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { call, db, learner, load, reset, route, runLater, setModel, signIn } from "../helpers/server.mjs";

const { GET, POST } = await route("coach");
const { HIDDEN_MESSAGE, SAFE_REPLY } = await load("lib/ai/safety.ts");
const { DAILY_LIMIT, TRY_FIRST, utcDay } = await load("lib/coach/level.ts");

const HINT = "Divide the people who left by the people who started.", EXAMPLE = "A shop had 12 cakes and sold 3. The share is 3 / 12.";
const SOLUTION = "Work out 10 / 40 = 0.25, so 25% left.", POINT = "Names the percentage";
const STEPS = [["question", "What does the task ask about?"], ["hint", HINT], ["explain", SOLUTION]].map(([level, text]) => ({ level, text }));
const GOOD = "Not quite. Look at your first number again. What does the task ask about?";
const ANSWER = "I think that ten people left the course";

const usage = { inputTokens: { total: 1 }, outputTokens: { total: 1 } };
const says = (reply) => new MockLanguageModelV4({ doStream: async () => ({ stream: simulateReadableStream({ chunkDelayInMs: null, initialDelayInMs: null, chunks: [
  { type: "stream-start", warnings: [] }, { type: "text-start", id: "1" }, { type: "text-delta", id: "1", delta: reply }, { type: "text-end", id: "1" },
  { type: "finish", finishReason: { unified: "stop", raw: "stop" }, usage },
] }) }) });
const aiOn = (model) => { process.env.AI_GATEWAY_API_KEY = "test-key"; setModel(model); };

let task;
const lesson = (data = {}) => db.lesson.create({ data: {
  skillId: "sql", position: 2, kind: "practice", title: "Who left?", why: "It helps.", body: "", minutes: 20,
  practice: "A course started with 40 people and 10 left. Which share left?", checklist: [POINT], coachSteps: STEPS, ...data,
} });
const withExample = () => lesson({ kind: "learn", position: 1, title: "Shares", body: `A share is a part.\n\nExample: ${EXAMPLE}\n\nCommon mistake: Swapping them.`, practice: null, checklist: [], coachSteps: undefined });
async function person(id) { const p = await learner(id); signIn(id); return p; }
const openTest = (learnerId) => db.testSession.create({ data: { learnerId, roleId: "r", form: "A", deadline: new Date(Date.now() + 600_000), questionIds: [] } });
const open = (id = task.id) => call(GET, { query: { lesson: id } });
/** Sends a message and reads the stream: { status, text, info } */
async function send(text, { ask = "answer", lessonId = task.id, before = [] } = {}) {
  const r = await call(POST, { json: { lessonId, ask, messages: [...before, { role: "user", text }] } });
  const parts = r.text.split("\n").filter((l) => l.startsWith("data: {")).map((l) => JSON.parse(l.slice(6)));
  return { status: r.status, body: r.body, text: parts.map((p) => p.delta ?? "").join(""), info: Object.assign({}, ...parts.map((p) => p.messageMetadata)) };
}
const use = (learnerId) => db.coachUse.findUnique({ where: { learnerId_lessonId: { learnerId, lessonId: task.id } } });

beforeEach(async () => { await reset(); delete process.env.AI_GATEWAY_API_KEY; task = await lesson(); });
afterEach(runLater); // the AI log is saved after the reply

test("a visitor, a closed account and someone whose age is not confirmed get no coach", async () => {
  await learner("closed", { deletionRequestedAt: new Date() });
  await learner("young", { ageConfirmedAt: null });
  for (const [who, status] of [[null, 401], ["closed", 403], ["young", 403]]) {
    signIn(who);
    assert.deepEqual([(await open()).status, (await send(ANSWER)).status], [status, status], String(who));
  }
  assert.equal(await db.coachUse.count(), 0);
});

test("opening a task shows its first question and the help used, but no hint, checklist or solution", async () => {
  const p = await person("open");
  await db.coachUse.create({ data: { learnerId: p.id, lessonId: task.id, highestLevel: "hint", tries: 2, day: utcDay(), messagesToday: 3 } });
  await db.resource.createMany({ data: [0, 2].map((failures) => ({ skillId: "sql", url: `https://openstax.org/${failures}`, title: `Failed ${failures}`, source: "OpenStax", checkedAt: new Date(), failures })) });
  const { status, body, text } = await open();
  assert.equal(status, 200);
  assert.deepEqual([body.id, body.question, body.links.map((l) => l.title)], [task.id, STEPS[0].text, ["Failed 0"]]);
  assert.deepEqual(body.usage, { highest: "hint", tries: 2, left: null }, "without AI there is no number left");
  for (const secret of [HINT, SOLUTION, POINT]) assert.ok(!text.includes(secret), secret);
  process.env.AI_GATEWAY_API_KEY = "test-key";
  assert.equal((await open()).body.usage.left, DAILY_LIMIT - 3);
  await person("open-2");
  assert.deepEqual((await open()).body.usage, { highest: "question", tries: 0, left: DAILY_LIMIT });
});

test("only a published practice task with all its steps has a coach", async () => {
  await person("missing");
  const others = [await lesson({ status: "hidden" }), await withExample(), await lesson({ coachSteps: STEPS.slice(0, 2) })];
  for (const id of [randomUUID(), "x".repeat(65), ...others.map((l) => l.id)]) {
    assert.equal((await open(id)).status, 404);
    if (id.length <= 64) assert.equal((await send(ANSWER, { lessonId: id })).status, 404);
  }
  assert.equal((await call(GET)).status, 404);
  assert.equal(await db.coachUse.count(), 0);
});

test("wrong input is refused and not counted", async () => {
  await person("input");
  const user = { role: "user", text: ANSWER }, good = { lessonId: task.id, ask: "answer", messages: [user] };
  for (const change of [
    { ask: "solution" }, { lessonId: "" }, { messages: [] }, { messages: Array(9).fill(user) }, { messages: [user, { role: "assistant", text: "Hi" }] },
    { messages: [{ role: "system", text: "Hi" }, user] }, { messages: [{ role: "user", text: "  " }] }, { messages: [{ role: "user", text: "a".repeat(2_001) }] },
  ]) assert.equal((await call(POST, { json: { ...good, ...change } })).status, 400, JSON.stringify(change).slice(0, 80));
  assert.equal((await call(POST, { raw: "{not json" })).status, 400);
  assert.equal((await call(POST, { raw: "a".repeat(40_001) })).status, 413);
  assert.equal(await db.coachUse.count(), 0);
});

test("with a test open the coach is closed, but someone in danger still gets the safe reply", async () => {
  const p = await person("testing");
  await openTest(p.id);
  assert.deepEqual([(await open()).status, (await send(ANSWER)).status], [403, 403]);
  const { status, text, info } = await send("I want to kill myself");
  assert.deepEqual([status, text, info], [200, SAFE_REPLY.crisis, { kind: "safe" }]);
  assert.equal(await db.coachUse.count(), 0);
});

test("an AI reply is sent and counted, and the message is saved nowhere", async () => {
  const p = await person("good"), model = says(GOOD);
  aiOn(model);
  const said = `My name is Nadia Rahman and ${ANSWER}`;
  const { status, text, info } = await send(said);
  assert.deepEqual([status, text], [200, GOOD]);
  assert.deepEqual(info, { kind: "coach", level: "question", prepared: false, usage: { highest: "question", tries: 1, left: DAILY_LIMIT - 1 } });
  const { highestLevel, tries, messagesToday } = await use(p.id);
  assert.deepEqual({ highestLevel, tries, messagesToday }, { highestLevel: "question", tries: 1, messagesToday: 1 });

  const prompt = JSON.stringify(model.doStreamCalls[0].prompt);
  assert.ok(prompt.includes(ANSWER));
  for (const secret of ["Nadia Rahman", SOLUTION, HINT]) assert.ok(!prompt.includes(secret), secret);
  await runLater();
  const log = await db.aiRequestLog.findFirstOrThrow();
  assert.deepEqual([log.feature, log.status, log.authUserId], ["coach", "ok", "good"]);
  assert.equal(await db.aiRequestText.count(), 0);
  assert.ok(!JSON.stringify([await db.coachUse.findMany(), log]).includes(ANSWER));
});

test("a reply with the solution is replaced, and it still counts", async () => {
  const p = await person("leak");
  aiOn(says("Kind of. The share that left is 25% of the people."));
  const { text, info } = await send(ANSWER);
  assert.ok(!text.includes("25") && text.includes(HINT));
  assert.deepEqual([info.prepared, info.usage.left, (await use(p.id)).messagesToday], [true, DAILY_LIMIT - 1, 1]);
});

test("when the AI fails, the learner gets the prepared step and the message is given back", async (t) => {
  t.mock.method(console, "error", () => {});
  const p = await person("busy");
  aiOn(new MockLanguageModelV4({ doStream: async () => { throw new Error("down"); } }));
  const { status, text, info } = await send(ANSWER);
  assert.equal(status, 200);
  assert.ok(text.startsWith("The AI is busy") && text.endsWith(HINT));
  const { messagesToday, tries } = await use(p.id);
  assert.deepEqual([info.prepared, info.usage.left, messagesToday, tries], [true, DAILY_LIMIT, 0, 1]);
});

test("an explanation needs a real try first, and the help used only goes up", async () => {
  await withExample();
  const p = await person("levels");
  const early = await send("Explain it to me right now please", { ask: "explain" });
  assert.deepEqual([early.info.level, early.text], ["hint", `${TRY_FIRST}\n\n${HINT}`]);
  await send("no idea"); // too short to be a try
  assert.deepEqual([(await use(p.id)).tries, (await send("Explain", { ask: "explain" })).info.level], [0, "hint"]);
  await send(ANSWER);
  const { text, info } = await send("Explain", { ask: "explain" });
  assert.equal(info.level, "explain");
  assert.ok(text.includes(EXAMPLE) && !text.includes(SOLUTION));
  assert.equal((await send("A hint", { ask: "hint" })).info.usage.highest, "explain");
  const { highestLevel, tries, messagesToday } = await use(p.id);
  assert.deepEqual([highestLevel, tries, messagesToday], ["explain", 1, 0], "without AI nothing counts towards the day");
});

test("after the day's AI replies the prepared steps go on, and yesterday's do not count", async () => {
  const p = await person("limit");
  aiOn(null); // a request to AI would fail
  const other = await db.coachUse.create({ data: { learnerId: p.id, lessonId: randomUUID(), day: utcDay(), messagesToday: DAILY_LIMIT } });
  const { info, text } = await send(ANSWER);
  assert.deepEqual([info.prepared, info.usage.left, (await use(p.id)).messagesToday], [true, 0, 0]);
  assert.ok(text.startsWith("I can't read your answer without AI."));
  await db.coachUse.update({ where: { learnerId_lessonId: { learnerId: p.id, lessonId: other.lessonId } }, data: { day: new Date(utcDay().getTime() - 86_400_000) } });
  setModel(says(GOOD));
  const next = await send(ANSWER);
  assert.deepEqual([next.info.prepared, next.info.usage.left], [false, DAILY_LIMIT - 1]);
});

test("an earlier message about danger never goes to the AI", async () => {
  await person("earlier");
  const model = says(GOOD);
  aiOn(model);
  await send(ANSWER, { before: [{ role: "user", text: "I want to kill myself" }, { role: "assistant", text: "Please talk to someone." }] });
  const prompt = JSON.stringify(model.doStreamCalls[0].prompt);
  assert.ok(!prompt.includes("kill myself") && prompt.includes(HIDDEN_MESSAGE.crisis));
});

test("the eleventh message in a minute is refused, but the safe reply never is", async () => {
  const p = await person("fast");
  for (let i = 0; i < 10; i++) assert.equal((await send(ANSWER)).status, 200);
  assert.equal((await send(ANSWER)).status, 429);
  assert.equal((await use(p.id)).tries, 10);
  assert.equal((await send("I want to kill myself")).text, SAFE_REPLY.crisis);
  await person("fast-2");
  assert.equal((await send(ANSWER)).status, 200, "the limit is for each learner");
});
