// The rules of a running test: its clock, its pause, and what the page does when an answer could not be saved.
// Used by the server (session.ts) and the browser (store/queries/test-session.ts).
// Try changes with `npm run check:test-session`. No imports, so that script can load this file.

/** Answers that arrive a little after the deadline, or after a pause began, still count (network delay) */
export const GRACE_MS = 5_000;

/** `waitingSince`: when the learner reached a question that is not written yet. The clock stands still from then on. */
type Clock = { deadline: Date; waitingSince: Date | null };

/** When the time is up. While the learner waits for a question, this moves along with the time. */
export const deadlineAt = ({ deadline, waitingSince }: Clock, now: number): number =>
  deadline.getTime() + (waitingSince ? Math.max(0, now - waitingSince.getTime()) : 0);

/** Whether an answer may be saved now. Not while the clock is paused: that would be free time for the earlier questions. */
export function maySave(s: Clock & { submittedAt: Date | null }, now: number): "yes" | "over" | "paused" {
  if (s.submittedAt || now > deadlineAt(s, now) + GRACE_MS) return "over";
  return s.waitingSince && now > s.waitingSince.getTime() + GRACE_MS ? "paused" : "yes";
}

/** Response statuses of a refused answer */
export const TIME_UP = 409, PAUSED = 423, SAVE_CLASH = 503;

/** Waits before an answer is sent again */
export const SAVE_WAITS_MS = [400, 1_200];

/**
 * After a failed save: `retry` in a moment, `later` when that did not help either, or `refused` when sending the same again
 * can't work. Only `timeUp` hands in the test. `status` is 0 when the network failed; `sent` counts the tries so far.
 */
export function afterFailedSave(status: number, sent: number): "timeUp" | "paused" | "retry" | "later" | "refused" {
  if (status === TIME_UP) return "timeUp";
  if (status === PAUSED) return "paused";
  if (status !== 0 && status < 500) return "refused";
  return sent <= SAVE_WAITS_MS.length ? "retry" : "later";
}

/** What a learner's own "Submit" does with an answer that could not be saved. Only a clock that ran out hands in without it. */
export const mayHandIn = (save: "saved" | "timeUp" | "paused" | "later" | "refused", timeUp: boolean, warned: boolean): boolean =>
  timeUp || save === "saved" || save === "timeUp" || (save === "paused" && warned);
