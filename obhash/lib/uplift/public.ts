import "server-only";
import { db } from "@/lib/prisma";
import { shownTitle } from "@/lib/roles/shared";
import { publicResult, SHARING_OPEN, type PublicResult } from "@/lib/uplift/shared";
import type { UpliftTest } from "@/store/types";

/**
 * A shared result by its link id, for anyone. Null for a wrong, stopped or closed-account link alike, so nobody can
 * learn that a link once worked. Reads only what the page shows: no learner id, email, CV, answers or readiness.
 */
export async function readPublicResult(publicId: string): Promise<PublicResult | null> {
  if (!SHARING_OPEN || !/^[\w-]{22}$/.test(publicId)) return null;
  const r = await db().upliftReport.findFirst({
    where: { publicId, learner: { deletionRequestedAt: null, blockedAt: null } },
    select: { roleId: true, before: true, after: true, displayName: true },
  });
  if (!r) return null;
  const tests = { before: r.before as unknown as UpliftTest, after: r.after as unknown as UpliftTest };
  const ids = [...new Set([...Object.keys(tests.before.bySkill), ...Object.keys(tests.after.bySkill)])];
  const [role, skills] = await Promise.all([
    db().role.findUnique({ where: { id: r.roleId }, select: { title: true } }),
    db().skill.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } }),
  ]);
  return publicResult(tests, r.displayName, role ? shownTitle(role.title) : "Target role", skills);
}
