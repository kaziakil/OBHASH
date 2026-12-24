// What happens to a written answer when the AI request that should mark it fails.
// Try changes with `npm run check:test-session`. No "@/" imports besides types, so that script can load this file.
import type { ScoreSheet, SheetRow } from "@/lib/scoring";

/** `failed`: how many requests with this answer did not work. It is kept in the test's saved sheet. */
type Row = SheetRow & { failed?: number };
export const failures = (sheet: ScoreSheet, id: string): number => (sheet[id] as Row | undefined)?.failed ?? 0;

/** After this many failed requests, answers are asked about one at a time, so that one bad answer can't hold up the others */
export const TOGETHER_TRIES = 2;
/** After this many, an answer is left out of the score: it neither earns nor costs points. With the pauses this takes over 30 minutes. */
export const MAX_FAILED = 7;
const FIRST_PAUSE_MS = 30_000;

/** The unmarked answers to ask about next: all together, or the one that failed least */
export function askNext(sheet: ScoreSheet, open: string[]): string[] {
  if (open.every((id) => failures(sheet, id) < TOGETHER_TRIES)) return open;
  return [...open].sort((a, b) => failures(sheet, a) - failures(sheet, b)).slice(0, 1);
}

/** Notes a failed request. `pauseMs` grows, so that a short outage does not use up the tries. `giveUp`: answers to leave out now. */
export function afterFailure(sheet: ScoreSheet, asked: string[]): { sheet: ScoreSheet; pauseMs: number; giveUp: string[] } {
  const next: ScoreSheet = { ...sheet };
  for (const id of asked) next[id] = { ...sheet[id], failed: failures(sheet, id) + 1 } as Row;
  const most = Math.max(...asked.map((id) => failures(next, id)));
  return { sheet: next, pauseMs: FIRST_PAUSE_MS * 2 ** (most - 1), giveUp: asked.filter((id) => failures(next, id) >= MAX_FAILED) };
}

type ErrorLike = { statusCode?: unknown; lastError?: unknown; cause?: unknown } | null | undefined;

/** Too many requests (429), or our own key or credit (401, 402): the AI never looked at the answer, so this is no failure of it */
export function notTheAnswer(error: unknown): boolean {
  const e = ((error as ErrorLike)?.lastError ?? error) as ErrorLike;
  return [401, 402, 429].includes(Number(e?.statusCode ?? (e?.cause as ErrorLike)?.statusCode));
}
