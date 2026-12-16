"use client";

import { useMemo } from "react";
import { useLearnerStore } from "@/store/client/learner-store";
import { useSkills } from "@/store/queries";

/** Skills the learner has: confirmed on the CV, or scored 60+ in an AI-free assessment */
export function useMySkills() {
  const { confirmedSkills, baseline, reassessment } = useLearnerStore();
  const skills = useSkills();
  return useMemo(() => {
    const names = new Map((skills.data ?? []).map((s) => [s.id, s.name]));
    const scores: Record<string, number> = { ...(baseline?.bySkill ?? {}), ...(reassessment?.bySkill ?? {}) };
    const have = new Set<string>(confirmedSkills.map((s) => s.skillId));
    for (const [id, v] of Object.entries(scores)) if (v >= 60) have.add(id);
    return {
      have,
      scores,
      name: (id: string) => names.get(id) ?? id,
      verified: (id: string) => (scores[id] ?? 0) >= 60,
      hasAssessment: Boolean(baseline || reassessment),
    };
  }, [skills.data, confirmedSkills, baseline, reassessment]);
}
