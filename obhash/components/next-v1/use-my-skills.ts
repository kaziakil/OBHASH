"use client";

import { useMemo } from "react";
import { PROVEN, provenSkills, resultsByRole, skillScores } from "@/lib/roles/results";
import { useLearnerStore } from "@/store/client/learner-store";
import { useSkills } from "@/store/queries";

/** Skills the learner has: confirmed on the CV, or scored 60+ in an AI-free assessment */
export function useMySkills() {
  const { confirmedSkills, targetRoleId, baseline, reassessment, progressByRole } = useLearnerStore();
  const skills = useSkills();
  return useMemo(() => {
    const names = new Map((skills.data ?? []).map((s) => [s.id, s.name]));
    const scores = skillScores({ baseline, reassessment });
    const have = new Set<string>(confirmedSkills.map((s) => s.skillId));
    for (const [id, v] of Object.entries(scores)) if (v >= PROVEN) have.add(id);
    const results = resultsByRole({ targetRoleId, baseline, reassessment, progressByRole });
    const proven = provenSkills(results);
    return {
      /** For the target role only: the CV builder shows these, and its server checks the same ones */
      have,
      scores,
      name: (id: string) => names.get(id) ?? id,
      hasAssessment: Boolean(baseline || reassessment),
      /** Skills proven in a test for any role, with the best score */
      proven,
      /** `have` plus `proven`. For comparing roles */
      haveAnyRole: new Set([...have, ...Object.keys(proven)]),
      /** Ids of the roles with a saved test result, the target role too */
      resultRoles: Object.keys(results),
    };
  }, [skills.data, confirmedSkills, targetRoleId, baseline, reassessment, progressByRole]);
}
