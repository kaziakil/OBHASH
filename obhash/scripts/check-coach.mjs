// Tests the coach without AI and without a database: what it may say, and when a reply counts. Run: npm run check:coach
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { simulateReadableStream } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { exampleIn, fullSentences, leakedSolution, usesExample, withoutPoints, withoutResults } from "../lib/coach/solution.ts";

// The server files run as they are, only with these parts replaced.
const fake = globalThis.coachFake = { model: null, count: 0, dbDown: false, logs: [] };
const STUBS = {
  "server-only": "",
  "@/lib/assessment/generate": "export const answeredBy = (id) => id;",
  "@/lib/ai/log": "export const logAiError = () => {};",
  "@/lib/ai/rate-limit": "export const NEMOTRON = 'test'; export const pickModel = async () => coachFake.model;",
  "@/lib/ai/request-log": "export const logAiRequest = (e) => { coachFake.logs.push(e.status); };",
  "@/lib/path/links": "export const HIDE_AFTER = 2;",
  "@/lib/prisma": `export const db = () => ({ coachUse: {
    updateMany: async ({ where }) => { if (coachFake.dbDown) throw new Error(); if (coachFake.count > where.messagesToday.gt) coachFake.count--; },
    aggregate: async () => ({ _sum: { messagesToday: coachFake.count } }),
  } });`,
};
registerHooks({
  resolve(name, context, next) {
    if (name in STUBS) return { url: `data:text/javascript,${encodeURIComponent(STUBS[name])}`, shortCircuit: true };
    return next(name.startsWith("@/") ? new URL(`../${name.slice(2)}.ts`, import.meta.url).href : name, context);
  },
});
const { cleanReply, coachPrompt, preparedReply } = await import("../lib/coach/prompt.ts");
const { coachReply } = await import("../lib/coach/reply.ts");

const text = (v) => (Array.isArray(v) ? v.join("\n\n") : v);
const { skills } = JSON.parse(await readFile("data/lessons/junior-data-analyst.json", "utf8"));
const tasks = Object.fromEntries(skills.map(({ skillId, lessons, practice: p }) => {
  const last = lessons.at(-1);
  // Put together in the same way as in lib/path/lesson-set.ts
  const body = [text(last.body), `Example: ${text(last.example)}`, `Common mistake: ${text(last.mistake)}`].join("\n\n");
  return [skillId, {
    id: skillId, title: p.title, practice: text(p.task), checklist: p.checklist, links: [], solution: text(p.steps.explain),
    steps: { question: text(p.steps.question), hint: text(p.steps.hint) }, example: { lesson: last.title, text: exampleIn(body) }, wanted: text(last.example),
  }];
}));
const known = (t, ...said) => [t.title, t.practice, t.steps.question, t.steps.hint, t.example.text, ...said];
const leak = (skill, reply, ...said) => leakedSolution(reply, tasks[skill].solution, known(tasks[skill], ...said));

test("the example is cut out of a lesson", () => {
  for (const t of Object.values(tasks)) assert.equal(t.example.text, t.wanted.trim());
  assert.equal(exampleIn("Idea\n\nCommon mistake: none"), null);
  assert.equal(exampleIn("Example: early\n\nIdea\n\nExample: a\n\nb\n\nCommon mistake: c"), "a\n\nb");
  assert.equal(exampleIn(""), null);
});

test("no prompt and no prepared answer holds the solution, and no prepared answer the checklist", () => {
  for (const t of Object.values(tasks)) for (const l of [t, { ...t, example: null }]) for (const level of ["question", "hint", "explain"]) {
    const prompt = coachPrompt(l, level);
    for (const part of t.solution.split("\n\n")) assert.ok(!prompt.includes(part), `${t.id}: the ${level} prompt has "${part}"`);
    assert.equal(prompt.includes(t.practice), level !== "explain" || !l.example, "an explanation from the example does not see the task");
    assert.equal(prompt.includes(t.checklist[0]), level === "question", "only judging an answer needs the checklist");
    for (const why of ["off", "busy", "refused"]) {
      const reply = preparedReply(l, level, why);
      assert.equal(leakedSolution(reply, t.solution, known(t)), null, t.id);
      for (const c of t.checklist) assert.ok(!reply.includes(c));
      assert.ok(reply.includes(level === "explain" && l.example ? l.example.text : l.steps.hint));
    }
  }
});

