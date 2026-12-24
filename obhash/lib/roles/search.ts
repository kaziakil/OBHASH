// Pure search over role titles, so it can be tested without a database.
import { LOCAL_WORDS } from "./local-words.ts";

export interface Searchable { id: string; title: string; otherTitles: string[] }
export interface Hit { id: string; matchedTitle?: string }

/** Small letters without accents or signs. Letters of every language stay, so Bangla works too */
const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f\u200c\u200d]/g, "").replace(/[^\p{L}\p{M}\p{N}+#]+/gu, " ").trim();

const localWords = new Map(Object.entries(LOCAL_WORDS).map(([id, w]) => [id, { names: w.names.split(",").map((n) => ({ text: norm(n), shown: n.trim() })), about: norm(w.about ?? "") }]));

/** Words that say nothing about which job it is. Left out only when the whole text finds nothing */
const EXTRA_WORDS = new Set("a an and as at be for i in like love my of or people person someone that the to want who with work working job jobs become er kaj kori korte chai chakri hote কাজ চাকরি চাই করতে হতে".split(" "));

/** 0 exact, 1 starts with the text, 2 a word starts with it, 3 every typed word starts a word, or -1 for no match */
function level(text: string, q: string, tokens: string[]): number {
  if (text === q) return 0;
  if (text.startsWith(q)) return 1;
  if (text.includes(` ${q}`)) return 2;
  const words = text.split(" ");
  return tokens.length > 1 && tokens.every((t) => words.some((w) => w.startsWith(t))) ? 3 : -1;
}

/**
 * Title matches come before other-title matches: "nurse" also matches the other titles of a farm manager role
 * (from "nursery"), and that must never outrank the nursing roles.
 */
export function searchRoles(roles: Searchable[], query: string, limit = 20): Hit[] {
  const q = norm(query);
  if (!q) return [];
  const hits = find(roles, q, limit);
  if (hits.length) return hits;
  const short = q.split(" ").filter((t) => !EXTRA_WORDS.has(t)).join(" ") || q;
  const shortHits = short === q ? [] : find(roles, short, limit);
  if (shortHits.length) return shortHits;
  const fixed = fixSpelling(roles, short);
  return fixed ? find(roles, fixed, limit) : [];
}

const isUniversityTeacher = (title: string) => title.endsWith(", Postsecondary");

/**
 * Equal matches are sorted by title length, shortest first. "Except ..." only narrows a title, so it does not count.
 * University teachers come last: there is one for each subject, and they would hide the school teachers.
 */
const sortLength = (title: string) => norm(title.split(", Except ")[0]).length + (isUniversityTeacher(title) ? 1000 : 0);

/** One word, with or without the "s" at the end */
const singular = (word: string) => word.replace(/s$/, "");
const hasWord = (text: string, word: string) => text.split(" ").some((w) => singular(w) === singular(word));

/**
 * One broad word, such as "driver", is in many titles, and title length says nothing about which job people mean.
 * Jobs with local names come first, then the jobs with the most other titles that use the word: those are the common ones.
 * University teachers stay last, as above.
 */
const commonness = (r: Searchable, word: string) => isUniversityTeacher(r.title) ? -1 : (localWords.has(r.id) ? 1000 : 0) + r.otherTitles.filter((t) => hasWord(norm(t), word)).length;

function find(roles: Searchable[], q: string, limit: number): Hit[] {
  const tokens = q.split(" ");
  const scored: { hit: Hit; tier: number; common: number; len: number; title: string }[] = [];
  for (const r of roles) {
    const title = norm(r.title);
    let tier = level(title, q, tokens);
    let matchedTitle: string | undefined;
    let common = 0;
    // The whole word comes before words that only start with it: "engineer" is not "engineering"
    if (tier !== 0 && tokens.length === 1 && hasWord(title, q)) {
      tier = 0.5;
      common = commonness(r, q);
    }
    if (tier < 0) {
      let best = -1;
      for (const other of r.otherTitles) {
        const l = level(norm(other), q, tokens);
        if (l >= 0 && (best < 0 || l < best)) { best = l; matchedTitle = other; }
      }
      tier = best < 0 ? -1 : best + 4;
    }
    const local = localWords.get(r.id);
    if (local && tier !== 0) {
      for (const { text, shown } of local.names) {
        const l = level(text, q, tokens);
        // The full local name counts as much as the full title. Part of one counts as part of another title.
        const t = l <= 0 ? l : l + 4;
        if (t >= 0 && (tier < 0 || t < tier)) { tier = t; matchedTitle = shown; }
      }
      if (tier < 0) {
        const about = local.about.split(" ");
        if (tokens.every((t) => about.some((w) => w.startsWith(t)))) tier = 8;
      }
    }
    if (tier >= 0) scored.push({ hit: { id: r.id, matchedTitle }, tier, common, len: sortLength(r.title), title: r.title });
  }
  return scored
    .sort((a, b) => a.tier - b.tier || b.common - a.common || a.len - b.len || a.title.localeCompare(b.title))
    .slice(0, limit)
    .map((s) => s.hit);
}

/* ---------- Spelling, only for a search that found nothing ---------- */

/** Letters to add, remove, change or swap with their neighbour to turn one word into the other */
function distance(a: string, b: string): number {
  let before: number[] = [], last = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + Number(a[i - 1] !== b[j - 1]));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1);
    }
    [before, last] = [last, row];
  }
  return last[b.length];
}

/** How many letters two words share from the start */
function sameStart(a: string, b: string): number {
  let n = 0;
  while (n < a.length && a[n] === b[n]) n++;
  return n;
}

/** How many roles use each word */
function wordCounts(roles: Searchable[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const r of roles) {
    for (const w of new Set(norm([r.title, ...r.otherTitles, LOCAL_WORDS[r.id]?.names ?? "", LOCAL_WORDS[r.id]?.about ?? ""].join(" ")).split(" "))) counts.set(w, (counts.get(w) ?? 0) + 1);
  }
  return counts;
}

/**
 * The text with each unknown word replaced by the closest word in our titles, or null when there is nothing to fix.
 * The shorter the word, the fewer changes are allowed: one change to a short word often gives a different real word.
 */
function fixSpelling(roles: Searchable[], q: string): string | null {
  const counts = wordCounts(roles);
  const words = [...counts.keys()];
  const fixed = q.split(" ").map((t) => {
    if (t.length < 4 || words.some((w) => w.startsWith(t))) return t;
    const allowed = t.length < 7 ? 1 : 2;
    let best = "", bestDistance = allowed + 1;
    for (const w of words) {
      if (Math.abs(w.length - t.length) > allowed) continue;
      const d = distance(t, w);
      // A tie goes to the word that starts the same way ("softwer" is "software", not "sorter"), then to the one more roles use.
      const start = sameStart(t, w) - sameStart(t, best);
      if (d < bestDistance || (d === bestDistance && d <= allowed && (start > 0 || (start === 0 && counts.get(w)! > counts.get(best)!)))) [best, bestDistance] = [w, d];
    }
    return best || t;
  }).join(" ");
  return fixed === q ? null : fixed;
}
