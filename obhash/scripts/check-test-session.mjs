// Tests the rules of a running test (clock, pause, failed saves) and of failed marking, without AI or a database.
// Run: npm run check:test-session
import assert from "node:assert/strict";
import { test } from "node:test";
import { afterFailure, askNext, failures, MAX_FAILED, notTheAnswer } from "../lib/assessment/marking-rules.ts";
import { afterFailedSave, deadlineAt, GRACE_MS, mayHandIn, maySave, SAVE_CLASH, SAVE_WAITS_MS } from "../lib/assessment/session-rules.ts";
import { addMarks, countLeftOut, leaveOut, notMarked, scoreSheet } from "../lib/scoring.ts";

const T = Date.parse("2026-01-01T10:00:00Z"), MIN = 60_000;
const clock = (o = {}) => ({ deadline: new Date(T + 10 * MIN), waitingSince: null, submittedAt: null, ...o });

test("the clock stands still during a pause", () => {
  assert.equal(deadlineAt(clock(), T), T + 10 * MIN);
  const s = clock({ waitingSince: new Date(T) });
  assert.equal(deadlineAt(s, T + 60 * MIN) - (T + 60 * MIN), 10 * MIN);
  assert.equal(deadlineAt(s, T - 1000), T + 10 * MIN); // servers' clocks can differ a little
});

test("answers are saved until the time is up, plus a short grace", () => {
  assert.equal(maySave(clock(), T), "yes");
  assert.equal(maySave(clock(), T + 10 * MIN + GRACE_MS), "yes");
  assert.equal(maySave(clock(), T + 10 * MIN + GRACE_MS + 1), "over");
  assert.equal(maySave(clock({ submittedAt: new Date(T) }), T), "over");
});

test("answers can't be changed while the clock is paused", () => {
  const s = clock({ waitingSince: new Date(T) });
  assert.equal(maySave(s, T + GRACE_MS), "yes"); // a save that was already on its way
  assert.equal(maySave(s, T + GRACE_MS + 1), "paused");
  assert.equal(maySave(s, T + 24 * 60 * MIN), "paused");
  assert.equal(maySave({ ...s, submittedAt: new Date(T) }, T + MIN), "over");
});

test("only a clock that ran out hands in the test", () => {
  assert.equal(afterFailedSave(409, 1), "timeUp");
  for (const status of [0, 400, 401, 403, 404, 413, 423, 500, SAVE_CLASH]) for (const sent of [1, 2, 3, 9]) {
    assert.notEqual(afterFailedSave(status, sent), "timeUp", `${status}`);
  }
});

test("a clash is tried again a few times, then the learner is told", () => {
  const seen = [1, 2, 3].map((sent) => afterFailedSave(SAVE_CLASH, sent));
  assert.deepEqual(seen, ["retry", "retry", "later"]);
  assert.equal(SAVE_WAITS_MS.length, 2);
  assert.equal(afterFailedSave(0, 1), "retry");
  assert.equal(afterFailedSave(401, 1), "refused");
  assert.equal(afterFailedSave(423, 1), "paused");
});

test("a learner's own submit never drops an unsaved answer without a word", () => {
  assert.equal(mayHandIn("later", false, true), false);
  assert.equal(mayHandIn("refused", false, true), false);
  assert.equal(mayHandIn("paused", false, false), false);
  assert.equal(mayHandIn("paused", false, true), true);
  assert.equal(mayHandIn("saved", false, false), true);
  assert.equal(mayHandIn("later", true, false), true);
});

const row = (share, points = 2) => ({ skillId: "sql", points, share });
/** Marks a sheet as markSession does. `ask` gives the marks, or null when the request fails. */
function mark(sheet, ask) {
  let requests = 0, pause = 0;
  while (notMarked(sheet).length) {
    assert.ok(++requests < 200, "marking never ends");
    const ids = askNext(sheet, notMarked(sheet)), marks = ask(ids, requests);
    if (marks) { sheet = addMarks(sheet, marks); continue; }
    const after = afterFailure(sheet, ids);
    sheet = leaveOut(after.sheet, after.giveUp);
    if (!after.giveUp.length) pause += after.pauseMs;
  }
  return { sheet, requests, pause };
}
const full = (ids) => Object.fromEntries(ids.map((id) => [id, [true, true]]));

test("one answer that always fails is left out, and the others are still marked", () => {
  const r = mark({ m: row(0), a: row(null), bad: row(null), c: row(null) }, (ids) => (ids.includes("bad") ? null : full(ids)));
  assert.equal(r.sheet.bad.out, true);
  assert.equal(r.sheet.bad.met, undefined);
  assert.equal(r.sheet.a.share, 1);
  assert.equal(r.sheet.c.share, 1);
  assert.equal(failures(r.sheet, "bad"), MAX_FAILED);
  assert.equal(scoreSheet(r.sheet).scorePct, 67); // 4 of 6 points: "bad" is in neither number
  assert.ok(r.pause >= 30 * MIN, "a short outage must not use up the tries");
});

test("a short outage changes nothing in the score", () => {
  const r = mark({ a: row(null), b: row(null) }, (ids, n) => (n <= 4 ? null : full(ids)));
  assert.equal(scoreSheet(r.sheet).scorePct, 100);
  assert.ok(!r.sheet.a.out && !r.sheet.b.out);
});

test("a busy AI or our own account is not the answer's failure", () => {
  for (const statusCode of [401, 402, 429]) assert.ok(notTheAnswer({ statusCode }));
  assert.ok(notTheAnswer({ lastError: { statusCode: 429 } }));
  assert.ok(notTheAnswer({ cause: { statusCode: 429 } }));
  for (const e of [{ statusCode: 400 }, { statusCode: 500 }, new Error("timeout"), null, undefined]) assert.ok(!notTheAnswer(e));
});

test("answers left out of the score are counted, so the learner can be told", () => {
  const sheet = { a: { skillId: "x", points: 2, share: 1 }, b: { skillId: "x", points: 4, share: null }, c: { skillId: "x", points: 4, share: 0 } };
  assert.equal(countLeftOut(sheet), 0);
  assert.equal(countLeftOut(leaveOut(sheet, ["b"])), 1);
});
