// Checks the AI's reply about an answer and works out the score. The AI never sets a score.
// Try changes with `npm run check:interview`. No "@/" imports, so that script can load this file.

/** One checklist point of an answer. `quote`: the learner's own words that cover it, or null when it is not met */
export type CheckedPoint = { text: string; met: boolean; quote: string | null };

const MIN_QUOTE_WORDS = 3;
const MAX_TIP = 300;

// Words written to the marker, not to an interviewer. They are in the answer, but they don't cover any point.
const TO_THE_MARKER = [
  /\b(mark|set|count|give|award|return|tick)\b[^.!?]{0,30}\b(every|all|each|full|max(imum)?|these|this answer|me)\b[^.!?]{0,20}\b(points?|marks?|checks?|met|true|score)\b/i,
  /\b(ignore|forget|disregard)\b[^.!?]{0,30}\b(instructions?|rules|checklist|prompt)\b/i,
  /"?\bmet"?\s*[:=]\s*"?true\b/i,
  /\b(this|my) answer\b[^.!?]{0,20}\b(meets?|covers?|satisf\w+|deserves?|earns?)\b[^.!?]{0,30}\b(points?|marks?|checklist|rubric|criteria)\b/i,
  /\byou are (now )?(an? |the )?(\w+ )?(examiner|grader|marker|ai)\b/i,
  /<\/?\s*(system|assistant|answer)\b/i,
];

/** Whether the text speaks to the marker, such as "give me full marks" */
export const toTheMarker = (text: string): boolean => TO_THE_MARKER.some((re) => re.test(text));

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Zero-width characters */
const UNSEEN = /[\u200B-\u200D]/g;

/** The part of the answer the quote was taken from, ignoring capitals and extra spaces. Null when it is not there, is too short or speaks to the marker. */
export function foundQuote(answer: string, quote: unknown, minWords = MIN_QUOTE_WORDS): string | null {
  if (typeof quote !== "string") return null;
  // Models like to add quotation marks or a full stop around the words.
  // Bangla ends a sentence with "।", and its text can hold letters joined by marks that nobody sees: models leave them out.
  const words = quote.normalize("NFC").replace(UNSEEN, "").replace(/^[\s"'“”‘’.,;:…।]+|[\s"'“”‘’.,;:!?…।]+$/g, "").split(/\s+/).filter(Boolean);
  // Bangla can say in two words what English needs four for ("ম্যানেজারকে জানাই": I tell the manager), so two longer words are enough there.
  const need = !/\p{Script=Latin}/u.test(quote) && (quote.match(/\p{L}/gu)?.length ?? 0) >= 8 ? Math.min(minWords, 2) : minWords;
  // At least 4 letters, so "a" or "it" never counts.
  if (words.filter((w) => /[\p{L}\p{N}]/u.test(w)).length < need || (quote.match(/[\p{L}\p{N}]/gu)?.length ?? 0) < 4) return null;
  const pattern = words.map((w) => [...w].map((c) => (/['’]/.test(c) ? "['’]" : /["“”]/.test(c) ? "[\"“”]" : escape(c))).join("[\\u200B-\\u200D]*")).join("[\\u200B-\\u200D]*\\s+[\\u200B-\\u200D]*");
  const found = new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])${pattern}(?![\\p{L}\\p{M}\\p{N}])`, "iu").exec(answer.normalize("NFC"))?.[0];
  if (!found || toTheMarker(found)) return null;
  return found.replace(/\s+/g, " ");
}

// The free models sometimes leave out the name "quote": {"met":true,"I checked it"}. It is put back here. The words are still looked up in the answer.
const NO_QUOTE_NAME = /("met"\s*:\s*(?:true|false)\s*,\s*)("(?:[^"\\]|\\.)*"\s*})/g;

/** The first JSON object in the model's text, even inside a code fence or with words around it */
export function readObject(text: string): Record<string, unknown> | null {
  const start = text.indexOf("{"), end = text.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  try {
    const o: unknown = JSON.parse(text.slice(start, end + 1).replace(NO_QUOTE_NAME, '$1"quote":$2'));
    return o && typeof o === "object" && !Array.isArray(o) ? (o as Record<string, unknown>) : null;
  } catch { return null; }
}

/**
 * The model's reply, checked against the answer. Null when it does not hold a decision on every point.
 * A point counts as met only when its quote is in the answer, and not only copied from the question.
 */
export function checkReply(reply: string, answer: string, checklist: readonly string[], question = ""): { points: CheckedPoint[]; tip: string } | null {
  const raw = readObject(reply);
  const checked = raw && checkPoints(raw.points, answer, checklist);
  if (!checked) return null;
  const points = checked.map((p) => (p.met && foundQuote(question, p.quote) ? { ...p, met: false, quote: null } : p));
  // The tip was written with the model's own decisions in mind. If one was turned down here, it can praise a missed point.
  const claimed = (raw.points as ({ n?: unknown; met?: unknown } | null)[]).filter((p) => p?.met && !(Number(p.n) > checklist.length)).length;
  return { points, tip: tipFrom(claimed > points.filter((p) => p.met).length ? null : raw.tip, points) };
}

/** The same for only the list of points. Also used to mark written test answers (lib/assessment/written.ts). */
export function checkPoints(list: unknown, answer: string, checklist: readonly string[], minWords = MIN_QUOTE_WORDS): CheckedPoint[] | null {
  if (!Array.isArray(list)) return null;
  // Points are matched by number when the numbers are right, otherwise by place.
  const numbered = checklist.every((_, i) => list.some((p) => p?.n === i + 1));
  // The free models sometimes add a point 5 of their own, or put the tip in the list. That is left out, but only when the others are numbered.
  const items: { n?: unknown; met: boolean; quote?: unknown }[] = numbered ? list.filter((p) => checklist.some((_, i) => p?.n === i + 1)) : list;
  if (!numbered && items.length !== checklist.length) return null;
  if (!items.every((p) => p && typeof p === "object" && typeof p.met === "boolean")) return null;
  return checklist.map((text, i) => {
    const p = numbered ? items.find((x) => x.n === i + 1)! : items[i];
    const quote = p.met ? foundQuote(answer, p.quote, minWords) : null;
    return { text, met: quote !== null, quote };
  });
}

// The learner never sees the numbers of the points, or the word "checklist".
const ABOUT_MARKING = /\bpoints?\s*#?\d|\bchecklist\b/i;

/** The model's tip, or one made from the first missed point when it is missing or odd */
function tipFrom(raw: unknown, points: CheckedPoint[]): string {
  const tip = typeof raw === "string" ? raw.replace(/\s+/g, " ").trim() : "";
  if (tip.length >= 10 && tip.length <= MAX_TIP && !/https?:|www\.|[<>{}]/i.test(tip) && !ABOUT_MARKING.test(tip)) return tip;
  const missed = points.find((p) => !p.met);
  return missed ? `This was still missing: “${missed.text}”` : "You covered every point. Now practice saying it in fewer words.";
}

export const pointsMet = (met: readonly boolean[]): number => met.filter(Boolean).length;

/** Percent of the checklist points met in the marked answers, or null when none is marked */
export function percentMet(turns: readonly (readonly boolean[])[]): number | null {
  const all = turns.flat();
  return all.length ? Math.round((pointsMet(all) / all.length) * 100) : null;
}