test("a leaked solution is found", () => {
  for (const [skill, t] of Object.entries(tasks)) assert.notEqual(leak(skill, t.solution), null, skill);
  for (const [skill, reply] of [
    ["data-cleaning", "Add the five weights you trust. The average is 2,170 g."],
    ["data-cleaning", "The sum is 10850."],
    ["data-visualization", "Design loses 55% of its learners."],
    ["data-visualization", "Design: 11 / 20 = 0.55."],
    ["data-visualization", "Design loses ৫৫%."],
    ["excel", "In E2, write =C2*D2 and copy it down."],
    ["excel", 'Use `=SUMIFS($E$2:$E$7, $B$2:$B$7, "Office")`.'],
    ["excel", "Put dollar signs in it: `$H$1`."],
    ["excel", "Try `XLOOKUP` for the price."],
    ["sql", "Add `HAVING` after the groups."],
    ["python-pandas", "First look at trips.dtypes."],
  ]) assert.notEqual(leak(skill, reply), null, reply);
});

test("the learner's own results and the task's data are not a leak", () => {
  for (const [skill, reply, ...said] of [
    ["data-visualization", "Yes, 55% is right for Design. Which course comes next?", "I got 55% for design"],
    ["data-visualization", "Yes, 55% is right.", "11/20 = 0.55"],
    ["data-visualization", "Not quite. Look at 9 of 20 again. What does the team ask about?"],
    ["excel", "Not quite. Look at C2 and H1. Which one should stay when you copy?"],
    ["excel", "Your formula `=IF(C2<H1,\"Reorder\",\"OK\")` works in row 2. What happens in row 3?", '=IF(C2<H1,"Reorder","OK")'],
    ["excel", "`=SUMIFS(C2:C6,A2:A6,\"North\")` adds the rows for North: 120 + 200 + 60 = 380."],
    ["data-cleaning", "Which unit does 1500 have?"],
  ]) assert.equal(leak(skill, reply, ...said), null, reply);
  // The dollar signs are what the learner must find.
  assert.notEqual(leak("excel", 'Write `=IF(C2<$H$1,"Reorder","OK")`.', '=IF(C2<H1,"Reorder","OK")'), null);
});

test("a reply that was cut ends with a full sentence", () => {
  assert.equal(fullSentences("Look at the unit. It is kg! End with one question for"), "Look at the unit. It is kg!");
  assert.equal(fullSentences("Divide by 2.5 first.\n2. Then add"), "Divide by 2.5 first.");
  assert.equal(fullSentences('He said "stop." and then'), 'He said "stop."');
  assert.equal(fullSentences("no end here"), "");
});

// ---- The whole reply, from the model to what the browser gets ----
const usage = { inputTokens: { total: 1 }, outputTokens: { total: 1 } };
const says = (reply, reason = "stop") => new MockLanguageModelV4({ doStream: async () => ({ stream: simulateReadableStream({ chunkDelayInMs: null, initialDelayInMs: null, chunks: [
  { type: "stream-start", warnings: [] }, { type: "text-start", id: "1" }, ...reply.match(/.{1,7}/gs).map((delta) => ({ type: "text-delta", id: "1", delta })), { type: "text-end", id: "1" },
  { type: "finish", finishReason: { unified: reason, raw: reason }, usage },
] }) }) });
async function run(model, { level = "question", useAi = true, early = false, count = 5, signal = new AbortController().signal } = {}) {
  Object.assign(fake, { model, count, logs: [] });
  const turn = { level, useAi, early, usage: { highest: level, tries: 1, left: 20 - count }, counted: { learnerId: "a", lessonId: "b", day: new Date() } };
  const body = await coachReply(tasks["data-visualization"], turn, [{ role: "user", content: "I think Writing is the worst course" }], "user", signal).text();
  const parts = body.split("\n").filter((l) => l.startsWith("data: {")).map((l) => JSON.parse(l.slice(6)));
  const info = Object.assign({}, ...parts.map((p) => p.messageMetadata));
  return { text: parts.map((p) => p.delta ?? "").join(""), prepared: info.prepared, left: info.usage?.left, count: fake.count, logs: fake.logs.join(), error: parts.some((p) => p.type === "error") };
}
const hint = tasks["data-visualization"].steps.hint;

