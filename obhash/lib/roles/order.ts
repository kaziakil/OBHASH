import type { RoleSkill } from "@/store/types";

/**
 * A role's skills in the learner's own order. Ids that are no longer on the role are ignored,
 * and skills added since the order was saved go at the end in the role's default order.
 */
export function applySkillOrder<T extends Pick<RoleSkill, "skillId">>(skills: T[], order: string[] | undefined): T[] {
  if (!order?.length) return skills;
  const byId = new Map(skills.map((s) => [s.skillId, s]));
  const mine = [...new Set(order)].flatMap((id) => byId.get(id) ?? []);
  const seen = new Set(mine.map((s) => s.skillId));
  return [...mine, ...skills.filter((s) => !seen.has(s.skillId))];
}

/** Moves one skill a step up or down. Returns the new order of skill ids. */
export function moveSkill(ids: string[], skillId: string, by: -1 | 1): string[] {
  const i = ids.indexOf(skillId);
  const j = i + by;
  if (i < 0 || j < 0 || j >= ids.length) return ids;
  const next = [...ids];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}
