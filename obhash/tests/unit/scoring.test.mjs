// Test scores, skill match, readiness and gap order (lib/scoring.ts).
import { load } from "../helpers/unit.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";

const {
  addMarks, countLeftOut, cvMatch, GAP_UNDER, leaveOut, newestScores, notMarked, rankGaps, readiness, SCORING_VERSION, scoreSheet, startSheet,
} = await load("lib/scoring.ts");

const role = (...list) => list.map(([skillId, importance], position) => ({ roleId: "r", skillId, importance, label: skillId, position }));
const cv = (...ids) => ids.map((skillId) => ({ skillId, confidence: "high", evidence: "" }));
const gaps = (skills, have, scores, order) => rankGaps(skills, cv(...have), scores, (id) => id, order);
const ids = (list) => list.map((g) => g.skillId);

const questions = [
  { id: "m1", skillId: "sql", type: "mcq", prompt: "?", options: ["a", "b"], answerIndex: 0, points: 1 },
  { id: "m2", skillId: "excel", type: "mcq", prompt: "?", options: ["a", "b"], answerIndex: 1, points: 1 },
  { id: "s1", skillId: "sql", type: "short", prompt: "?", rubric: "a; b", points: 2 },
  { id: "p1", skillId: "excel", type: "practical", prompt: "?", rubric: "a; b; c; d", points: 4 },
];

test("skill match counts core skills three times and important skills twice", () => {
  const skills = role(["a", "core"], ["b", "important"], ["c", "useful"]);
  assert.equal(cvMatch(skills, cv("a")), 50);
  assert.equal(cvMatch(skills, cv("b")), 33);
  assert.equal(cvMatch(skills, cv("a", "c")), 67);
  assert.equal(cvMatch(skills, cv("a", "b", "c")), 100);
});

test("skill match ignores repeated skills and skills the role does not need", () => {
  const skills = role(["a", "core"], ["b", "core"]);
  assert.equal(cvMatch(skills, cv("a", "a", "other")), 50);
  assert.equal(cvMatch(skills, []), 0);
  assert.equal(cvMatch([], cv("a")), 0, "a role without skills is 0, not NaN");
});

test("multiple choice is marked at once, also when the right option is the first", () => {
  const sheet = startSheet(questions, { m1: 0, m2: 0 });
  assert.equal(sheet.m1.share, 1);
  assert.equal(sheet.m2.share, 0);
  assert.equal(startSheet(questions, {}).m1.share, 0, "no answer is not option 0");
});

test("written answers wait for marks and empty ones score zero", () => {
  const sheet = startSheet(questions, { s1: " \n\t", p1: "My plan" });
  assert.equal(sheet.s1.share, 0);
  assert.deepEqual(notMarked(sheet), ["p1"]);
  assert.equal(scoreSheet(sheet), null, "no score while an answer waits");
});

test("a long written answer earns nothing for its length", () => {
  const sheet = addMarks(startSheet(questions, { p1: "word ".repeat(500) }), { p1: [false, false, false, false] });
  assert.deepEqual(scoreSheet(sheet), { scorePct: 0, bySkill: { sql: 0, excel: 0 } });
});

test("a question's points are shared equally between its scoring notes", () => {
  const sheet = addMarks(startSheet(questions, { m1: 0, m2: 1, s1: "x", p1: "x" }), { s1: [true, false], p1: [true, false, false, false] });
  assert.equal(sheet.s1.share, 0.5);
  assert.deepEqual(sheet.p1.met, [true, false, false, false]);
  assert.deepEqual(scoreSheet(sheet), { scorePct: 50, bySkill: { sql: 67, excel: 40 } }); // 1 + 1 + 1 + 1 of 8
});

test("marks change only written answers that still wait", () => {
  const sheet = startSheet(questions, { m1: 1, s1: "", p1: "x" });
  const next = addMarks(sheet, { m1: [true], s1: [true, true], p1: [], unknown: [true] });
  assert.deepEqual(next, sheet);
  const once = addMarks(sheet, { p1: [true, true, true, true] });
  assert.equal(addMarks(once, { p1: [false, false, false, false] }).p1.share, 1, "a marked answer is not marked again");
  assert.equal(sheet.p1.share, null, "the given sheet is not changed");
});

test("a question left out counts neither as earned nor as possible", () => {
  const sheet = startSheet(questions, { m1: 0, m2: 1, s1: "x", p1: "x" }, new Set(["p1"]));
  assert.deepEqual(notMarked(sheet), ["s1"]);
  const done = leaveOut(sheet, ["s1", "unknown"]);
  assert.equal(countLeftOut(done), 2);
  assert.equal("unknown" in done, false);
  assert.deepEqual(scoreSheet(done), { scorePct: 100, bySkill: { sql: 100, excel: 100 } });
});

