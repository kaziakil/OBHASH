import "server-only";
import { type AdminOverview } from "@/lib/admin/shared";
import { db } from "@/lib/prisma";
import { OTHER_ROLE_ID, shownTitle } from "@/lib/roles/shared";

const DAY = 86_400_000;
/** A role is shown in the top list only from this many learners */
const MIN_LEARNERS = 10;
const TOP = 10;

/** The numbers on the admin's first page. Each count is one query, all run together. */
export async function overview(now = new Date()): Promise<AdminOverview> {
  const weekAgo = new Date(now.getTime() - 7 * DAY), dayAgo = new Date(now.getTime() - DAY);
  const [learners, newLearners, closed, blocked, testsWeek, messagesWaiting, failedAi, byRole] = await Promise.all([
    db().learnerProfile.count(),
    db().learnerProfile.count({ where: { createdAt: { gte: weekAgo } } }),
    db().learnerProfile.count({ where: { blockedAt: null, deletionRequestedAt: { not: null } } }),
    db().learnerProfile.count({ where: { blockedAt: { not: null } } }),
    db().testResult.count({ where: { takenAt: { gte: weekAgo } } }),
    db().contactMessage.count({ where: { handledAt: null } }),
    db().aiRequestLog.count({ where: { status: "error", createdAt: { gte: dayAgo } } }),
    db().learnerProfile.groupBy({ by: ["targetRoleId"], where: { targetRoleId: { not: null } }, _count: { _all: true } }),
  ]);
  const groups = byRole
    .filter((g) => g.targetRoleId && g.targetRoleId !== OTHER_ROLE_ID && g._count._all >= MIN_LEARNERS)
    .sort((a, b) => b._count._all - a._count._all)
    .slice(0, TOP);
  const titles = groups.length
    ? await db().role.findMany({ where: { id: { in: groups.map((g) => g.targetRoleId as string) } }, select: { id: true, title: true } })
    : [];
  const titleOf = new Map(titles.map((r) => [r.id, shownTitle(r.title)]));
  return {
    learners, newLearners, closed, blocked, testsWeek, messagesWaiting, failedAi,
    topRoles: groups.map((g) => ({ id: g.targetRoleId as string, title: titleOf.get(g.targetRoleId as string) ?? (g.targetRoleId as string), learners: g._count._all })),
  };
}
