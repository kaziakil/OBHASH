// Pure functions over the results the browser keeps for each role. Try them with `node --test scripts/check-role-results.mjs`.
import type { AssessmentResult } from "@/store/types";

type Results = { baseline: AssessmentResult | null; reassessment: AssessmentResult | null };
type Saved = Results & { targetRoleId: string | null; progressByRole: Record<string, Results> };

/** The results of every role that has any. Those of the target role are kept apart in the store, so they are put back here. */
export function resultsByRole({ targetRoleId, baseline, reassessment, progressByRole }: Saved): Record<string, Results> {
  const all = { ...progressByRole, ...(targetRoleId && { [targetRoleId]: { baseline, reassessment } }) };
  return Object.fromEntries(Object.entries(all).filter(([, r]) => r.baseline || r.reassessment));
}

/** A role's newest score for each skill */
export const skillScores = (r: Results): Record<string, number> => ({ ...r.baseline?.bySkill, ...r.reassessment?.bySkill });

/** From this score on, a tested skill counts as one the learner has */
export const PROVEN = 60;

/** Skills proven in a test for any role, with the best score. Only for finding and comparing roles, never for a readiness score. */
export function provenSkills(results: Record<string, Results>): Record<string, number> {
  const best: Record<string, number> = {};
  for (const r of Object.values(results)) {
    for (const [id, v] of Object.entries(skillScores(r))) if (v >= PROVEN && v > (best[id] ?? 0)) best[id] = v;
  }
  return best;
}
