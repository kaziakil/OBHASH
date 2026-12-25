// The learning path (lesson text, quick checks, next step) and the coach (how much help, and no leaked solutions).
import { load, stub } from "../helpers/unit.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { simulateReadableStream } from "ai";
import { MockLanguageModelV4 } from "ai/test";

const fake = globalThis.coachFake = { model: null, logs: [] };
stub("@/lib/assessment/generate", "export const answeredBy = (id) => id;");
stub("@/lib/ai/log", "export const logAiError = () => {};");
stub("@/lib/ai/rate-limit", "export const NEMOTRON = 'test'; export const pickModel = async () => coachFake.model;");
stub("@/lib/ai/request-log", "export const logAiRequest = (e) => { coachFake.logs.push(e.status); };");
stub("@/lib/prisma", "export const db = () => ({ coachUse: { updateMany: async () => {}, aggregate: async () => ({ _sum: { messagesToday: 4 } }) } });");

const { copied, pointsAtNothing } = await load("lib/path/text-rules.ts");
const { readLessonSet } = await load("lib/path/lesson-set.ts");
const quiz = await load("lib/path/quiz.ts");
const { planWeeks, stepAfterRetest } = await load("lib/path/next-step.ts");
const { mayTeach, opensPath } = await load("lib/path/allowed.ts");
const { trusted } = await load("lib/path/trusted.ts");
const level = await load("lib/coach/level.ts");
const { cleanReply, coachPrompt, preparedReply } = await load("lib/coach/prompt.ts");
const { coachReply } = await load("lib/coach/reply.ts");
const { exampleIn, fullSentences, leakedSolution, usesExample, withoutPoints, withoutResults } = await load("lib/coach/solution.ts");

/* ---------- Lesson text ---------- */

test("a lesson may not send the learner to something that is not there", () => {
  for (const text of ["Write it in the space below.", "Use the form provided.", "Fill in the blanks.", "Name: ____", "Look at the chart above.", "See the attached file.", "Use the table below.", "Your answer:"]) assert.ok(pointsAtNothing(text), text);
  for (const text of ["Write three sentences.", 'Write: "Please see the attached file."', "Use the table below.\nPen, 2, 10\nBook, 1, 50", "Follow the steps below."]) assert.ok(!pointsAtNothing(text), text);
});

test("an option copied from the lesson is found, but a short one is allowed", () => {
  const lesson = "First, ask the customer what they need before you answer them. Then wait.";
  assert.ok(copied("Ask the customer what they need, before you answer them!", lesson));
  assert.ok(!copied("Ask the customer", lesson));
  assert.ok(!copied("Ask the customer what they want before you answer them", lesson));
});

const lesson = (title, more = {}) => ({ title, why: "You need this in most office jobs.", minutes: "10 min", body: "Sorting puts rows in order so you can read them. ".repeat(10), example: "Sort 3, 1 and 2 from small to large and you get 1, 2 and 3.", mistake: "People sort one column and forget the rest of the table.", ...more });
const lessonSet = ({ lessons = [lesson("Sort a list"), lesson("Filter a list")], ...practice } = {}) => JSON.stringify({ lessons, practice: {
  title: "Sort the orders", why: "It is a small task from real work.", minutes: 25,
  task: "You have the orders 40, 10 and 30. Put them in order from small to large and explain how you did it.",
  checklist: ["Orders are sorted", "Says how it was done", "Names the smallest order"],
  steps: { question: "Which order is the smallest one?", hint: "Look for the smallest number first.", explain: "The order from small to large is 10, 30 and 40." }, ...practice,
} });
const problem = (reply, name = "Excel") => readLessonSet(reply, name).problem;

