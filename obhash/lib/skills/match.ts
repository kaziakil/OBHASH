import type { Skill } from "@/store/types";

// Finds the skill a person means by a name they wrote ("React.js", "AWS EC2", "Postgres").
// Only whole names match, so "Canvas" is never "Canva" and "C" is never "CSS".

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9+#]/g, "");

export type SkillIndex = ReadonlyMap<string, Skill>;

export function buildSkillIndex(skills: Skill[]): SkillIndex {
  const index = new Map<string, Skill>();
  // Real names first: another skill's alias never takes over a skill's own name.
  for (const s of skills) index.set(norm(s.name), s);
  for (const s of skills) for (const a of [s.id, ...(s.aliases ?? [])]) if (!index.has(norm(a))) index.set(norm(a), s);
  return index;
}

export function matchSkill(index: SkillIndex, text: string): Skill | null {
  return index.get(norm(text)) ?? null;
}

/** The skills behind a list of names, each once, with the first name it was found under. */
export function matchSkills(index: SkillIndex, names: string[]): { skill: Skill; name: string }[] {
  const out = new Map<string, { skill: Skill; name: string }>();
  for (const name of names) {
    const skill = matchSkill(index, name);
    if (skill && !out.has(skill.id)) out.set(skill.id, { skill, name });
  }
  return [...out.values()];
}

/* ---------- Search and "closest to this text" ---------- */

const SMALL = new Set("a an and at by for from in into is of on or other others such that the their them to use used using with work working years year skills experience".split(" "));
/** A rough word root, so "welding", "welder" and "weld" count as the same word. */
const root = (w: string) => (w.length > 4 ? w.replace(/(ings?|ers?|ors?|ists?|ions?|ed|es|s|e|y)$/, "") : w);
const roots = (text: string) => (text.toLowerCase().match(/[a-z0-9+#]+/g) ?? []).filter((w) => !SMALL.has(w)).map(root);

/** Job words people type that bring up a whole industry. Keys are the industry names in scripts/onet-skills.mjs. */
const JOB_WORDS: Record<string, string> = {
  "Healthcare": "nurse nursing doctor medical medicine hospital clinic pharmacy pharmacist dentist therapist", "Healthcare support": "nurse nursing caregiver hospital medical assistant",
  "Construction": "construction builder mason carpenter carpentry electrician plumber plumbing painter welder", "Installation and repair": "mechanic technician electrician repair maintenance",
  "Production": "factory manufacturing garments tailor tailoring welder machine operator", "Food and hospitality": "chef cook kitchen restaurant hotel waiter waitress bakery barista",
  "Education": "teacher teaching tutor school trainer", "Transport": "driver driving delivery truck pilot logistics warehouse", "Farming and forestry": "farmer farming agriculture fishing",
  "Sales": "sales salesperson shop retail cashier", "Office": "office clerk secretary receptionist administration assistant data entry", "Business and finance": "accountant accounting finance banking hr recruitment audit",
  "Legal": "lawyer legal law advocate", "Security and safety": "security guard police fire", "Cleaning and grounds": "cleaner cleaning gardener housekeeping", "Personal care": "beauty salon barber childcare fitness tourism",
  "Arts and media": "designer design photography video journalist writer music", "Social services": "social worker counsellor counselor ngo", "Engineering": "engineer engineering drafting", "Science": "scientist research laboratory lab",
  "Management": "manager management supervisor", "IT and data": "software developer programmer it network",
};

/** Skills for what someone typed: names that start with it first, then names that contain it, then the industry of a job word. */
export function searchSkills(skills: Skill[], text: string): Skill[] {
  const q = text.trim().toLowerCase();
  if (!q) return skills;
  const words = q.split(/\s+/);
  const rank = (s: Skill) => {
    const name = s.name.toLowerCase();
    const others = (s.aliases ?? []).map((a) => a.toLowerCase());
    if (name === q || others.includes(q)) return 0;
    if (name.startsWith(q) || others.some((a) => a.startsWith(q))) return 1;
    if (name.split(/[^a-z0-9+#]+/).some((w) => w.startsWith(q))) return 2;
    if (q.length < 3) return 6; // one or two letters inside a word say nothing
    const all = [name, ...others, (s.industry ?? "").toLowerCase()].join(" ");
    if (words.every((w) => all.includes(w))) return 3;
    // "nursing" finds "nurses", "welding" finds "Weld metal components"
    if (words.every((w) => w.length > 3 && all.includes(root(w)))) return 4;
    return (JOB_WORDS[s.industry ?? ""] ?? "").split(" ").some((w) => w.startsWith(q)) ? 5 : 6;
  };
  return skills.map((s) => ({ s, r: rank(s) })).filter((x) => x.r < 6).sort((a, b) => a.r - b.r).map((x) => x.s);
}

/** How much of `words` is really in `text`, 0 to 1. Used to check that a quote comes from the CV. */
export function shareOfWords(words: string, text: string): number {
  const want = roots(words);
  const have = new Set(roots(text));
  return want.length ? want.filter((w) => have.has(w)).length / want.length : 0;
}

/**
 * The skills whose names share the most (and the rarest) words with a text. A short list to choose from.
 * With `minShare`, only close fits: that share of the name, two words or the whole name, and no other industry's skills.
 */
export function closestSkills(skills: Skill[], text: string, max: number, minShare = 0): Skill[] {
  const inText = new Set(roots(text));
  const jobWords = new Set(text.toLowerCase().match(/[a-z]+/g) ?? []);
  // Job words in the text ("nurse", "chef") favour that industry's skills and hold back other industries' ones.
  const here = new Set(Object.keys(JOB_WORDS).filter((k) => JOB_WORDS[k].split(" ").some((w) => jobWords.has(w))));
  const fit = (s: Skill) => (!s.industry || !here.size ? 1 : here.has(s.industry) ? 1.6 : 0.6);
  const words = skills.map((s) => [...new Set(roots(s.name))]);
  const count = new Map<string, number>();
  for (const list of words) for (const w of list) count.set(w, (count.get(w) ?? 0) + 1);
  return skills
    .map((s, i) => {
      const weight = (w: string) => Math.log(1 + skills.length / (count.get(w) ?? 1));
      const total = words[i].reduce((n, w) => n + weight(w), 0);
      const inBoth = words[i].filter((w) => inText.has(w));
      const hit = inBoth.reduce((n, w) => n + weight(w), 0);
      return { s, words: inBoth.length, share: total ? hit / total : 0, score: total ? hit * (hit / total) * fit(s) : 0 };
    })
    .filter((x) => x.score > 0 && (!minShare || (x.share >= minShare && (x.words > 1 || x.share === 1) && fit(x.s) >= 1))).sort((a, b) => b.score - a.score).slice(0, max).map((x) => x.s);
}