test("a skill whose questions were all left out gets no score", () => {
  const done = leaveOut(startSheet(questions, { m1: 0 }), ["m2", "p1"]);
  assert.deepEqual(scoreSheet(done), { scorePct: 33, bySkill: { sql: 33 } });
});

test("a test with nothing to count scores zero", () => {
  assert.deepEqual(scoreSheet({}), { scorePct: 0, bySkill: {} });
  assert.deepEqual(scoreSheet(startSheet(questions, {}, new Set(questions.map((q) => q.id)))), { scorePct: 0, bySkill: {} });
});

test("readiness is 40% skill match and 60% test", () => {
  assert.equal(readiness(100, 0), 40);
  assert.equal(readiness(0, 100), 60);
  assert.equal(readiness(100, 100), 100);
  assert.equal(readiness(0, 0), 0);
  assert.equal(readiness(33, 58), 48);
});

test("the newest score of each skill counts, whatever order the results come in", () => {
  const old = { takenAt: "2026-01-01T00:00:00Z", bySkill: { sql: 30, talk: 40 } };
  const late = { takenAt: new Date("2026-02-01T00:00:00Z"), bySkill: { sql: 20, excel: 50 } };
  const want = { sql: 20, talk: 40, excel: 50 };
  assert.deepEqual(newestScores([old, late]), want);
  assert.deepEqual(newestScores([late, old]), want);
  assert.deepEqual(old.bySkill, { sql: 30, talk: 40 }, "the saved result is not changed");
  assert.deepEqual(newestScores([]), {});
});

test("a skill is a gap below 70 and not at 70", () => {
  assert.equal(GAP_UNDER, 70);
  assert.deepEqual(ids(gaps(role(["a", "core"], ["b", "core"]), [], { a: 69, b: 70 })), ["a"]);
});

test("the biggest gaps in the most important skills come first", () => {
  const skills = role(["useful", "useful"], ["core", "core"], ["important", "important"]);
  assert.deepEqual(ids(gaps(skills, [], { useful: 0, core: 50, important: 40 })), ["core", "important", "useful"]);
  assert.deepEqual(ids(gaps(role(["x", "core"], ["y", "core"]), [], {})), ["x", "y"], "equal gaps keep the role's order");
});

test("an untested skill on the CV counts as 60, and a test score replaces that", () => {
  const skills = role(["a", "core"], ["b", "core"], ["c", "core"], ["d", "core"]);
  const by = Object.fromEntries(gaps(skills, ["a", "b"], { b: 0, c: 10 }).map((g) => [g.skillId, g]));
  assert.deepEqual([by.a.score, by.a.evidence], [60, "On CV, not tested"]);
  assert.deepEqual([by.b.score, by.b.evidence], [0, "On CV; test score 0%"]);
  assert.deepEqual([by.c.score, by.c.evidence], [10, "Not on CV; test score 10%"]);
  assert.deepEqual([by.d.score, by.d.evidence, by.d.onCv], [0, "Not on CV", false]);
  assert.equal(by.a.why, "Core skill for this role");
});

test("the learner's own order sorts the gaps without changing a score", () => {
  const skills = role(["a", "core"], ["b", "important"], ["c", "useful"], ["d", "useful"]);
  const own = gaps(skills, [], { a: 10, b: 20 }, ["c", "gone", "b"]);
  assert.deepEqual(ids(own), ["c", "b", "a", "d"], "skills without a place go last, in the role's order");
  const byId = (list) => Object.fromEntries(list.map((g) => [g.skillId, [g.score, g.importance]]));
  assert.deepEqual(byId(own), byId(gaps(skills, [], { a: 10, b: 20 })));
  assert.deepEqual(ids(gaps(skills, [], {}, [])), ids(gaps(skills, [], {})), "an empty order is no order");
});

test("two gaps start, three come next and the rest come later", () => {
  const skills = role(...["a", "b", "c", "d", "e", "f", "g"].map((id) => [id, "core"]));
  assert.deepEqual(gaps(skills, [], {}).map((g) => g.priority), ["Start here", "Start here", "Next", "Next", "Next", "Later", "Later"]);
  assert.deepEqual(gaps(skills, [], Object.fromEntries(skills.map((s) => [s.skillId, 100]))), []);
});

test("the scoring version is a whole number of at least 3, so old scores stay apart", () => {
  assert.ok(Number.isInteger(SCORING_VERSION) && SCORING_VERSION >= 3);
});
