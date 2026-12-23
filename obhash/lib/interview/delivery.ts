// Facts about how an answer was spoken: words, pace and filler words. They never change the score.
// Try changes with `npm run check:delivery`. No "@/" imports, so that script can load this file.

export interface Delivery { seconds: number; words: number; fillers: number }

/** Below this, a pace says nothing */
export const MIN_PACE_SECONDS = 5;
// The most the server accepts.
const MAX_SECONDS = 3_600;
const MAX_WORDS = 2_000;

// "like" and "actually" are left out, because they are often normal words.
const FILLERS = /(?<![\p{L}\p{N}])(?:u+m+|u+h+|erm+|you\s+know|basically)(?![\p{L}\p{N}])/giu;

export const wordCount = (text: string): number => text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
export const fillerCount = (text: string): number => text.match(FILLERS)?.length ?? 0;

/** The facts about one answer. `spoken`: the words from the recording, before edits. Undefined when nothing was spoken. */
export function deliveryOf(spoken: string, seconds: number): Delivery | undefined {
  const words = wordCount(spoken);
  if (!words || !(seconds > 0)) return undefined;
  return {
    seconds: Math.min(MAX_SECONDS, Math.round(seconds * 10) / 10),
    words: Math.min(MAX_WORDS, words),
    fillers: Math.min(MAX_WORDS, fillerCount(spoken)),
  };
}

/** Words a minute, or null when the recording is too short */
export function paceOf({ seconds, words }: Pick<Delivery, "seconds" | "words">): number | null {
  return seconds >= MIN_PACE_SECONDS ? Math.round((words / seconds) * 60) : null;
}

/** All spoken answers together, or null when every answer was typed */
export function totalDelivery(list: readonly (Delivery | undefined)[]): (Delivery & { answers: number }) | null {
  const spoken = list.filter((d) => d !== undefined);
  if (!spoken.length) return null;
  const sum = (k: keyof Delivery) => spoken.reduce((n, d) => n + d[k], 0);
  return { answers: spoken.length, seconds: sum("seconds"), words: sum("words"), fillers: sum("fillers") };
}