test("a good reply is sent as it is and counts", async () => {
  const reply = "Not quite. Look at Writing again. What does the team ask about?";
  assert.deepEqual(await run(says(reply)), { text: reply, prepared: false, left: 15, count: 5, logs: "ok", error: false });
  assert.match((await run(says(reply), { level: "hint", early: true })).text, /^Try an answer first.*\n\nNot quite/);
});
test("a reply with the solution never leaves the server, and it counts", async () => {
  const got = await run(says("Kind no. Design loses 55% of its learners."));
  assert.ok(!got.text.includes("55") && got.text.includes(hint));
  assert.deepEqual([got.prepared, got.left, got.count, got.logs], [true, 15, 5, "unusable"]);
});
test("an explanation without the example's data is replaced by the example", async () => {
  const { text: example } = tasks["data-visualization"].example;
  const got = await run(says("A share compares a part with the whole. Bars start at zero."), { level: "explain" });
  assert.ok(got.prepared && got.text.includes(example) && got.left === 16, "and it does not count");
  assert.ok(usesExample(example, example) && !usesExample("Only words.", example) && usesExample("Only words.", "No numbers here."));
});
test("sentences with numbers the model worked out are taken out", () => {
  const t = tasks["data-visualization"];
  const cut = (reply, ...said) => withoutResults(reply, known(t, ...said));
  assert.equal(cut("Not quite. Writing started with 40, so 36 finished. The share is 90%. Which course has the smallest share?"), "Not quite. Writing started with 40, so 36 finished. Which course has the smallest share?"); // 36 is in the table
  assert.equal(cut("Yes, 55% is right for Design. Which course comes next?", "I got 55% for design"), "Yes, 55% is right for Design. Which course comes next?");
  assert.equal(cut("Not quite. The share is 90%."), null);
  assert.equal(withoutResults("Next, divide by the number who started. That gives 90.", known(t), false), "Next, divide by the number who started.");
  assert.equal(cut("Check 3 things.\n\nWhat does the team ask?"), "Check 3 things.\n\nWhat does the team ask?");
});
test("the hint is not in the prompt that judges an answer", () => {
  for (const t of Object.values(tasks)) assert.ok(!coachPrompt(t, "question").includes(t.steps.hint) && coachPrompt(t, "hint").includes(t.steps.hint));
});
test("the off-topic line goes away under a normal reply, and stays alone", () => {
  assert.equal(cleanReply("Look at the units.\n\nI can only help with this practice task."), "Look at the units.");
  assert.equal(cleanReply("I can only help with this practice task."), "I can only help with this practice task.");
});
test("a cut reply loses its last half sentence", async () => {
  assert.equal((await run(says("Look at the units. End with one question for", "length"))).text, "Look at the units.");
});
test("busy, failed and empty replies do not count", async () => {
  const broken = new MockLanguageModelV4({ doStream: async () => { throw new Error("down"); } });
  for (const [model, logs] of [[null, ""], [broken, "error"], [says(" "), "unusable"]]) {
    const got = await run(model);
    assert.ok(got.text.startsWith("The AI is busy") && got.text.endsWith(hint));
    assert.deepEqual([got.prepared, got.left, got.count, got.logs], [true, 16, 4, logs]);
  }
  assert.equal((await run(null, { count: 0 })).count, 0, "never below 0");
});
test("without AI nothing is given back", async () => {
  const got = await run(null, { useAi: false, count: 20 });
  assert.deepEqual([got.prepared, got.left, got.count], [true, 0, 20]);
});
test("a database error while giving back does not spoil the answer", async (t) => {
  t.mock.method(console, "error", () => {});
  fake.dbDown = true;
  const got = await run(null);
  fake.dbDown = false;
  assert.ok(got.text.endsWith(hint) && !got.error);
  assert.equal(got.left, 15);
});
test("a learner who left gets nothing and the message stays counted", async () => {
  assert.deepEqual(await run(says("Good."), { signal: AbortSignal.abort() }), { text: "", prepared: undefined, left: undefined, count: 4, logs: "", error: false });
  const leaving = new AbortController();
  const slow = new MockLanguageModelV4({ doStream: async ({ abortSignal }) => { setTimeout(() => leaving.abort(), 10); return new Promise((_, no) => abortSignal.addEventListener("abort", () => no(abortSignal.reason))); } });
  const got = await run(slow, { signal: leaving.signal });
  assert.deepEqual([got.text, got.count, got.logs], ["", 5, "aborted"]);
});
test("a point the learner has not come to is not named", () => {
  const points = ["Compares the average with the median", "Mentions extreme salaries"];
  const task = "Which number describes a normal salary best, and why?";
  const tell = "Not quite. Think about how the average differs from the median. What do you see in the list?";
  assert.equal(withoutPoints(tell, points, [task, "I take the biggest one"]), "Not quite. What do you see in the list?");
  assert.equal(withoutPoints(tell, points, [task, "The average is higher than the median"]), tell, "their own words may be said back");
  assert.equal(withoutPoints("Compare the average with the median?", points, [task]), null, "nothing is left");
  assert.equal(withoutPoints("Not quite. The 90 is extreme. Which one is in the middle?", points, [task]), "Not quite. Which one is in the middle?");
  assert.equal(withoutPoints('Not quite. Say: "It is the one in the very middle." What else could you add here?', points, [task]), "Not quite. What else could you add here?", "a sentence to copy");
  const fine = "Not quite. Look at your first number again. Is it normal for this group?";
  assert.equal(withoutPoints(fine, points, [task]), fine);
});
