import "server-only";
import { cacheLife } from "next/cache";
import { opensPath } from "@/lib/path/allowed";
import { db } from "@/lib/prisma";
import { hasTest, IMPORTANCE_WEIGHT, MAIN_ROLE_IDS, shownTitle } from "@/lib/roles/shared";
import { rolesByMeaning } from "@/lib/roles/meaning";
import { MEANING_SEARCH_OPEN } from "@/lib/roles/meaning-text";
import { searchRoles } from "@/lib/roles/search";
import type { Importance, Role, RoleDetail, RoleSkill } from "@/store/types";

/** Everything search and "closest roles" need, read once and kept for an hour. Roles only change when the seed runs. */
async function catalogue() {
  "use cache";
  cacheLife("hours");
  const [roles, skills] = await Promise.all([
    db().role.findMany({ select: { id: true, title: true, description: true, otherTitles: true } }),
    db().roleSkill.findMany({ select: { roleId: true, skillId: true, importance: true }, orderBy: { position: "asc" } }),
  ]);
  if (!roles.length) throw new Error("The Role table is empty. Run `npm run db:seed`."); // an error is not cached
  const skillsByRole = new Map<string, { skillId: string; importance: Importance }[]>();
  for (const s of skills) {
    const list = skillsByRole.get(s.roleId) ?? [];
    list.push({ skillId: s.skillId, importance: s.importance as Importance });
    skillsByRole.set(s.roleId, list);
  }
  return { roles, skillsByRole };
}

const summary = (r: { id: string; title: string; description: string }, matchedTitle?: string): Role => ({
  id: r.id, title: shownTitle(r.title), description: r.description, hasTest: hasTest(r.id), ...(matchedTitle && { matchedTitle }),
});

/** Up to 20 roles for the text, or the main roles when there is none */
export async function findRoles(query: string): Promise<Role[]> {
  const { roles } = await catalogue();
  const byId = new Map(roles.map((r) => [r.id, r]));
  if (!query.trim()) return MAIN_ROLE_IDS.flatMap((id) => byId.get(id) ?? []).map((r) => summary(r));
  const found = searchRoles(roles, query).flatMap((h) => {
    const r = byId.get(h.id);
    return r ? [summary(r, h.matchedTitle)] : [];
  });
  if (found.length || !MEANING_SEARCH_OPEN) return found;
  return (await rolesByMeaning(query)).flatMap((id) => {
    const r = byId.get(id);
    return r ? [{ ...summary(r), byMeaning: true }] : [];
  });
}

export async function getRoleDetail(id: string): Promise<RoleDetail | null> {
  const r = await db().role.findUnique({ where: { id }, include: { skills: { orderBy: { position: "asc" }, include: { skill: { select: { name: true, kind: true, industry: true } } } } } });
  if (!r) return null;
  const skills: RoleSkill[] = r.skills.map((s) => ({ roleId: r.id, skillId: s.skillId, importance: s.importance as Importance, label: s.label, position: s.position }));
  return { ...summary(r), onetCode: r.onetId, tasks: r.tasks, skills, hasPath: opensPath(r.skills.map((s) => s.skill)) };
}

/** The roles whose skills the learner already has most of, counting core skills more. Roles with no shared skill are left out. */
export async function closestRoles(skillIds: string[], exclude?: string, limit = 3): Promise<Role[]> {
  const have = new Set(skillIds);
  const { roles, skillsByRole } = await catalogue();
  const ranked = roles
    .filter((r) => r.id !== exclude)
    .map((r) => {
      const list = skillsByRole.get(r.id) ?? [];
      const total = list.reduce((n, s) => n + IMPORTANCE_WEIGHT[s.importance], 0);
      const got = list.filter((s) => have.has(s.skillId));
      const score = total ? got.reduce((n, s) => n + IMPORTANCE_WEIGHT[s.importance], 0) / total : 0;
      return { r, score, shared: got.length };
    })
    .filter((x) => x.shared > 0)
    .sort((a, b) => b.score - a.score || Number(hasTest(b.r.id)) - Number(hasTest(a.r.id)) || a.r.title.localeCompare(b.r.title));
  return ranked.slice(0, limit).map((x) => summary(x.r));
}
