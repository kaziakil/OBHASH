// Checks lib/assessment/question-rules.ts (what a test question must look like) and lib/assessment/blind-check.ts
// (the AI check of the answers and what follows from it), and lib/assessment/read-reply.ts, without AI or a database. Run: npm run check:question-rules
import assert from "node:assert/strict";
import { test } from "node:test";
import { checkPrompt, checkSpeed, countedQuestions, HOLD_MS, MORE_REPORTS, nextUp, openPositions, placeBefore, readyToServe, removedPosition, reportStartsCheck, verdicts } from "../lib/assessment/blind-check.ts";
import { readJson } from "../lib/assessment/read-reply.ts";
import { answerIsLongest, choiceProblems, giveaways, nearIdentical, nearRepeat, plain, unevenOptions, withoutLabels } from "../lib/assessment/question-rules.ts";

const four = ["Check the data", "Send the report", "Call the client", "Close the file"];
const problems = (options, answerIndex = 0) => choiceProblems({ options, answerIndex });

test("a good question has no problems", () => assert.deepEqual(problems(four), []));

test("options that point at other options", () => {
  for (const o of ["All of the above", "None of these.", "Both of the above", "Both A and C", "Neither B nor D", "any of the options"]) {
    assert.deepEqual(problems([...four.slice(0, 3), o]), ["no 'all of the above'"], o);
  }
  for (const o of ["Make both equally large to please both of them", "Check all of the files", "Ask both a manager and a client", "Both a and an are articles"]) {
    assert.deepEqual(problems([...four.slice(0, 3), o]), [], o);
  }
});

test("four different options", () => {
  assert.equal(problems(four.slice(0, 3)).length, 1);
  assert.equal(problems(["Check the data", "check the data.", "Call", "Close"]).length, 0 + 1);
  assert.deepEqual(problems(["a == b", "a = b", "a === b", "a != b"]), [], "code may differ in signs only");
  assert.deepEqual(problems(["5%", "10%", "15%", "20%"]), []);
});

test("options that say the same thing", () => {
  assert.equal(nearIdentical(["Check the data", "Check your data.", "Call", "Close"]), true);
  assert.equal(nearIdentical(["Raise the price by 5", "Raise the price by 10", "Call", "Close"]), false);
  assert.equal(nearIdentical(["Save, then send", "Send, then save", "Call", "Close"]), false);
  assert.equal(nearIdentical(["SELECT a", "SELECT a;", "f(a)", "f[a]"]), false);
});

test("options with their own labels", () => {
  assert.deepEqual(withoutLabels(["A. One", "B. Two", "C. Three", "D. Four"]), ["One", "Two", "Three", "Four"]);
  assert.deepEqual(withoutLabels(["(a) One", "(b) Two", "(c) Three", "(d) Four"]), ["One", "Two", "Three", "Four"]);
  assert.deepEqual(problems(["B) Two", "A) One", "Call", "Close"]), ["options must not carry their own labels"]);
  assert.deepEqual(problems(["A. Smith", "Two", "Call", "Close"]), []);
});

test("questions that nearly repeat", () => {
  const q = "A shop owner asks you for the total sales of each city last month. Which query gives the right numbers?";
  assert.equal(nearRepeat(q, q.replace("shop owner", "manager")), true);
  assert.equal(nearRepeat(q, "A shop owner asks why two reports show different totals. What do you check first?"), false);
  assert.equal(nearRepeat("What is SQL?", "What is SQL?!"), false, "too short to say; plain() finds exact repeats");
});

test("the place of the answer", () => {
  for (const at of [-1, 4, 1.5, NaN]) assert.deepEqual(problems(four, at), ["answerIndex must be 0 to 3"]);
});

test("the longest option", () => {
  assert.equal(answerIsLongest({ options: ["long answer", "a", "b", "c"], answerIndex: 0 }), true);
  assert.equal(answerIsLongest({ options: ["same", "size", "a", "b"], answerIndex: 0 }), false);
  assert.equal(answerIsLongest({ options: ["a", "longer one", "b", "c"], answerIndex: 0 }), false);
  const long = { options: ["the long one", "a", "b", "c"], answerIndex: 0 };
  const other = (answerIndex) => ({ options: ["a", "b", "c", "the long one"], answerIndex });
  assert.deepEqual(giveaways([long, long, other(1), other(1), other(2)]), []);
  assert.deepEqual(giveaways([long, long, long, other(1), other(2)]), ["option 1 is the answer too often", "the answer is the longest option in 3 of 5 questions"]);
});

