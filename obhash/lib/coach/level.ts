import type { AssistLevel } from "@/store/types";

// The coach's fixed rules: how much help a request gets, and how many AI replies a day. No AI and no database here.

export const ASKS = ["answer", "hint", "explain"] as const;
export type Ask = (typeof ASKS)[number];

/** AI replies for each learner a day (UTC), over all lessons. After that the coach sends its prepared steps. */
export const DAILY_LIMIT = 20;
/** An answer this long counts as a try. It only stops empty tries; it does not judge the answer. */
export const TRY_WORDS = 5;
export const TRY_FIRST = "Try an answer first, then I can explain it.";
/** What one request can hold */
export const MAX_MESSAGES = 8;
export const MAX_TEXT = 2_000;

const LEVELS: readonly AssistLevel[] = ["question", "hint", "explain"];

export const isTry = (text: string): boolean => text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length >= TRY_WORDS;

/** `tries` comes from the database, never from the chat the browser sends */
export const levelFor = (ask: Ask, tries: number): AssistLevel =>
  ask === "answer" ? "question" : ask === "explain" && tries > 0 ? "explain" : "hint";

/** The help used only goes up */
export const highest = (a: string | undefined, b: AssistLevel): AssistLevel => {
  const was = LEVELS.indexOf(a as AssistLevel);
  return was > LEVELS.indexOf(b) ? LEVELS[was] : b;
};

export const utcDay = (now = new Date()): Date => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
