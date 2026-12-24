import "server-only";
import { db } from "@/lib/prisma";

// Which skills AI may write lessons for. A wrong lesson about medicine or electrical work can hurt someone, so those
// skills are held back, and so are the few work skills without a kind of job (first aid and cranes are among them). This is a first rule, not a safety review (docs/planning/static-features/01-learning-path.md).

/** Kinds of job whose work skills are held back (Skill.industry) */
const HELD_INDUSTRIES: ReadonlySet<string> = new Set([
  "Healthcare", "Healthcare support", "Construction", "Installation and repair", "Production", "Transport",
  "Security and safety", "Legal", "Farming and forestry", "Social services",
]);
/** Knowledge areas that are held back (Skill.name) */
const HELD_KNOWLEDGE: ReadonlySet<string> = new Set([
  "Medicine and Dentistry", "Therapy and Counseling", "Law and Government", "Public Safety and Security",
  "Building and Construction", "Mechanical", "Chemistry",
]);
/** With fewer skills than this that AI may teach, a role gets no path */
const MIN_ALLOWED = 3;

export type SkillFacts = { name: string; kind: string; industry: string | null };

export const mayTeach = (s: SkillFacts): boolean =>
  s.kind === "work" ? !!s.industry && !HELD_INDUSTRIES.has(s.industry) : s.kind !== "knowledge" || !HELD_KNOWLEDGE.has(s.name);

export const opensPath = (skills: SkillFacts[]): boolean => skills.filter(mayTeach).length >= MIN_ALLOWED;

/** Whether this role has a learning path */
export async function roleHasPath(roleId: string): Promise<boolean> {
  const rows = await db().roleSkill.findMany({ where: { roleId }, select: { skill: { select: { name: true, kind: true, industry: true } } } });
  return opensPath(rows.map((r) => r.skill));
}