test("options whose length says something", () => {
  assert.equal(unevenOptions(["Isolates plant impact", "To drain battery packs twice as fast on windy days", "To ensure every sensor displays the same number", "To avoid recording the wind direction"]), true);
  assert.equal(unevenOptions(["Tell the customer the fee before you switch the plan", "Switch the plan, then name the fee in the email", "Ask billing to drop the fee, then call back", "Send the customer the page with all plan fees"]), false);
  assert.equal(unevenOptions(["Yes", "No, never", "Only on Monday", "Only at night"]), false, "short ones");
  assert.equal(unevenOptions(["a = 1", "SELECT city, SUM(sales) FROM orders GROUP BY city", "f(x)", "b"]), false, "code");
});

test("plain text for comparing", () => {
  assert.equal(plain("  What's  SQL? "), "what s sql");
  assert.equal(plain("তথ্য?"), plain("তথ্য"));
});

const mcq = (answerIndex) => ({ type: "mcq", prompt: "Which one?", options: four, answerIndex, rubric: null });
const task = { type: "practical", prompt: "Write a plan.", options: [], answerIndex: null, rubric: "Three steps." };

test("the checking AI does not get the key", () => {
  assert.equal(checkPrompt([mcq(0)]), checkPrompt([mcq(3)]));
  assert.match(checkPrompt([mcq(0), task]), /Question 2 \(TASK\): Write a plan\.\nMarking notes: Three steps\./);
});

test("verdicts", () => {
  assert.deepEqual(verdicts([mcq(0), task], '{"answers":[{"n":1,"answer":"A","ambiguous":false,"unsafe":true},{"n":2,"why","answer":"","ambiguous":true,"unsafe":true}]}'), ["unsafe", "unsafe"]);
  const reply = (...answers) => JSON.stringify({ answers });
  const all = [mcq(0), mcq(1), mcq(2)];
  assert.deepEqual(verdicts(all, reply({ n: 1, answer: "A" }, { n: 2, answer: "C" }, { n: 3, answer: "C", ambiguous: true })), ["agreed", "disputed", "ambiguous"]);
  assert.deepEqual(verdicts(all, reply({ n: 3, answer: "c)" }, { n: 1, answer: "A) Check the data" })), ["agreed", "missing", "agreed"], "by number, not by place");
  assert.deepEqual(verdicts(all, "```json\n" + reply({ n: 1, answer: "A" }) + "\n```"), ["agreed", "missing", "missing"]);
  assert.deepEqual(verdicts(all, '{"answers":[{"n":1,"why":"a "quote"","answer":"A"},{"n":2,"why":"x","answer":"B"}'), ["agreed", "agreed", "missing"], "broken JSON");
  assert.deepEqual(verdicts(all, '{"answers":[{"n":1,"why","answer":"B","ambiguous":false},{"n":2,"why","some text","answer":"B","ambiguous":true}]}'), ["disputed", "ambiguous", "missing"], "a reply Nemotron really gives");
  assert.deepEqual(verdicts(all, "I can't help."), ["missing", "missing", "missing"]);
  assert.deepEqual(verdicts([mcq(0)], reply({ n: 1, answer: "Any" })), ["missing"], "a word is not a letter");
  assert.deepEqual(verdicts([mcq(0)], reply({ n: 1, answer: "" })), ["missing"]);
  assert.deepEqual(verdicts([task, task, task], reply({ n: 1, answer: "", ambiguous: false }, { n: 2, ambiguous: true }, { n: 3 })), ["agreed", "ambiguous", "missing"]);
});

test("which check a question needs", () => {
  assert.equal(checkSpeed("waiting", null), "quick");
  assert.equal(checkSpeed("once", "nvidia/nemotron"), "slow");
  assert.equal(checkSpeed("reported", "nvidia/nemotron"), "slow", "the other model");
  assert.equal(checkSpeed("reported", "recursive/flint-v1.1"), "quick", "the other model");
  assert.equal(checkSpeed("reported", null), "quick");
  for (const s of ["agreed", "disputed", "ambiguous", null]) assert.equal(checkSpeed(s, null), null);
});

test("which reports start a check", () => {
  assert.equal(reportStartsCheck(0, 1), true);
  assert.equal(reportStartsCheck(1, 1), false);
  assert.equal(reportStartsCheck(1, MORE_REPORTS), true);
  assert.equal(reportStartsCheck(0, 0), false);
});

test("which questions are handed out", () => {
  const now = 1_000_000;
  const q = (id, checkState, age = 0) => ({ id, checkState, createdAt: new Date(now - age) });
  const ids = (...pool) => readyToServe(pool, now).map((x) => x.id);
  assert.deepEqual(ids(q("new", "waiting"), q("ok", "agreed"), q("half", "once"), q("loaded", null), q("told", "reported")), ["ok", "half", "loaded"]);
  assert.deepEqual(ids(q("new", "waiting", HOLD_MS), q("told", "reported")), ["told"]);
  assert.deepEqual(ids(q("new", "waiting", HOLD_MS - 1)), [], "kept back for the check");
  assert.deepEqual(ids(q("old", "waiting", HOLD_MS), q("new", "waiting")), ["old"], "but not forever");
});

