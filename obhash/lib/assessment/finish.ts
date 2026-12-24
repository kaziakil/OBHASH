import "server-only";
import { generate } from "@/lib/assessment/generate";
import { PENDING } from "@/lib/assessment/blind-check";
import { db } from "@/lib/prisma";

// The daily job's part: what learners' visits did not finish. Usually there is nothing to do.

const RUN_MS = 45_000;
const STALE_MS = 3_600_000;

export async function finishQuestions() {
  const end = Date.now() + RUN_MS;
  const [unchecked, unfinished] = await Promise.all([
    db().assessmentQuestion.groupBy({
      by: ["roleId"], where: { retiredAt: null, checkState: { in: [...PENDING] } },
      _min: { createdAt: true }, orderBy: { _min: { createdAt: "asc" } }, take: 50,
    }),
    db().assessmentPrep.findMany({ where: { status: { in: ["generating", "failed"] }, updatedAt: { lt: new Date(Date.now() - STALE_MS) } }, orderBy: { updatedAt: "asc" }, take: 50, select: { roleId: true } }),
  ]);
  const roles = [...new Set([...unchecked, ...unfinished].map((r) => r.roleId))];
  let done = 0;
  for (const roleId of roles) {
    const left = end - Date.now();
    if (left < 15_000) break;
    if (await generate(roleId, { budgetMs: left })) done++;
  }
  const waiting = await db().assessmentQuestion.count({ where: { retiredAt: null, checkState: { in: [...PENDING] } } });
  return { roles: roles.length, workedOn: done, questionsStillWaiting: waiting };
}
