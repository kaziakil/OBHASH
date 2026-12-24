// When an answer that waits for the AI is sent again by itself. No imports, so a script can load this file.
// The whole app shares 5 AI requests a minute, so there are few tries, and the waits grow.

/** Tries by itself for each answer, and in a row without a result */
export const MAX_AUTO_TRIES = 3;
/** The AI limit counts the last minute, so nothing is tried sooner than that */
const FIRST_WAIT_MS = 60_000;

export interface RetryPlan {
  /** Not before this time (ms) */
  at: number;
  /** Tries in a row that got no feedback, also the learner's own. The wait grows with it. */
  fails: number;
  /** The same, for only the tries made by itself since the learner last sent something */
  autoFails: number;
  /** Tries made by itself for each question */
  tries: Record<number, number>;
}
export const NEW_PLAN: RetryPlan = { at: 0, fails: 0, autoFails: 0, tries: {} };

/** 60 to 90 seconds, then 2 to 3 minutes, then 4 to 6. Random, so that learners don't all come back together. Never shorter than the server asked for. */
export function retryWait(fails: number, serverMs = 0, random = Math.random()): number {
  const base = FIRST_WAIT_MS * 2 ** Math.min(Math.max(fails - 1, 0), 2);
  return Math.max(base, serverMs) + (base / 2) * random;
}

/** The plan after one answer was sent. `stopped`: trying again can't help now, for example because a test is open. */
export function planAfter(plan: RetryPlan, n: number, auto: boolean, result: "marked" | "waiting" | "stopped", now: number, serverMs?: number): RetryPlan {
  const tries = auto ? { ...plan.tries, [n]: (plan.tries[n] ?? 0) + 1 } : plan.tries;
  const fails = result === "marked" ? 0 : plan.fails + 1;
  const autoFails = result === "marked" ? 0 : result === "stopped" ? MAX_AUTO_TRIES : auto ? plan.autoFails + 1 : 0;
  return { at: now + retryWait(fails, serverMs), fails, autoFails, tries };
}

/** The answer to try next: the one tried least, then the earliest. Null when it is time to leave it to the learner. */
export function nextToTry(waiting: readonly number[], plan: RetryPlan): number | null {
  if (plan.autoFails >= MAX_AUTO_TRIES) return null;
  const tried = (n: number) => plan.tries[n] ?? 0;
  return waiting.filter((n) => tried(n) < MAX_AUTO_TRIES).sort((a, b) => tried(a) - tried(b) || a - b)[0] ?? null;
}