test("a good set gives two lessons and one practice task", () => {
  const { lessons } = readLessonSet(`Here it is:\n${lessonSet()}\nDone`, "Excel");
  assert.deepEqual(lessons.map((l) => [l.kind, l.minutes]), [["learn", 10], ["learn", 10], ["practice", 25]]);
  assert.match(lessons[0].body, /\n\nExample: Sort 3[^]*\n\nCommon mistake: People/);
  assert.deepEqual(lessons[2].coachSteps.map((s) => s.level), ["question", "hint", "explain"]);
});

test("a time that is missing or too long is put right", () => {
  const { lessons } = readLessonSet(lessonSet({ lessons: [lesson("Sort a list", { minutes: undefined }), lesson("Filter a list", { minutes: 500 })], minutes: 1 }), "Excel");
  assert.deepEqual(lessons.map((l) => l.minutes), [10, 30, 10]);
});

test("a set that is broken, short or repeats itself is refused", () => {
  for (const reply of ["", "no JSON here", "{broken}", "} {", lessonSet({ lessons: [lesson("Sort a list")] }), lessonSet({ lessons: [lesson("Sort a list"), lesson("sort a LIST!")] }),
    lessonSet({ lessons: [lesson("Sort a list", { body: "Too short" }), lesson("Filter a list")] }), lessonSet({ checklist: ["Only one point"] }), lessonSet({ steps: {} })]) assert.ok(problem(reply), reply.slice(0, 80));
});

test("a set with a web address or a missing picture is refused, but a skill may be named like a site", () => {
  const withBody = (text) => lessonSet({ lessons: [lesson("Sort a list", { body: `${lesson("").body}${text}` }), lesson("Filter a list")] });
  assert.equal(problem(withBody("Read more on example.com today.")), "web address");
  assert.equal(problem(withBody("Open Salesforce.com and sort."), "Salesforce.com"), undefined);
  assert.match(problem(withBody("Look at the picture below.")), /not there/);
});

/* ---------- Quick checks ---------- */

const q = (prompt = "What does sorting do?", more = {}) => ({ prompt, options: ["Puts rows in order", "Deletes rows", "Hides rows"], answerIndex: 0, ...more });

test("broken and repeated quick check questions are left out, the others stay", () => {
  const bad = [q("Short?", {}), q("Two options only?", { options: ["a", "b"] }), q("Same options here?", { options: ["a", "A", "b"] }), q("Key outside the list?", { answerIndex: 3 }), q("Key is a text?", { answerIndex: "0" }), q("See www.example.com?"), q("what does SORTING do?"), null, 5];
  assert.deepEqual(quiz.readQuiz([q(), ...bad]), [q()]);
  for (const raw of [null, {}, "x", []]) assert.deepEqual(quiz.readQuiz(raw), []);
});

test("the learner never gets the key of a quick check", () => {
  assert.deepEqual(quiz.quizForLearner([q()]), [{ prompt: q().prompt, options: q().options }]);
  assert.equal(quiz.quizForLearner(null), null);
});

test("a quick check is marked only with one answer for each question", () => {
  const two = [q(), q("What does a filter do?", { answerIndex: 2 })];
  assert.deepEqual(quiz.markQuiz(two, [0, 1]), [true, false]);
  for (const answers of [[], [0], [0, 2, 0]]) assert.equal(quiz.markQuiz(two, answers), null);
  assert.equal(quiz.markQuiz(null, []), null);
});

test("questions are read from a reply that is partly broken", () => {
  assert.deepEqual(quiz.objectsIn('[{"a":1},{"b":oops},{"c":3}'), [{ a: 1 }, { c: 3 }]);
  assert.deepEqual([...quiz.choicesIn('[{"q":1,"asks":"a "bad" result","option":2},{"q":"2","option":"0"},{"q":3}]')], [[1, 2], [2, 0]]);
});

test("the right option goes to the chosen place and the lesson's number goes away", () => {
  for (const at of [0, 1, 2]) {
    const got = quiz.placeRight({ prompt: "What helps, according to the lesson 2?", right: "R", wrong1: "X", wrong2: "Y" }, at);
    assert.equal(got.options[at], "R");
    assert.deepEqual([got.answerIndex, got.options.length, got.prompt], [at, 3, "What helps?"]);
  }
});

