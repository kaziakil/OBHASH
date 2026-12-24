import "server-only";
import { db } from "@/lib/prisma";

// Writing and checking a new role's test takes about 20 requests to Nemotron, and all learners share 5 a minute. So one learner can be the
// first to ask for only a few roles a day. A role whose writing has started, by anyone, is open to everybody.

export const NEW_ROLES_A_DAY = 3;
const DAY_MS = 24 * 3_600_000;
export const NEW_ROLES_MESSAGE = `You can start new tests for ${NEW_ROLES_A_DAY} roles a day, and you have reached that. Choose a role you started before, or try this one again tomorrow.`;

/** Whether this learner may start writing for a role nobody has asked for yet. Counts it when they may. */
export async function mayStartRole(learnerId: string, roleId: string): Promise<boolean> {
  return db().$transaction(async (tx) => {
    // Two tabs at once must not both take the last place.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"role-start:" + learnerId}))`;
    const since = new Date(Date.now() - DAY_MS);
    const recent = await tx.roleStart.findMany({ where: { learnerId, startedAt: { gt: since } }, select: { roleId: true } });
    if (recent.some((r) => r.roleId === roleId)) return true;
    if (recent.length >= NEW_ROLES_A_DAY) return false;
    // Older starts no longer count, so they are not kept.
    await tx.roleStart.deleteMany({ where: { learnerId, startedAt: { lte: since } } });
    await tx.roleStart.create({ data: { learnerId, roleId } });
    return true;
  });
}
