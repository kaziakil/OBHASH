type Skill = { skillId: string; evidence: string; confidence: string };

/** The list on the page after the saved skills changed from `before` to `now` elsewhere. Edits on the page that are not saved yet stay. */
export function mergeSkills<T extends Skill>(list: T[], before: T[], now: T[]): T[] {
  const old = new Map(before.map((s) => [s.skillId, s])), saved = new Map(now.map((s) => [s.skillId, s]));
  const changed = (s: T) => { const o = old.get(s.skillId); return !o || o.evidence !== s.evidence || o.confidence !== s.confidence; };
  const kept = list
    .filter((s) => !old.has(s.skillId) || saved.has(s.skillId))
    .map((s) => { const n = saved.get(s.skillId); return n && changed(n) ? n : s; });
  const shown = new Set(kept.map((s) => s.skillId));
  return [...kept, ...now.filter((s) => !old.has(s.skillId) && !shown.has(s.skillId))];
}
