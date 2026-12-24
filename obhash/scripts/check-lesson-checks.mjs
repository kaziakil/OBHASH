// Tests the quick check of a lesson and how study time is counted, without AI. Run: npm run check:lesson-checks
import assert from "node:assert/strict";
import { test } from "node:test";
import { markQuiz, objectsIn, placeRight, quizForLearner, readQuiz, secondsToAdd } from "../lib/path/quiz.ts";

const good = { prompt: "Which one is right here?", options: ["one", "two", "three"], answerIndex: 1 };
const second = { ...good, prompt: "And which one is right now?", answerIndex: 0 };

test("a broken question is left out, the others stay", () => {
  const broken = [
    { ...good, prompt: "?" }, { ...good, options: ["one", "two"] }, { ...good, options: ["one", "One", "two"] }, { ...good, options: ["one", "", "two"] },
    { ...good, answerIndex: 3 }, { ...good, answerIndex: "1" }, { ...good, answerIndex: -1 }, { ...good, options: ["https://x.test", "two", "three"] }, null, "text",
  ];
  assert.deepEqual(readQuiz([...broken, good, good]), [good], "also a repeated question");
  for (const raw of [null, undefined, {}, "[]", []]) assert.deepEqual(readQuiz(raw), []);
});
test("the browser never gets the answer", () => {
  assert.deepEqual(quizForLearner([good]), [{ prompt: good.prompt, options: good.options }]);
  assert.equal(quizForLearner([{ ...good, answerIndex: 9 }]), null, "without a good question there is no check, so nobody is stuck");
  assert.equal(quizForLearner(null), null);
});
test("one broken question in the AI's reply does not spoil the rest", () => {
  const reply = '```json\n[{"lesson":1,"prompt":"a"}, {"lesson":1,"prompt":"it "breaks""}, {"lesson":2,"prompt":"b"}\n```';
  assert.deepEqual(objectsIn(reply), [{ lesson: 1, prompt: "a" }, { lesson: 2, prompt: "b" }]);
  assert.deepEqual(objectsIn("Sorry, no."), []);
});
test("the right option stays right wherever it is put", () => {
  for (const at of [0, 1, 2]) {
    const [q] = readQuiz([placeRight({ prompt: good.prompt, right: "yes", wrong1: "no", wrong2: "never" }, at)]);
    assert.equal(q.options[q.answerIndex], "yes");
  }
  assert.deepEqual(readQuiz([placeRight({ prompt: good.prompt, right: "yes", wrong1: "no" }, 1)]), [], "an option is missing");
});
test("every question needs its own right answer", () => {
  assert.deepEqual(markQuiz([good, second], [1, 0]), [true, true]);
  assert.deepEqual(markQuiz([good, second], [1, 2]), [true, false]);
  assert.equal(markQuiz([good, second], [1]), null);
  assert.equal(markQuiz([good, second], [1, 0, 0]), null);
  assert.equal(markQuiz(null, []), null, "no check is not a passed check");
});
test("study time is never more than the time that passed", () => {
  assert.equal(secondsToAdd(30, null, 0, 10), 30, "the first step");
  assert.equal(secondsToAdd(30, 30_000, 30, 10), 30);
  assert.equal(secondsToAdd(60, 5_000, 30, 10), 5, "sent again too soon, or from a second tab");
  assert.equal(secondsToAdd(500, 3_600_000, 0, 10), 60, "one step is at most a minute");
  assert.equal(secondsToAdd(30, 30_000, 1_790, 10), 10, "a 10-minute lesson gets at most 30 minutes");
  assert.equal(secondsToAdd(30, 30_000, 1_800, 10), 0);
  assert.equal(secondsToAdd(30, -5_000, 0, 10), 0, "a clock that went back");
});
