import "server-only";
import assessmentsJson from "@/store/data/assessments.json";
import { db } from "@/lib/prisma";
import { hasStaticTest, OTHER_ROLE_ID } from "@/lib/roles/shared";
import { prepState } from "@/lib/assessment/generate";
import { DURATION_MINUTES, FORM_SIZE, type Form, type PrepStatus } from "@/lib/assessment/plan";
import type { Question } from "@/store/types";

const staticSet = assessmentsJson as { durationMinutes: number; forms: Record<Form, Question[]> };

/** Every question for the role with answer keys and rubrics: for scoring only, never sent to the browser */
export async function fullQuestions(roleId: string): Promise<Record<Form, Question[]>> {
  if (hasStaticTest(roleId)) return staticSet.forms;
  const rows = await db().assessmentQuestion.findMany({ where: { roleId }, orderBy: [{ form: "asc" }, { position: "asc" }] });
  const forms: Record<Form, Question[]> = { A: [], B: [] };
  for (const r of rows) {
    forms[r.form as Form].push({
      id: r.id, skillId: r.skillId, type: r.type as Question["type"], prompt: r.prompt, points: r.points,
      ...(r.type === "mcq" ? { options: r.options, answerIndex: r.answerIndex ?? -1 } : { rubric: r.rubric ?? "" }),
    });
  }
  return forms;
}

export type TestInfo = {
  roleId: string; durationMinutes: number; status: PrepStatus; expected: Record<Form, number>; written: Record<Form, number>;
  leaseFree: boolean; retryable: boolean;
};

/** How far the role's test is written: counts only, never question content. Null for a role that can't have one. */
export async function testInfo(roleId: string): Promise<TestInfo | null> {
  if (roleId === OTHER_ROLE_ID) return null;
  if (hasStaticTest(roleId)) {
    const n = { A: staticSet.forms.A.length, B: staticSet.forms.B.length };
    return { roleId, durationMinutes: staticSet.durationMinutes, status: "ready", expected: n, written: { ...n }, leaseFree: false, retryable: false };
  }
  const state = await prepState(roleId);
  // Role ids come from the address, so an unknown one must not start AI work or leave a row behind.
  if (!state.questions.A && !state.questions.B && !(await db().role.findUnique({ where: { id: roleId }, select: { id: true } }))) return null;
  return {
    roleId, durationMinutes: DURATION_MINUTES, status: state.status, expected: { ...FORM_SIZE }, written: state.questions,
    leaseFree: state.leaseFree, retryable: state.retryable,
  };
}