test("a question that names its lesson, needs a picture or copies the lesson is not asked", () => {
  const text = "Sorting always puts all of the rows in a clear order.";
  assert.ok(quiz.worthAsking(q(), text));
  for (const bad of [q("What does lesson 2 say?"), q("What does this lesson teach?"), q("What is in the table below?"), q(undefined, { options: [text, "b", "c"] })]) assert.ok(!quiz.worthAsking(bad, text), bad.prompt);
});

test("the AI that checks questions sees no key and can say none is right", () => {
  const list = quiz.questionList([q()]);
  assert.match(list, /3\. None of these answers the question/);
  assert.doesNotMatch(list, /answerIndex/);
});

test("study time is never more than has passed, one step, or three times the plan", () => {
  for (const [args, want] of [[[30, 30_000, 0, 10], 30], [[60, 10_000, 0, 10], 10], [[999, null, 0, 10], 60], [[60, 90_000, 1790, 10], 10], [[60, 90_000, 5000, 10], 0], [[-5, 60_000, 0, 10], 0], [[60, -1000, 0, 10], 0]]) assert.equal(quiz.secondsToAdd(...args), want, args.join());
});

/* ---------- Path rules ---------- */

test("lessons are not written for skills where a mistake can hurt someone", () => {
  for (const s of [{ name: "Give first aid", kind: "work", industry: null }, { name: "x", kind: "work", industry: "Healthcare" }, { name: "Chemistry", kind: "knowledge", industry: null }]) assert.ok(!mayTeach(s), s.name);
  const good = [{ name: "SQL", kind: "tested", industry: null }, { name: "Sales", kind: "knowledge", industry: null }, { name: "x", kind: "work", industry: "Office" }];
  assert.ok(good.every(mayTeach));
  assert.ok(opensPath(good) && !opensPath(good.slice(1)));
});

test("only https pages on trusted sites may be linked", () => {
  assert.ok(trusted("https://docs.python.org/3/tutorial/"));
  for (const url of ["http://docs.python.org/3/", "https://docs.python.org/", "https://docs.python.org.evil.com/a", "https://evil.com/docs.python.org", "https://a@docs.python.org/3", "https://docs.python.org:8080/3", "javascript:alert(1)", ""]) assert.ok(!trusted(url), url);
});

test("after the re-test, open lessons come first, then lessons being written, then the report", () => {
  const path = (done, ...states) => ({ modules: done.map((d) => ({ doneAt: d ? "2026-01-01" : null })), skills: states.map((state) => ({ state })) });
  assert.match(stepAfterRetest(path([true, false], "ready")).hint, /^1 lesson left/);
  assert.match(stepAfterRetest(path([false, false], "writing")).hint, /^2 lessons left/);
  for (const state of ["writing", "tomorrow"]) assert.equal(stepAfterRetest(path([true], state)).href, "/path");
  for (const none of [path([true], "ready"), path([], "failed"), null, undefined]) assert.equal(stepAfterRetest(none).href, "/uplift");
});

test("the plan's weeks leave out gaps that the re-test closed", () => {
  const modules = [{ gapSkillId: "sql", week: "1" }, { gapSkillId: "excel", week: "2-4" }];
  assert.equal(planWeeks(modules, undefined), 4);
  assert.equal(planWeeks(modules, { excel: 70 }), 1);
  assert.equal(planWeeks(modules, { excel: 69 }), 4);
  assert.equal(planWeeks([], undefined), 1);
});

/* ---------- Coach: how much help ---------- */

test("the coach explains only after a try", () => {
  assert.equal(level.levelFor("explain", 0), "hint");
  assert.equal(level.levelFor("explain", 1), "explain");
  assert.equal(level.levelFor("answer", 5), "question");
  assert.equal(level.levelFor("hint", 5), "hint");
});

