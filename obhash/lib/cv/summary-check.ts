// Checks a CV summary written by AI against the learner's saved facts, and writes one without AI.
// Try changes with `npm run check:cv-summary`. No "@/" imports except types, so that script can load this file.
import type { Skill } from "@/store/types";

export type CvFacts = {
  role: string | null;
  jobs: { title: string; years: string }[];
  /** Degrees from the CV, or the education level from the profile */
  education: string[];
  /** `score`: an OBHASH test result of 60 or more */
  skills: { name: string; score?: number }[];
  projects: { title: string; summary: string }[];
};
export type Tone = "plain" | "confident";
export type SummaryProblem = "shape" | "claim" | "number" | "skill";

/** A lower test score is left off the CV */
export const SHOWN_SCORE = 60;
export const MAX_PROJECTS = 10;
const MAX_WORDS = 80;

/** "2021 – 2023", or one of them when they are the same or one is missing */
export const yearsText = (start: string, end: string) => [...new Set([start.trim(), end.trim()])].filter(Boolean).join(" – ");

/** The entries with these indexes, or all of them when a browser tab from before this existed sends none */
export const tickedOf = <T>(list: T[], indexes?: number[]): T[] => (indexes ? list.filter((_, i) => indexes.includes(i)) : list);

/** The CV reader keeps this much of a job text (app/api/cv/route.ts) */
const JOB_TEXT_MAX = 200;
/** A saved job text for the page. An older reader stopped at exactly the limit, often inside a word: that part goes, and "…" shows that text is missing. */
export function wholeWords(text: string): string {
  if (text.length !== JOB_TEXT_MAX || /[.!?।…]["'”’)\]]*$/u.test(text)) return text;
  return `${text.replace(/\s+\S*$/, "").replace(/[\s,;:(–-]+$/, "")}…`;
}

/** Something to write about. A target role alone is a wish, not a fact about the learner. */
export const hasFacts = (f: CvFacts) => f.jobs.length + f.education.length + f.skills.length + f.projects.length > 0;

/** Every fact as plain text, without our own labels: a label must never support a claim. */
const values = (f: CvFacts): string[] => [
  f.role ?? "", ...f.jobs.flatMap((j) => [j.title, j.years]), ...f.education,
  ...f.skills.flatMap((s) => [s.name, s.score === undefined ? "" : `${s.score}%`]),
  ...f.projects.flatMap((p) => [p.title, p.summary]),
].filter(Boolean);

/* ---------- Skills ---------- */

const WORD = /\.?[\p{L}\p{N}][\p{L}\p{N}+#]*(?:\.[\p{L}\p{N}][\p{L}\p{N}+#]*)*/gu;
const wordsOf = (s: string): string[] => s.match(WORD) ?? [];
const key = (words: string[]) => words.join(" ").toLowerCase();
const MAX_NAME_WORDS = 6;
/** Skill names that are ordinary words when they have no capital letter: "go", "access to", "excel at" */
const EVERYDAY = new Set("go access excel react swift rust unity rest zoom slack spark bash edge chef puppet word teams".split(" "));

/** Every name and alias in our list, by its words */
export function skillNames(skills: Pick<Skill, "id" | "name" | "aliases">[]): Map<string, string> {
  const names = new Map<string, string>();
  for (const s of skills) for (const n of [s.name, ...(s.aliases ?? [])]) if (!names.has(key(wordsOf(n)))) names.set(key(wordsOf(n)), s.id);
  return names;
}

/** The skills named in a text, longest name first, so "SQL Server" is not "SQL". Stricter than skillsInText(): ordinary words count too. */
function skillsNamed(names: Map<string, string>, text: string): { id: string; words: string }[] {
  const found: { id: string; words: string }[] = [];
  for (const part of text.split(/[,;:!?|•\n]|\.(?=\s|$)/)) {
    const words = wordsOf(part);
    for (let i = 0; i < words.length; i++) {
      for (let n = Math.min(MAX_NAME_WORDS, words.length - i); n > 0; n--) {
        const id = names.get(key(words.slice(i, i + n)));
        if (!id || (n === 1 && EVERYDAY.has(words[i]))) continue;
        found.push({ id, words: key(words.slice(i, i + n)) });
        i += n - 1;
        break;
      }
    }
  }
  return found;
}

/* ---------- Numbers ---------- */

const UNITS = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const TENS = "twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
/** Words that claim an amount. They count only when the facts use the same one. */
const AMOUNT = /\b(dozens?|hundreds?|thousands?|millions?|billions?|decades?|doubled?|tripled?|halved|half|twice|several years|many years|numerous|countless)\b/g;

/** "12", "1,200" and "twelve" as the same number. "80 percent" and "80%" are "80%". */
function numbersIn(text: string): Set<string> {
  const out = new Set<string>();
  const t = text.toLowerCase().replace(/[\u09e6-\u09ef]/g, (d) => String(d.charCodeAt(0) - 0x09e6)).replace(/\s*(?:per ?cent|%)/g, "% ");
  for (const m of t.matchAll(/(\d+(?:,\d{3})*(?:\.\d+)?)(%?)/g)) out.add(String(Number(m[1].replace(/,/g, ""))) + m[2]);
  const words = t.match(/[a-z]+%?|[^a-z\s-]+/g) ?? [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i].replace("%", "");
    const tens = TENS.indexOf(w);
    const unit = UNITS.indexOf(tens < 0 ? w : (words[i + 1] ?? "").replace("%", ""));
    if (tens < 0 && unit < 0) continue;
    const both = tens >= 0 && unit > 0 && unit < 10;
    const value = tens < 0 ? unit : (tens + 2) * 10 + (both ? unit : 0);
    if (both) i++;
    // "One" is mostly not a number: "one of", "one place"
    if (w === "one" && !/^(year|month|week|project|job|role|internship|degree|certificate|language)$/.test(words[i + 1] ?? "")) continue;
    out.add(value + (words[i].endsWith("%") ? "%" : ""));
  }
  for (const m of t.matchAll(AMOUNT)) out.add(m[1]);
  return out;
}

/* ---------- Claims ---------- */

/** Words that say more than a saved skill does. Allowed only when the learner's own facts use the same word. */
const STRONG = /\b(ai|expert|expertise|certifi\w+|licen[cs]ed|accredited|proven|guarantee\w*|award\w*|senior|lead|leads|led|leading|leader|managed|manager|fluent\w*|native|mastered|mastery|masterful|proficien\w+|advanced|extensive\w*|seasoned|veteran|highly|exceptional\w*|outstanding|best|top|world.class|specialist|specialised|specialized|experienced|successful\w*|qualified|professional\w*)\b/g;
/** Never on a CV made here: our tests are taken without a person watching, and AI checks the written answers */
const NEVER = /\bverif\w+|\bvalidated\b|\bas an? (language model|assistant)\b/;
/** Kinds of degree, and what in the facts can support each */
const DEGREES: [claim: RegExp, support: RegExp][] = [
  [/\b(bachelor\w*|undergraduate|b\.?sc|bba|b\.?a|b\.?eng|b\.?tech|b\.?com)\b/, /\bbachelor|\bundergraduate|\bhonou?rs|\bb\.?\s?(sc|a|ba|s|eng|e|tech|com|ed|arch|pharm)\b|\bmbbs\b|\bllb\b/],
  [/\bmaster['’]?s\b|\b(m\.?sc|mba|m\.?a|postgraduate)\b/, /\bmaster|\bpostgraduate|\bm\.?\s?(sc|a|ba|s|eng|tech|com|ed|phil|ph)\b/],
  [/\b(ph\.?d|doctorate|doctoral)\b/, /\bph\.?\s?d\b|\bdoctora/],
  [/\bdiploma\b/, /\bdiploma\b/],
];

/** Words that make the target job a wish */
const WISH = /\b(aspir\w+|seek\w*|aim\w*|look\w* (for|to)|target\w*|goal|toward\w*|interested|hop\w+|want\w*|available|ready|keen|eager|pursu\w+|prepar\w+|becom\w+|future|appl(y|ying)|move into|start\w* (as|a career))\b/;
/** The job they want, told as one they have: "Registered Nurse with a diploma" for a care assistant */
function claimsTheJob(said: string, facts: CvFacts): boolean {
  const role = facts.role?.trim().toLowerCase();
  if (!role || [...facts.jobs.map((j) => j.title), ...facts.projects.flatMap((p) => [p.title, p.summary])].some((t) => t.toLowerCase().includes(role))) return false;
  return said.split(/[.!?]+(?=\s|$)/).some((s) => ` ${key(wordsOf(s))} `.includes(` ${key(wordsOf(role))} `) && !WISH.test(s));
}

function falseClaim(reply: string, facts: CvFacts): boolean {
  const said = reply.toLowerCase();
  const known = values(facts).join("\n").toLowerCase();
  if (NEVER.test(said) || claimsTheJob(said, facts)) return true;
  for (const [word] of said.matchAll(STRONG)) if (!known.split(/[^\p{L}]+/u).includes(word)) return true;
  const school = facts.education.join("\n").toLowerCase();
  if (DEGREES.some(([claim, support]) => claim.test(said) && !support.test(school))) return true;
  if (/\b(graduate|graduated|degree)\b/.test(said) && !DEGREES.some(([, support]) => support.test(school))) return true;
  return !facts.jobs.length && /\b(work|working|job|industry|career) (experience|history|background)\b|\byears? of\b|\b(worked|employed) (as|in|for|at)\b|\bcurrently work/.test(said);
}

/* ---------- The check ---------- */

/** The reply without quotes around it and extra spaces */
export const tidy = (reply: string) => reply.replace(/[ \t]+/g, " ").trim().replace(/^["“]([\s\S]*)["”]$/u, "$1").trim();

/** The free models write "Proficient in" even when told not to. "Skilled in" claims no level, so the reply can stay. */
export const milder = (reply: string) => reply.replace(/\b(?:(?:highly|very) )?(?:proficient|experienced|well-versed) (?:in|with)\b/gi, (m) => (/^[A-Z]/.test(m) ? "Skilled in" : "skilled in"));

function badShape(s: string): boolean {
  const count = s.split(/\s+/).filter(Boolean).length;
  return count < 5 || count > MAX_WORDS || /[\n[\]{}<>*_`#]|\s[-•]\s|^[-•]|^\d+[.)]\s/.test(s.replace(/\b[CF]#/g, ""))
    || /https?:|www\.|\S@\S|\b[a-z0-9-]+\.(com|org|net|io|dev)\b/i.test(s) || /^(sure|here\b|summary\s*:|okay)/i.test(s) || !/[.!?]$/.test(s);
}

/** Why a reply can't be shown, or null when it passes. It can't catch every wrong claim, so the learner reads it too. */
export function summaryProblem(reply: string, facts: CvFacts, names: Map<string, string>): SummaryProblem | null {
  if (badShape(reply)) return "shape";
  if (falseClaim(reply, facts)) return "claim";
  const all = values(facts);
  const known = numbersIn(all.join("\n"));
  // "80" may leave out the % sign, but "80%" needs it in the facts.
  for (const n of numbersIn(reply)) if (!known.has(n) && !known.has(`${n}%`)) return "number";
  const have = new Set(all.flatMap((v) => skillsNamed(names, v)).map((s) => s.id));
  const text = all.map((v) => ` ${key(wordsOf(v))} `);
  for (const s of skillsNamed(names, reply)) if (!have.has(s.id) && !text.some((t) => t.includes(` ${s.words} `))) return "skill";
  return null;
}

/* ---------- Without AI ---------- */

const list = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`);
const cut = (s: string) => (s.length > 100 ? `${s.slice(0, 99).trimEnd()}…` : s);
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** The first sentence: the role and up to 3 skills, tested ones first */
export function openingLine(f: CvFacts): string {
  const skills = [...f.skills].sort((a, b) => (b.score ?? 0) - (a.score ?? 0)).slice(0, 3).map((s) => s.name);
  const role = f.role && (f.jobs.some((j) => same(j.title, f.role!)) ? f.role : `Aspiring ${f.role}`);
  if (!skills.length) return role ? `${role}.` : "";
  return role ? `${role} with skills in ${list(skills)}.` : `Skills in ${list(skills)}.`;
}

/** A summary made by code from the same facts */
export function plainSummary(f: CvFacts, tone: Tone): string {
  const tested = f.skills.filter((s) => s.score !== undefined).sort((a, b) => b.score! - a.score!)[0];
  return [
    openingLine(f),
    f.jobs.length && `Work experience: ${list(f.jobs.slice(0, 2).map((j) => cut(j.title) + (j.years ? ` (${j.years})` : "")))}.`,
    f.education.length && `Education: ${cut(f.education[0])}.`,
    f.projects.length && `Projects: ${list(f.projects.slice(0, 2).map((p) => cut(p.title)))}.`,
    tone === "confident" && tested && `Scored ${tested.score}% for ${tested.name} in an OBHASH test.`,
  ].filter(Boolean).join(" ").replace(/([.!?…])\.(?=\s|$)/g, "$1");
}