test("open positions", () => {
  assert.deepEqual(openPositions([], 2, 2), [0, 1]);
  assert.deepEqual(openPositions([0, 2, 3, 4, 5], 10, 5), [1, 6, 7, 8, 9]);
  assert.deepEqual(openPositions([-1, -2, 0, 1], 2, 5), []);
});

test("the place of a removed question", () => {
  const first = removedPosition(4, []), second = removedPosition(4, [first]);
  assert.notEqual(first, second);
  for (const p of [first, second, removedPosition(4, [first, second])]) { assert.ok(p < 0); assert.equal(placeBefore(p), 4); }
  assert.equal(placeBefore(removedPosition(0, [])), 0);
  assert.notEqual(placeBefore(3), 3, "a question in use was not removed");
});

test("what comes next in a test", () => {
  const mcqs = { type: "mcq" }, plan = { type: "practical" };
  assert.deepEqual(nextUp([mcqs, plan], false, true), [mcqs]);
  assert.deepEqual(nextUp([mcqs, plan], true, true), [plan]);
  assert.deepEqual(nextUp([mcqs], true, true), [mcqs]);
  assert.deepEqual(nextUp([plan], false, false), [], "others are still being written");
  assert.deepEqual(nextUp([plan, plan], false, true), [plan, plan], "two practical tasks can't block the test");
});

test("which questions count for the score", () => {
  const q = (id, retired = false, points = 1, checkState = retired ? "disputed" : null) => ({ id, retired, points, checkState });
  const ids = (...args) => countedQuestions(...args).map((x) => x.id);
  assert.deepEqual(ids([q("a"), q("b"), q("c", false, 4)], ["a"], 3), ["a", "c", "b"], "unreached ones count");
  assert.deepEqual(ids([q("a"), q("b", true), q("new")], ["a", "b"], 2), ["a"], "the replacement is not an extra zero");
  assert.deepEqual(ids([q("a"), q("b", true), q("new"), q("c")], ["a", "b"], 3).length, 2);
  assert.deepEqual(ids([q("a", true)], ["a"], 1), ["a"], "never an empty test");
  assert.deepEqual(ids([q("a"), q("b", true)], ["a"], 2), ["a"], "a removed one that was not shown is no zero");
  assert.deepEqual(ids([q("old", true, 1, null), q("new")], ["old"], 1), ["old"], "a swapped one counts for whoever had it");
});

test("questions are read from the AI writer's broken JSON", () => {
  const opts = '"a","b","c","d"', head = (p) => `"skill":"S","prompt":"${p}"`, tail = '"answerIndex":2,"rubric":""';
  const want = ["One", "Two"].map((prompt) => ({ skill: "S", prompt, options: ["a", "b", "c", "d"], answerIndex: 2, rubric: "" }));
  const both = (q) => `{"questions":[${q("One")},${q("Two")}]}`;
  const replies = {
    "good JSON": both((p) => `{${head(p)},"options":[${opts}],${tail}}`),
    "in a code fence": "```json\n" + both((p) => `{${head(p)},"options":[${opts}],${tail}}`) + "\n```",
    "answer in brackets of its own": both((p) => `{${head(p)},"options":[${opts}]},{${tail}}`),
    "answer behind the closed question": both((p) => `{${head(p)},"options":[${opts}]}, ${tail}}`),
    "round brackets": both((p) => `{${head(p)},"options":[(${opts})],${tail}}`),
    "list opened twice": both((p) => `{${head(p)},"options":[[${opts}],${tail}}`),
    "list never opened": both((p) => `{${head(p)},"options": ${opts}],${tail}}`),
    "a quote too many": both((p) => `{${head(p)},"options":[${opts}]",${tail}}`),
    "questions named twice": `{"questions":[{${head("One")},"options":[${opts}],${tail}}],"questions":[{${head("Two")},"options":[${opts}],${tail}}]}`,
  };
  for (const [name, reply] of Object.entries(replies)) assert.deepEqual(readJson(reply)?.questions, want, name);
  assert.deepEqual(readJson(`{"questions":[{${head("One")},"options":[],"answerIndex":-1,"rubric":["x","y"]}]}`).questions[0].rubric, "x; y");
  assert.equal(readJson("Sorry, I can't."), null);
  assert.equal(readJson('{"questions":[{"skill":"S","prompt":"broken"'), null);
});
