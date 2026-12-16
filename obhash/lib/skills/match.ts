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
