// Tests the quick check of a lesson, what a lesson may not say, and how study time is counted, without AI. Run: npm run check:lesson-checks
import assert from "node:assert/strict";
import { test } from "node:test";
import { readLessonSet } from "../lib/path/lesson-set.ts";
import { choicesIn, markQuiz, objectsIn, placeRight, questionList, quizForLearner, readQuiz, secondsToAdd, worthAsking } from "../lib/path/quiz.ts";
import { copied, pointsAtNothing } from "../lib/path/text-rules.ts";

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
test("a text that points at something that is not there", () => {
  for (const t of [
    "Write your reply in the space provided.", "Use the box below for your answer.", "Fill in the blanks.", "Name: ____", "Write a reply.\n\nYour reply:",
    "See the table above.", "Use the following table to find the total.", "Look at the picture below.", "What does the chart above show? Use the chart above.", "Open the attached file.",
  ]) assert.equal(pointsAtNothing(t), true, t);
  for (const t of [
    "Write your reply on paper or in a document.", "Read the customer message below.", "The customer fills in the form.", "Leave some space between the lines.", "Order 6 is far above the rest.",
    "Put a chart below it with the sales of each shop.", "A coworker writes: 'Please see the attached file.' Reply to them.", 'The email says "Use the box below".', "Check the attachment before you send it.",
    "Use the table below.\n\nShop | Sales | Cost |\nA | 5 | 2 |\nB | 7 | 3 |", "Clean the table below.\nid,city,sales\n1,Rome,5\n2,Oslo,7",
  ]) assert.equal(pointsAtNothing(t), false, t);
});
test("an option taken word for word from the lesson", () => {
  const lesson = "Wait until they finish. The habit of waiting builds the muscle you need for customer work. Use `SUM(A1:A3)` for the total.";
  assert.equal(copied("the habit of waiting builds the muscle you need for customer work", lesson), true);
  assert.equal(copied("`SUM(A1:A3)`", lesson), false, "a short option can only be said in one way");
  assert.equal(copied("Waiting trains you to hear the whole problem before you answer", lesson), false);
  const q = { prompt: "Why do you practise waiting?", options: ["To save time", "The habit of waiting builds the muscle you need for customer work.", "To talk less"], answerIndex: 1 };
  assert.equal(worthAsking(q, lesson), false);
  assert.equal(worthAsking({ ...q, answerIndex: 0 }, lesson), true, "only the right option counts");
  assert.equal(worthAsking({ ...q, answerIndex: 0, prompt: "What does the table above show?" }, lesson), false);
});
test("the second AI sees no key and can say that no option answers the question", () => {
  assert.equal(questionList([good, second]), questionList([{ ...good, answerIndex: 0 }, second]));
  assert.match(questionList([good]), /^Question 1: Which one is right here\?\n0\. one\n1\. two\n2\. three\n3\. None of these answers the question$/);
  const reply = '```json\n[{"q":1,"asks":"a result","option":1},{"q":"2","asks","it "breaks"","option":"0"},{"q":3,"asks":"no option"},{"q":4,"asks":"x","option":3}]\n```';
  assert.deepEqual([...choicesIn(reply)], [[1, 1], [2, 0], [4, 3]]);
  assert.equal(choicesIn("Sorry, no.").size, 0);
});
test("a question does not name the lesson by its number", () => {
  const prompt = (p) => placeRight({ prompt: p, right: "a", wrong1: "b", wrong2: "c" }, 0).prompt;
  assert.equal(prompt("What do you do first, according to Lesson 1?"), "What do you do first?");
  assert.equal(prompt("What do you do in a lesson plan?"), "What do you do in a lesson plan?");
});
test("a lesson set with a task that points at nothing is refused", () => {
  const learn = (title) => ({ title, why: "It helps you every day at work.", body: ["A long enough paragraph about the skill. ".repeat(12)], example: ["A shop gets a call and answers it well."], mistake: "Beginners often answer too fast here.", minutes: 10 });
  const set = (task) => readLessonSet(JSON.stringify({
    lessons: [learn("First lesson"), learn("Second lesson")],
    practice: { title: "Reply to a guest", why: "It helps you every day at work.", task: ["A hotel guest writes that the room is cold and asks what you can do about it tonight.", task], minutes: 20, checklist: ["Says sorry", "Says what happens next", "Is short"],
      steps: { question: "What does the guest want most?", hint: "Start from what the guest asks for.", explain: "Say sorry, then offer a heater tonight." } },
  }), "Customer Communication");
  assert.equal(set("Write your reply on paper.").lessons?.length, 3);
  assert.match(set("Write your reply in the space provided.").problem, /not there/);
});
test("a question that names a lesson is left out", () => {
  const q = { prompt: "What do you do first with an angry customer?", options: ["Listen to them", "Talk over them", "Hang up"], answerIndex: 0 };
  assert.equal(worthAsking(q, ""), true);
  for (const prompt of ["What does Lesson 3 say you do first?", "What is the main idea of the lesson?"]) assert.equal(worthAsking({ ...q, prompt }, ""), false, prompt);
  assert.equal(worthAsking({ ...q, options: ["Listen, as in lesson 1", "Talk over them", "Hang up"] }, ""), false);
});
