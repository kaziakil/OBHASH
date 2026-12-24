import "server-only";
import { reportStartsCheck } from "@/lib/assessment/blind-check";
import { continueInBackground } from "@/lib/assessment/background";
import { HttpError, learnerId, ownSession } from "@/lib/assessment/session";
import { db } from "@/lib/prisma";

/**
 * POST /report: saves "Report this question" for the question at n, once, and lets AI check that question again after
 * the response. The learner is never told what came out: that could help in the test.
 */
export async function reportQuestion(sessionId: string, n: number, req: Request): Promise<void> {
  const { learnerId: learner } = await learnerId();
  const session = await ownSession(sessionId, learner);
  const id = session.questionIds[n];
  if (!id) throw new HttpError(404, "Question not found.");
  const { count } = await db().questionReport.createMany({ data: [{ learnerId: learner, questionId: id }], skipDuplicates: true });
  if (!count) return;
  const q = await db().assessmentQuestion.findUnique({ where: { id }, select: { checkState: true, checkedAt: true, retiredAt: true } });
  if (!q || q.retiredAt || q.checkState === "waiting" || q.checkState === "reported") return; // out of use, or its check is coming anyway
  const [all, before] = await Promise.all([
    db().questionReport.count({ where: { questionId: id } }),
    q.checkedAt ? db().questionReport.count({ where: { questionId: id, createdAt: { lte: q.checkedAt } } }) : 0,
  ]);
  if (!reportStartsCheck(before, all - before)) return;
  // If the check can't run now, the mark stays, and the next visit to this role or the daily job does it.
  const marked = await db().assessmentQuestion.updateMany({ where: { id, retiredAt: null, checkState: q.checkState }, data: { checkState: "reported" } });
  if (marked.count) continueInBackground(session.roleId, req);
}
