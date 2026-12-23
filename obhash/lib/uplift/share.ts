import "server-only";
import { randomBytes } from "node:crypto";
import { db } from "@/lib/prisma";
import { SCORING_VERSION } from "@/lib/scoring";
import { nameWithInitial } from "@/lib/uplift/name";
import { SHARING_OPEN, type NameChoice } from "@/lib/uplift/shared";

/** Why a report may not be shared, in words for the learner, or null when it may */
export async function sharingProblem(r: { learnerId: string; roleId: string; scoringVersion: number }): Promise<string | null> {
  if (!SHARING_OPEN) return "Sharing a result is not open yet.";
  if (r.scoringVersion !== SCORING_VERSION) return "This result uses an older way of scoring, so you can't share it.";
  // Before plan 8 a learner could repeat the re-test with the same questions.
  const retests = await db().testSession.count({ where: { learnerId: r.learnerId, roleId: r.roleId, form: "B", submittedAt: { not: null } } });
  return retests > 1 ? "You took this re-assessment more than once, so you can't share the result." : null;
}

export type ShareResult = "none" | { problem: string } | { publicId: string; displayName: string | null };

/** Turns sharing on with a new link. When it is already on, only the name changes and the link stays. */
export async function shareReport(authUserId: string, roleId: string, choice: NameChoice): Promise<ShareResult> {
  const r = await db().upliftReport.findFirst({
    where: { roleId, learner: { authUserId } },
    select: { id: true, learnerId: true, roleId: true, scoringVersion: true, learner: { select: { name: true } } },
  });
  if (!r) return "none";
  const problem = await sharingProblem(r);
  if (problem) return { problem };
  const displayName = choice === "initial" ? nameWithInitial(r.learner.name) : null;
  return db().$transaction(async (tx) => {
    // Two requests at once make one link: the second finds publicId filled.
    await tx.upliftReport.updateMany({ where: { id: r.id, publicId: null }, data: { publicId: randomBytes(16).toString("base64url"), sharedAt: new Date() } });
    const now = await tx.upliftReport.update({ where: { id: r.id }, data: { displayName }, select: { publicId: true } });
    return { publicId: now.publicId!, displayName };
  });
}

/** Turns sharing off. The old id is gone for good, so its link never works again. */
export async function stopSharing(authUserId: string, roleId: string): Promise<void> {
  await db().upliftReport.updateMany({ where: { roleId, learner: { authUserId } }, data: { publicId: null, sharedAt: null, displayName: null } });
}
