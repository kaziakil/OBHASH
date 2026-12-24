// Tests when the optional webcam check shows a message and when it goes away, without a camera or a browser.
// Run: npm run check:webcam
import assert from "node:assert/strict";
import { test } from "node:test";
import { CLEAR_AFTER, nextWatch, TELL_AFTER, WATCH_START } from "../lib/assessment/webcam.ts";

/** The message after each check */
const messages = (...faces) => {
  let w = WATCH_START;
  return faces.map((n) => (w = nextWatch(w, n)).tell);
};
const times = (n, faces) => Array(n).fill(faces);

test("one face never gives a message", () => {
  assert.deepEqual(messages(...times(20, 1)), times(20, null));
});

test("a message needs several checks in a row", () => {
  assert.ok(TELL_AFTER >= 3);
  assert.deepEqual(messages(...times(TELL_AFTER, 0)), [...times(TELL_AFTER - 1, null), "none"]);
  assert.deepEqual(messages(...times(TELL_AFTER, 2)), [...times(TELL_AFTER - 1, null), "many"]);
  assert.equal(messages(...times(TELL_AFTER, 5)).at(-1), "many");
});

test("looking away for a moment starts the count again", () => {
  const short = [...times(TELL_AFTER - 1, 0), 1];
  assert.ok(messages(...short, ...short, ...short).every((m) => m === null));
});

test("no face and many faces are counted apart", () => {
  assert.ok(messages(0, 2, 0, 2, 0, 2, 0, 2).every((m) => m === null));
});

test("the message stays the same while the problem goes on", () => {
  assert.ok(messages(...times(30, 0)).slice(TELL_AFTER - 1).every((m) => m === "none"));
});

test("the message goes away after some checks with one face, not after the first", () => {
  assert.ok(CLEAR_AFTER >= 2);
  const after = messages(...times(TELL_AFTER, 0), ...times(CLEAR_AFTER, 1)).slice(TELL_AFTER);
  assert.deepEqual(after, [...times(CLEAR_AFTER - 1, "none"), null]);
  assert.equal(messages(...times(TELL_AFTER, 0), 1, 0).at(-1), "none");
});

test("one message changes into the other only after enough checks", () => {
  const after = messages(...times(TELL_AFTER, 0), ...times(TELL_AFTER, 2)).slice(TELL_AFTER);
  assert.deepEqual(after, [...times(TELL_AFTER - 1, "none"), "many"]);
});

test("a check does not change the state it was given", () => {
  nextWatch(WATCH_START, 0);
  assert.deepEqual(WATCH_START, { seen: "one", inRow: 0, tell: null });
});