test("a try has at least five real words", () => {
  for (const text of ["I would sort it first", "আমি প্রথমে তালিকা সাজাই তারপর"]) assert.ok(level.isTry(text), text);
  for (const text of ["", "I do not know", "a b c d - ..."]) assert.ok(!level.isTry(text), text);
});

test("the help used only goes up", () => {
  assert.equal(level.highest(undefined, "question"), "question");
  assert.equal(level.highest("hint", "explain"), "explain");
  assert.equal(level.highest("explain", "question"), "explain");
  assert.equal(level.highest("unknown", "hint"), "hint");
});

test("a coach day starts at midnight UTC", () => {
  assert.equal(level.utcDay(new Date("2026-01-01T23:59:59+06:00")).toISOString(), "2026-01-01T00:00:00.000Z");
  assert.equal(level.utcDay(new Date("2026-01-01T03:00:00+06:00")).toISOString(), "2025-12-31T00:00:00.000Z");
});

/* ---------- Coach: no leaked solutions ---------- */

const task = {
  id: "t", title: "Total weight", practice: "The boxes weigh 900 g and 1270 g. Write a formula for the total of B2 and B3.", checklist: ["Mentions the missing values"], links: [],
  steps: { question: "Which cells do you need?", hint: "Think of a function that adds a range." },
  solution: "Write `=SUM(B2:B3)` in B4. The total is 2,170 g.", example: { lesson: "Adding cells", text: "For 12 and 30, the total is 42." },
};
const seen = [task.title, task.practice, task.steps.question, task.steps.hint, task.example.text];
const leak = (reply, ...said) => leakedSolution(reply, task.solution, [...seen, ...said]);

test("a result or formula from the solution is found, however it is written", () => {
  for (const reply of ["The total is 2170.", "It is 2,170 g.", "মোট ২১৭০ গ্রাম।", "Write =SUM(B2:B3) there.", "Try `= sum( $B$2:$B$3 )`.", "Use `SUM` here."]) assert.notEqual(leak(reply), null, reply);
  assert.notEqual(leakedSolution("The share is 0.55.", "It is 55%.", []), null);
});

test("the task's data and the learner's own results are not a leak", () => {
  for (const [reply, ...said] of [["You have 900 and 1,270. What next?"], ["Look at `B2` again."], ["Yes, 2170 is right.", "I got 2,170"], ["`=SUM(B2:B3)` works. Why?", "=sum(B2:B3)"], ["Good start. What is missing?"]]) assert.equal(leak(reply, ...said), null, reply);
});

test("no prompt or prepared reply holds the solution, and no prepared reply the checklist", () => {
  for (const l of [task, { ...task, example: null }]) for (const step of ["question", "hint", "explain"]) {
    const prompt = coachPrompt(l, step);
    assert.ok(!prompt.includes("=SUM(") && !prompt.includes("2,170"), step);
    assert.equal(prompt.includes(task.checklist[0]), step === "question");
    if (step === "question") assert.ok(!prompt.includes(task.steps.hint), "or the coach gives the hint away");
    for (const why of ["off", "busy", "refused"]) {
      const reply = preparedReply(l, step, why);
      assert.equal(leak(reply), null);
      assert.ok(!reply.includes(task.checklist[0]));
    }
  }
});

test("a worked example is cut out of its lesson", () => {
  assert.equal(exampleIn("Example: early\n\nIdea\n\nExample: a\n\nb\n\nCommon mistake: c"), "a\n\nb");
  for (const body of ["", "Idea\n\nCommon mistake: none", "Example:\n\nCommon mistake: x"]) assert.equal(exampleIn(body), null, body);
});

test("sentences with results the coach worked out are taken out", () => {
  const known = ["40 people started"];
  assert.equal(withoutResults("Not quite. The share is 90%. What does the team ask about?", known), "Not quite. What does the team ask about?");
  assert.equal(withoutResults("Check 3 things. Which is first?", known), "Check 3 things. Which is first?");
  assert.equal(withoutResults("Not quite. The share is 90%.", known), null, "nothing useful is left");
});

