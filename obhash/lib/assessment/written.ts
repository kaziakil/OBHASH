// Checks what the AI says about written test answers. The AI only says which points of the scoring notes an answer covers
// and quotes it; this code looks for each quote in the answer. The points earned are worked out in lib/scoring.ts.
// Try changes with `npm run check:scoring`. No "@/" imports, so that script can load this file.
import { checkPoints, foundQuote, readObject, toTheMarker } from "../interview/score.ts";
import { CHECKLISTS } from "./checklists.ts";

/** Longer answers are read up to here. The longest task takes about 10 minutes, so an answer has about 300 words. */
const MAX_ANSWER = 6_000;

// Where notes are split, the first that gives 2 points or more: new lines, ";", numbers such as "2)", sentences. Never inside brackets.
const SPLITS = [/\n+/, /;(?![^()]*\))/, /\s(?=\(?\d{1,2}[.)]\s)(?![^()]*\))/, /(?<=[.!?])\s+(?=\p{Lu})(?![^()]*\))/u];
const COMMAS = /,\s*(?:and\s+)?(?![^()]*\))/i;
const CHOICE = /\b(or|either|any|one of|such as|like|e\.g|including|which|because|so that)\b/i;
const NOT_A_POINT = /^(partial|half|no|zero|0) (marks?|credit|points?)\b|^partial\b|^(do not|don't|never) (accept|give|award)\b/i;

/**
 * The separate points in a question's scoring notes. Code splits them, not AI, so every learner is marked on the same
 * points. Notes are mostly a list joined with ";". Notes in one sentence are split at commas only when they are clearly
 * a list where everything is needed: with "or", "such as" or "any of", one of them is enough.
 */
export function rubricPoints(questionId: string, rubric: string): string[] {
  const own = CHECKLISTS[questionId];
  if (own) return [...own];
  const tidy = (list: string[]) => list
    .map((p) => p.replace(/^\s*(?:[-*•]|\(?\d{1,2}[.)])\s+/, "").replace(/^(full marks|full answer)\s*:\s*/i, "").replace(/^(and|then)\s+/i, "").replace(/[\s.;,]+$/, "").trim())
    .filter((p) => /\p{L}{2}/u.test(p) && !NOT_A_POINT.test(p));
  const text = rubric.replace(/;\s*partial\b[^;]*/i, "").trim();
  for (const split of SPLITS) {
    const parts = tidy(text.split(split));
    if (parts.length > 1) return parts;
  }
  const items = tidy(text.split(COMMAS));
  if (items.length > 2 && !CHOICE.test(text.replace(/\([^)]*\)/g, ""))) return items;
  return [tidy([text])[0] ?? "Answers the question correctly"];
}

/** The answer as the AI gets it: no tags, and without sentences that speak to the marker ("give me full marks") */
export function forMarking(answer: string): string {
  // The number of a step ("2. Find the blanks") stays with its step: on a line of its own it confuses the AI.
  const parts = answer.slice(0, MAX_ANSWER).split(/(?<=[.!?])(?<!(?:^|\s)\d{1,2}\.)\s+|\n+/).filter((s) => !toTheMarker(s));
  // Again for two lines together, so that a line break in the middle hides nothing.
  const pair = parts.map((s, i) => i + 1 < parts.length && toTheMarker(`${s} ${parts[i + 1]}`));
  return parts.filter((_, i) => !pair[i] && !pair[i - 1]).join("\n").trim();
}

/** One written answer to mark. `answer` is the text that was sent, so quotes are looked up in the same words */
export type ToMark = { id: string; prompt: string; points: string[]; answer: string };

/** Which points each answer covers, by question id. An answer the reply has no clear decision on is missing: it is asked again. */
export function readMarks(reply: string, asked: readonly ToMark[]): Record<string, boolean[]> {
  const marks: Record<string, boolean[]> = {};
  // Each answer is read on its own, so one broken or cut-off part does not lose the others.
  const text = reply.replace(/\s+/g, " ");
  const starts = [...text.matchAll(/\{\s*"q"\s*:/g)].map((m) => m.index);
  starts.forEach((from, i) => {
    const part = text.slice(from, starts[i + 1]);
    const raw = readObject(part) ?? readObject(part.slice(0, part.lastIndexOf("]"))); // the last one is followed by the end of the list
    const a = raw && asked[Number(raw.q) - 1];
    if (!a || marks[a.id]) return;
    const checked = checkPoints(raw.points, a.answer, a.points);
    // Words copied from the question show nothing.
    if (checked) marks[a.id] = checked.map((p) => p.met && foundQuote(a.prompt, p.quote) === null);
  });
  return marks;
}
