import "server-only";
import type { Prisma } from "@/lib/generated/prisma/client";
import { db } from "@/lib/prisma";
import { cvMatch } from "@/lib/scoring";
import { nameWithInitial } from "@/lib/uplift/name";
import { sharingProblem } from "@/lib/uplift/share";
import type { LearnerSkill, RoleSkill, UpliftReport, UpliftTest } from "@/store/types";

// A learner's before and after for one role. It is made once, from the two saved test results, and never changes.
// Results are saved only when they are fully marked (lib/assessment/mark.ts), so a report never holds half a score.

type Saved = { takenAt: Date; scoringVersion: number; scorePct: number; bySkill: unknown; integrity: unknown };

/** The numbers a report keeps from a saved test. The answers stay out. */
function copyOf(t: Saved): UpliftTest {
  const i = (t.integrity ?? {}) as { tabSwitches?: number; pastes?: number };
  return {
    takenAt: t.takenAt.toISOString(), scorePct: t.scorePct, bySkill: t.bySkill as UpliftTest["bySkill"],
    integrity: { tabSwitches: i.tabSwitches ?? 0, pastes: i.pastes ?? 0 },
  };
}

/** Both saved results, or null unless the re-test came after the baseline */
async function testPair(tx: Prisma.TransactionClient, learnerId: string, roleId: string) {
  const rows = await tx.testResult.findMany({
    where: { learnerId, roleId }, select: { form: true, takenAt: true, scoringVersion: true, scorePct: true, bySkill: true, integrity: true },
  });
  const before = rows.find((r) => r.form === "A");
  const after = rows.find((r) => r.form === "B");
  return before && after && before.takenAt <= after.takenAt ? { before, after } : null;
}

export async function hasReport(tx: Prisma.TransactionClient, learnerId: string, roleId: string): Promise<boolean> {
  return !!(await tx.upliftReport.findUnique({ where: { learnerId_roleId: { learnerId, roleId } }, select: { id: true } }));
}

/** Both tests are done, so neither may be taken again. Also true for older results that have no report yet. */
export async function testsFinished(tx: Prisma.TransactionClient, learnerId: string, roleId: string): Promise<boolean> {
  return (await hasReport(tx, learnerId, roleId)) || !!(await testPair(tx, learnerId, roleId));
}

/**
 * Makes the report from the saved results, once both are there with the same way of scoring. Call it in the transaction
 * that saves a result, with the profile locked.
 */
export async function createReport(tx: Prisma.TransactionClient, learnerId: string, roleId: string): Promise<void> {
  const pair = await testPair(tx, learnerId, roleId);
  if (!pair || pair.before.scoringVersion !== pair.after.scoringVersion) return;
  const roleSkills = await tx.roleSkill.findMany({ where: { roleId }, select: { skillId: true, importance: true } });
  const skills = await tx.learnerSkill.findMany({ where: { learnerId }, select: { skillId: true } });
  await tx.upliftReport.create({
    data: {
      learnerId, roleId, scoringVersion: pair.after.scoringVersion,
      before: copyOf(pair.before) as unknown as Prisma.InputJsonObject,
      after: copyOf(pair.after) as unknown as Prisma.InputJsonObject,
      cvMatchPct: cvMatch(roleSkills as RoleSkill[], skills as LearnerSkill[]),
    },
  });
}

/** The signed-in learner's own report for a role */
export async function readReport(authUserId: string, roleId: string): Promise<UpliftReport | null> {
  const r = await db().upliftReport.findFirst({
    where: { roleId, learner: { authUserId } },
    select: {
      roleId: true, before: true, after: true, cvMatchPct: true, scoringVersion: true, createdAt: true,
      learnerId: true, publicId: true, displayName: true, learner: { select: { name: true } },
    },
  });
  if (!r) return null;
  const { learnerId, learner, publicId, displayName, ...report } = r;
  return {
    ...report, before: r.before as unknown as UpliftTest, after: r.after as unknown as UpliftTest, createdAt: r.createdAt.toISOString(),
    sharing: {
      publicId, displayName, nameWithInitial: nameWithInitial(learner.name),
      problem: await sharingProblem({ learnerId, roleId, scoringVersion: r.scoringVersion }),
    },
  };
}