test("a checklist point the learner has not named is not given away", () => {
  const say = "Not quite. Look for missing values in the list. Which rows look odd to you?";
  assert.equal(withoutPoints(say, task.checklist, ["Which rows would you trust?"]), "Not quite. Which rows look odd to you?");
  assert.equal(withoutPoints(say, task.checklist, ["I mention the missing values"]), say);
  assert.equal(withoutPoints("Are there missing values?", task.checklist, []), null);
});

test("a cut reply ends at its last full sentence", () => {
  assert.equal(fullSentences("Look at the unit. It is kg! End with"), "Look at the unit. It is kg!");
  assert.equal(fullSentences("Divide by 2.5 first.\n2. Then add"), "Divide by 2.5 first.");
  assert.equal(fullSentences("no end"), "");
});

test("an explanation has to use the example's numbers", () => {
  assert.ok(usesExample("Add 12 and 30.", task.example.text));
  assert.ok(!usesExample("Just add them.", task.example.text));
  assert.ok(usesExample("Any words.", "No numbers here."));
});

test("links, model names and a stray off-topic line are cleaned from a reply", () => {
  assert.equal(cleanReply("See https://x.com/a now"), "See [link removed] now");
  assert.equal(cleanReply("I am a language model by OpenAI. Go on."), "I'm the OBHASH practice coach. Go on.");
  const off = "I can only help with this practice task.";
  assert.equal(cleanReply(`Look at the units.\n\n${off}`), "Look at the units.");
  assert.equal(cleanReply(off), off);
});

const usage = { inputTokens: { total: 1 }, outputTokens: { total: 1 } };
const says = (reply) => new MockLanguageModelV4({ doStream: async () => ({ stream: simulateReadableStream({ chunkDelayInMs: null, initialDelayInMs: null, chunks: [
  { type: "stream-start", warnings: [] }, { type: "text-start", id: "1" }, { type: "text-delta", id: "1", delta: reply }, { type: "text-end", id: "1" },
  { type: "finish", finishReason: { unified: "stop", raw: "stop" }, usage },
] }) }) });
async function run(model, more = {}) {
  Object.assign(fake, { model, logs: [] });
  const turn = { level: "question", useAi: true, early: false, usage: { highest: "question", tries: 1, left: 15 }, counted: { learnerId: "a", lessonId: "t", day: new Date() }, ...more };
  const body = await coachReply(task, turn, [{ role: "user", content: "I would add the two boxes" }], "nadia", new AbortController().signal).text();
  const parts = body.split("\n").filter((l) => l.startsWith("data: {")).map((l) => JSON.parse(l.slice(6)));
  return { body, text: parts.map((p) => p.delta ?? "").join(""), info: Object.assign({}, ...parts.map((p) => p.messageMetadata)) };
}

test("a good coach reply is sent as it is", async () => {
  const reply = "Good start. Which cells hold the two weights?";
  const got = await run(says(reply));
  assert.deepEqual([got.text, got.info.prepared, fake.logs], [reply, false, ["ok"]]);
});

test("a coach reply with the solution never leaves the server", async () => {
  for (const reply of ["Good start. Write `=SUM(B2:B3)` in the next cell. Which cell is that?", "The total is 2,170 g."]) {
    const got = await run(says(reply));
    assert.doesNotMatch(got.body, /SUM\(|2,170/);
    assert.ok(got.info.prepared && got.text.includes(task.steps.hint));
    assert.deepEqual(fake.logs, ["unusable"]);
  }
});

test("a busy AI gives a prepared step and the message back, and an early ask is told to try first", async () => {
  const got = await run(null);
  assert.match(got.text, /^The AI is busy/);
  assert.deepEqual([got.info.prepared, got.info.usage.left], [true, 16]);
  assert.ok((await run(null, { level: "hint", early: true })).text.startsWith(level.TRY_FIRST));
});
