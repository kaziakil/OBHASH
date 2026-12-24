// The quick check of a lesson: a few easy questions with one right answer, the same for every learner. Code marks them.
// Try changes with `npm run check:lesson-checks`. No "@/" imports, so that scripts can load this file.

export type QuizQuestion = { prompt: string; options: string[]; answerIndex: number };

const WEB_ADDRESS = /https?:|www\./i;
const plain = (v: unknown) => (typeof v === "string" ? v.replace(/\u0000/g, "").replace(/\s+/g, " ").trim() : "");

/** The questions that can be used. One that is broken is left out, so the others still work. */
export function readQuiz(raw: unknown): QuizQuestion[] {
  const seen = new Set<string>();
  return (Array.isArray(raw) ? raw : []).flatMap((v): QuizQuestion[] => {
    const q = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
    const prompt = plain(q.prompt), options = (Array.isArray(q.options) ? q.options : []).map(plain);
    const at = q.answerIndex;
    const ok = prompt.length >= 8 && prompt.length <= 300 && options.length >= 3 && options.length <= 4 && options.every((o) => o && o.length <= 160)
      && new Set(options.map((o) => o.toLowerCase())).size === options.length
      && typeof at === "number" && Number.isInteger(at) && at >= 0 && at < options.length
      && !WEB_ADDRESS.test([prompt, ...options].join(" ")) && !seen.has(prompt.toLowerCase());
    if (!ok) return [];
    seen.add(prompt.toLowerCase());
    return [{ prompt, options, answerIndex: at }];
  });
}

/** Every simple {...} in an AI reply that is valid JSON. One broken question, or a missing bracket around the list, does not spoil the rest. */
export function objectsIn(reply: string): Record<string, unknown>[] {
  return (reply.match(/\{[^{}]*\}/g) ?? []).flatMap((o) => { try { return [JSON.parse(o) as Record<string, unknown>]; } catch { return []; } });
}

/** A question as the AI writes it, with the right option put in place `at` (0, 1 or 2): the AI itself mostly puts it first. */
export function placeRight({ prompt, right, wrong1, wrong2 }: Record<string, unknown>, at: number) {
  const options = [wrong1, wrong2];
  options.splice(at, 0, right);
  return { prompt, options, answerIndex: at };
}

/** What the browser gets: never which answer is right */
export const quizForLearner = (raw: unknown) => { const q = readQuiz(raw); return q.length ? q.map(({ prompt, options }) => ({ prompt, options })) : null; };

/** For each question, whether the answer is right. Null when there is not exactly one answer for each. */
export function markQuiz(raw: unknown, answers: readonly number[]): boolean[] | null {
  const quiz = readQuiz(raw);
  return quiz.length && answers.length === quiz.length ? quiz.map((q, i) => q.answerIndex === answers[i]) : null;
}

/** Time is added in small steps while a lesson is open. One step is never longer than this. */
export const MAX_STEP_SECONDS = 60;
/** A lesson left open all day does not count as a day of study */
const MOST = 3;

/** The seconds to add: never more than has passed since the last step, and a lesson never gets more than 3 times its planned minutes */
export function secondsToAdd(asked: number, sinceLastMs: number | null, had: number, plannedMinutes: number): number {
  const passed = sinceLastMs === null ? MAX_STEP_SECONDS : Math.max(0, Math.ceil(sinceLastMs / 1000));
  return Math.max(0, Math.min(Math.round(asked), MAX_STEP_SECONDS, passed, plannedMinutes * 60 * MOST - had));
}
