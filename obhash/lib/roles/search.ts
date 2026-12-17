// Pure search over role titles, so it can be tested without a database.

export interface Searchable { id: string; title: string; otherTitles: string[] }
export interface Hit { id: string; matchedTitle?: string }

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9+#]+/g, " ").trim();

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
  const tokens = q.split(" ");
  const scored: { hit: Hit; tier: number; len: number; title: string }[] = [];
  for (const r of roles) {
    const title = norm(r.title);
    let tier = level(title, q, tokens);
    let matchedTitle: string | undefined;
    if (tier < 0) {
      let best = -1;
      for (const other of r.otherTitles) {
        const l = level(norm(other), q, tokens);
        if (l >= 0 && (best < 0 || l < best)) { best = l; matchedTitle = other; }
      }
      tier = best < 0 ? -1 : best + 4;
    }
    if (tier >= 0) scored.push({ hit: { id: r.id, matchedTitle }, tier, len: title.length, title: r.title });
  }
  return scored
    .sort((a, b) => a.tier - b.tier || a.len - b.len || a.title.localeCompare(b.title))
    .slice(0, limit)
    .map((s) => s.hit);
}
