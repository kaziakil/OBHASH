import "server-only";
import { db } from "@/lib/prisma";
import { OTHER_ROLE_ID } from "@/lib/roles/shared";
import { prepState } from "@/lib/assessment/generate";
import { DURATION_MINUTES, FORM_SIZE, type Form, type PrepStatus } from "@/lib/assessment/plan";
import type { Question } from "@/store/types";

/** `retired`: failed a later check. Never handed out again, only kept for tests and results that already hold it. */
export type StoredQuestion = Question & { retired: boolean; checkState: string | null; createdAt: Date };

/** Every question for the role with answer keys and rubrics: for scoring only, never sent to the browser */
export async function fullQuestions(roleId: string): Promise<Record<Form, StoredQuestion[]>> {
  const rows = await db().assessmentQuestion.findMany({ where: { roleId }, orderBy: [{ form: "asc" }, { position: "asc" }] });
  const forms: Record<Form, StoredQuestion[]> = { A: [], B: [] };
  for (const r of rows) {
    forms[r.form as Form].push({
      id: r.id, skillId: r.skillId, type: r.type as Question["type"], prompt: r.prompt, points: r.points,
      retired: !!r.retiredAt, checkState: r.checkState, createdAt: r.createdAt,
      ...(r.type === "mcq" ? { options: r.options, answerIndex: r.answerIndex ?? -1 } : { rubric: r.rubric ?? "" }),
    });
  }
  return forms;
}

export type TestInfo = {
  roleId: string; durationMinutes: number; status: PrepStatus; expected: Record<Form, number>; written: Record<Form, number>;
  leaseFree: boolean; retryable: boolean; started: boolean; checkDue: boolean;
};

/** How far the role's test is written: counts only, never question content. Null for a role that can't have one. */
export async function testInfo(roleId: string): Promise<TestInfo | null> {
  if (roleId === OTHER_ROLE_ID) return null;
  const state = await prepState(roleId);
  // Role ids come from the address, so an unknown one must not start AI work or leave a row behind.
  if (!state.questions.A && !state.questions.B && !(await db().role.findUnique({ where: { id: roleId }, select: { id: true } }))) return null;
  return {
    roleId, durationMinutes: DURATION_MINUTES, status: state.status, expected: { ...FORM_SIZE }, written: state.questions,
    leaseFree: state.leaseFree, retryable: state.retryable, started: state.started, checkDue: state.checkDue,
  };
}
