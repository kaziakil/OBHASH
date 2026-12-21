import "server-only";
import assessmentsJson from "@/store/data/assessments.json";
import { db } from "@/lib/prisma";
import { hasStaticTest, OTHER_ROLE_ID } from "@/lib/roles/shared";
import { prepState } from "@/lib/assessment/generate";
import { DURATION_MINUTES, FORM_SIZE, type Form, type PrepStatus } from "@/lib/assessment/plan";
import type { AssessmentSet, Question } from "@/store/types";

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

/** What the browser may see: prompts and options, no answers */
const forLearner = (q: Question): Question => ({ id: q.id, skillId: q.skillId, type: q.type, prompt: q.prompt, points: q.points, ...(q.options && { options: q.options }) });

/** The role's test as far as it is written, or null for a role that can't have one */
export async function publicAssessment(roleId: string, form: "A" | "B" = "A"): Promise<(AssessmentSet & { leaseFree: boolean; retryable: boolean }) | null> {
  if (roleId === OTHER_ROLE_ID) return null;
  if (hasStaticTest(roleId)) {
    const f = staticSet.forms;
    return { roleId, durationMinutes: staticSet.durationMinutes, status: "ready", expected: { A: f.A.length, B: f.B.length }, forms: { A: form === "A" ? f.A.map(forLearner) : [], B: form === "B" ? f.B.map(forLearner) : [] }, leaseFree: false, retryable: false };
  }
  const [state, forms] = await Promise.all([prepState(roleId), fullQuestions(roleId)]);
  const status: PrepStatus = state.status;
  return {
    roleId, durationMinutes: DURATION_MINUTES, status, expected: { ...FORM_SIZE },
    // Only the requested form leaves the server, so the re-assessment cannot be read early.
    forms: { A: form === "A" ? forms.A.map(forLearner) : [], B: form === "B" ? forms.B.map(forLearner) : [] },
    leaseFree: state.leaseFree, retryable: state.retryable,
  };
}
