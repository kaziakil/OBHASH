import "server-only";
import { hasOpenTest } from "@/lib/assessment/session";
import { CALLS_A_MINUTE, KEEP_CALLS_DAYS, UNUSED_DAYS, type AgentConnections, type CallResult, type Permission } from "@/lib/agent/shared";
import { db } from "@/lib/prisma";
import { lockProfile } from "@/lib/profile/server";

const DAY_MS = 24 * 3_600_000;

/** Agent access is off unless AGENT_ACCESS is "on" */
export const agentAccessOpen = (): boolean => process.env.AGENT_ACCESS === "on";

/** Who a verified token belongs to. Both values come from the token's signed content and never from what an app sends. */
export type TokenOwner = { authUserId: string; clientId: string | undefined };
/** Only admit() makes one, so data can't be read for a learner who was not checked. */
export type Admitted = { learnerId: string };

const unused = (c: { allowedAt: Date; lastUsedAt: Date | null }) =>
  Math.max(+c.allowedAt, +(c.lastUsedAt ?? 0)) < Date.now() - UNUSED_DAYS * DAY_MS;

/**
 * Every check before a tool may read anything, and the only way from a token to a learner. The connection is looked up by
 * learner AND app: many learners use the same app, so an app's ID alone must never lead to anyone's data.
 * Returns the reason in words when the call is refused.
 */
export async function admit({ authUserId, clientId }: TokenOwner, tool: string, permission: Permission | null): Promise<Admitted | string> {
  if (!authUserId || !clientId) return "This app did not say which app it is. Connect it to OBHASH again.";
  const testOpen = await hasOpenTest(authUserId);
  return db().$transaction(async (tx) => {
    await lockProfile(tx, authUserId); // calls at the same moment are counted one after the other
    const learner = await tx.learnerProfile.findUnique({ where: { authUserId }, select: { id: true, deletionRequestedAt: true, blockedAt: true, ageConfirmedAt: true } });
    if (!learner) return "This person has no OBHASH profile yet. They need to finish setting it up on the OBHASH website.";
    if (learner.blockedAt) return "This OBHASH account is blocked.";
    if (learner.deletionRequestedAt) return "This OBHASH account is closed.";
    if (!learner.ageConfirmedAt) return "This person needs to confirm their age on the OBHASH website first.";
    const c = await tx.agentConnection.findUnique({ where: { learnerId_clientId: { learnerId: learner.id, clientId } } });
    if (!c || c.removedAt || unused(c)) return "The learner has not allowed this app, or has removed it. They can allow it on the Agent access page of OBHASH.";
    const calls = await tx.agentCall.count({ where: { connection: { learnerId: learner.id }, at: { gt: new Date(Date.now() - 60_000) } } });
    if (calls >= CALLS_A_MINUTE) return "Too many calls. Wait a minute, then try again.";
    const result: CallResult = testOpen ? "test_open" : permission && !c.permissions.includes(permission) ? "no_permission" : "allowed";
    await tx.agentCall.create({ data: { connectionId: c.id, tool, result } });
    if (result === "test_open") return "The learner has a test open. OBHASH shares nothing until it is finished.";
    if (result === "no_permission") return "The learner did not allow this app to read this. They can change it by connecting the app again.";
    await tx.agentConnection.update({ where: { id: c.id }, data: { lastUsedAt: new Date() } });
    return { learnerId: learner.id };
  });
}

/** Saves what the signed-in learner allowed. Allowing an app again replaces what it could read before. False: no profile. */
export async function allowApp(authUserId: string, app: { clientId: string; appName: string; permissions: Permission[] }): Promise<boolean> {
  const learner = await db().learnerProfile.findUnique({ where: { authUserId }, select: { id: true } });
  if (!learner) return false;
  const { clientId, ...choice } = app, given = { ...choice, allowedAt: new Date(), removedAt: null };
  await db().agentConnection.upsert({
    where: { learnerId_clientId: { learnerId: learner.id, clientId } }, create: { learnerId: learner.id, clientId, ...given }, update: given,
  });
  return true;
}

/** Removes one of the learner's own apps, or allows it again with the same permissions. False: it is not theirs. */
export async function switchApp(authUserId: string, id: string, allowed: boolean): Promise<boolean> {
  const { count } = await db().agentConnection.updateMany({
    where: { id, learner: { authUserId } }, data: allowed ? { removedAt: null, allowedAt: new Date() } : { removedAt: new Date() },
  });
  return count > 0;
}

/** The learner's own apps and their last 20 calls */
export async function listApps(authUserId: string): Promise<AgentConnections> {
  const [connections, calls] = await Promise.all([
    db().agentConnection.findMany({ where: { learner: { authUserId } }, orderBy: { allowedAt: "desc" } }),
    db().agentCall.findMany({ where: { connection: { learner: { authUserId } } }, include: { connection: { select: { appName: true } } }, orderBy: { at: "desc" }, take: 20 }),
  ]);
  return {
    connections: connections.map((c) => ({
      id: c.id, appName: c.appName, clientId: c.clientId, permissions: c.permissions, allowedAt: c.allowedAt.toISOString(),
      lastUsedAt: c.lastUsedAt?.toISOString() ?? null, state: c.removedAt ? "removed" : unused(c) ? "unused" : "active",
    })),
    calls: calls.map((c) => ({ id: String(c.id), appName: c.connection.appName, tool: c.tool, result: c.result as CallResult, at: c.at.toISOString() })),
  };
}

export async function clearOldCalls(): Promise<void> {
  await db().agentCall.deleteMany({ where: { at: { lt: new Date(Date.now() - KEEP_CALLS_DAYS * DAY_MS) } } });
}
