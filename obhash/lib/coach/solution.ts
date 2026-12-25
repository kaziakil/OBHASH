// What keeps a task's saved solution away from the learner: the lesson example used in its place, and a check of every AI reply.
// Pure functions, tested by scripts/check-coach.mjs.

/** The worked example of a lesson: from "Example:" up to "Common mistake:" (lib/path/lesson-set.ts writes them in this order) */
export function exampleIn(body: string): string | null {
  const parts = body.split(/\n{2,}/).map((p) => p.trim());
  const end = parts.findLastIndex((p) => p.startsWith("Common mistake:"));
  const before = end < 0 ? parts : parts.slice(0, end);
  const start = before.findLastIndex((p) => p.startsWith("Example:"));
  return start < 0 ? null : before.slice(start).join("\n\n").slice("Example:".length).trim() || null;
}

/** Cuts a reply that hit the token limit back to its last full sentence. "2." at the start of a line is a list number, not an end. */
export function fullSentences(text: string): string {
  const ends = [...text.matchAll(/(?<!(?:^|\n)[ \t]*\d+)[.!?\u0964]+["'\u201d\u2019)`]*(?=\s|$)/g)];
  const last = ends.at(-1);
  return last ? text.slice(0, last.index + last[0].length).trim() : "";
}

// ---- Numbers ----
/** Bangla digits count too. */
const digits = (s: string) => s.normalize("NFKC").replace(/[\u09e6-\u09ef]/g, (d) => String(d.charCodeAt(0) - 0x9e6));
/** 2,170 is one number. The 2 in E2 or $E$2 is part of an address, not a number. */
const NUMBER = /(?<![\p{L}\p{N}_]|\p{L}\$)(?:\d{1,3}(?:,\d{3})+(?!\d)|\d+)(?:\.\d+)?/gu;
const round = (n: number) => Math.round(n * 1e6) / 1e6;
const numbersIn = (s: string) => [...digits(s).matchAll(NUMBER)].map((m) => round(Number(m[0].replaceAll(",", ""))));
/** Also as a share: 0.55 and 55% are the same */
const holds = (set: Set<number>, n: number) => set.has(n) || (n < 1 && set.has(round(n * 100))) || (n < 100 && set.has(round(n / 100)));

/**
 * Takes out sentences with a number that is neither in the task nor from the learner: the model worked it out for them.
 * Up to 10 is left alone, as in "check 3 things". Null when too little is left, or no question where one is needed.
 */
export function withoutResults(reply: string, known: readonly string[], needsQuestion = true): string | null {
  const seen = known.join("\n");
  const open = new Set([...numbersIn(seen), ...numbersIn(seen.replaceAll(",", " "))]);
  const mine = (s: string) => numbersIn(s).some((n) => n > 10 && !holds(open, n));
  if (!mine(reply)) return reply;
  const left = reply.split(/(?<=[.!?\u0964]["'\u201d\u2019)]*)(\s+)/).reduce((out, part, i, all) => (i % 2 || mine(part) ? out : out + (out && all[i - 1]) + part), "").trim();
  return left.length >= 25 && (!needsQuestion || left.includes("?")) ? left : null;
}

// ---- Points in words ----
const COMMON = new Set("about after again answer because before check could every explain first gives learner means other point right shows since their there these thing think those using value which while would write wrote".split(" ").map((w) => w.slice(0, 5)));
/** The beginnings of the longer words, so that "matches" and "matching" are the same */
const stems = (s: string) => new Set((s.normalize("NFKC").toLowerCase().match(/\p{L}{5,}/gu) ?? []).map((w) => w.slice(0, 5)).filter((w) => !COMMON.has(w)));

/**
 * Takes out sentences that name a point of the checklist the learner has not come to: half or more of its words that are not in
 * `known`. Also a finished sentence in quotes that they can copy. Null when too little is left, or no question.
 */
export function withoutPoints(reply: string, checklist: readonly string[], known: readonly string[]): string | null {
  const seen = stems(known.join("\n"));
  const secrets = checklist.map((c) => [...stems(c)].filter((w) => !seen.has(w))).filter((s) => s.length);
  const all = plain(known.join("\n"));
  const readyMade = (s: string) => [...s.matchAll(/["\u201c]([^"\u201c\u201d]+)["\u201d]/g)].some(([, q]) => q.trim().split(/\s+/).length >= 5 && !all.includes(plain(q)));
  const tells = (s: string) => { const said = stems(s); return readyMade(s) || secrets.some((p) => p.filter((w) => said.has(w)).length * 2 >= p.length); };
  if (!tells(reply)) return reply;
  const left = reply.split(/(?<=[.!?\u0964]["'\u201d\u2019)]*)\s+/).filter((s) => !tells(s)).join(" ").trim();
  return left.length >= 25 && left.includes("?") && !tells(left) ? left : null;
}

/** Whether an explanation really uses the lesson's example: at least two of its numbers, or all when it has fewer */
export function usesExample(reply: string, example: string): boolean {
  const theirs = new Set(numbersIn(example)), said = new Set(numbersIn(reply));
  return [...theirs].filter((n) => said.has(n)).length >= Math.min(2, theirs.size);
}

// ---- Code ----
const codeIn = (s: string) => [...s.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
const plain = (s: string) => s.normalize("NFKC").toLowerCase().replace(/[\u201c\u201d\u2018\u2019']/g, '"').replace(/\s+/g, "").replace(/^=/, "");
/** Compared with and without dollar signs: $E$2 for E2 is still the solution, and E2 becoming $E$2 can be the very thing to find. */
const FORMS = [plain, (s: string) => plain(s).replaceAll("$", "")];
/** One cell or range says nothing yet, but $H$1 does. Numbers are checked on their own. */
const SMALL = /^(?:[a-z]{1,3}\d+(?::[a-z]{1,3}\d+)?|[\d.,%]+)$/;

/**
 * The first number or piece of code in `reply` that is in the saved solution but not in `known`: the texts the learner may see
 * and what they wrote themselves. It can't see a result that is also in the task, or one written in words.
 */
export function leakedSolution(reply: string, solution: string, known: readonly string[]): string | null {
  const seen = known.join("\n");
  const secret = new Set(numbersIn(solution));
  // "12, 60" in a table can also be written 12,60, so known numbers are read both ways.
  const open = new Set([...numbersIn(seen), ...numbersIn(seen.replaceAll(",", " "))]);
  const number = numbersIn(reply).find((n) => holds(secret, n) && !holds(open, n));
  if (number !== undefined) return String(number);

  const pieces = codeIn(solution).filter((c) => !SMALL.test(plain(c)));
  for (const form of FORMS) {
    const seenCode = form(seen), all = form(reply);
    const hidden = pieces.filter((c) => form(c).length >= 5 && !seenCode.includes(form(c)));
    // A part of the solution's code, or more than all of it
    const span = codeIn(reply).find((c) => !SMALL.test(plain(c)) && !seenCode.includes(form(c)) && (pieces.some((p) => form(p).includes(form(c))) || hidden.some((p) => form(c).includes(form(p)))));
    if (span) return span;
    // Models also write code without backticks. A piece that is only words could be ordinary text.
    const bare = hidden.find((c) => /[^\p{L}\s]/u.test(c) && all.includes(form(c)));
    if (bare) return bare;
  }
  return null;
}
