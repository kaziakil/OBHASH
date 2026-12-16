/**
 * Engine 4: Personalization Engine
 * Generates deterministic, transparent, progress-aware recommendations,
 * competency gap analyses, and cross-application development pathways.
 */

import {
  COMPETENCY_TAXONOMY,
  fetchUserCompetencyProfiles,
  getUserCompetencyProfiles,
} from "../capability";
import { fetchUserEvidence, getUserEvidence } from "../evidence";
import type { AppSlug, EvidenceRecord, ProficiencyLevel, UserCompetencyRecord } from "../types";

export interface PersonalizedRecommendation {
  id: string;
  applicationSlug: AppSlug;
  competencySlug: string;
  title: string;
  reason: string;
  priority: "high" | "medium" | "low";
  actionUrl: string;
  ruleApplied: string;
}

export interface CompetencyGapItem {
  competencySlug: string;
  competencyName: string;
  applicationSlug: AppSlug;
  currentLevel: ProficiencyLevel | "Unassessed";
  independentScore: number;
  aiAssistedScore: number;
  gapSummary: string;
}

function computeGapsFromProfiles(profiles: UserCompetencyRecord[]): CompetencyGapItem[] {
  const profileMap = new Map(profiles.map((p) => [p.competencySlug, p]));

  return COMPETENCY_TAXONOMY.map((comp) => {
    const record = profileMap.get(comp.slug);
    if (!record) {
      return {
        competencySlug: comp.slug,
        competencyName: comp.nameEn,
        applicationSlug: comp.applicationSlug,
        currentLevel: "Unassessed" as const,
        independentScore: 0,
        aiAssistedScore: 0,
        gapSummary: "Not yet assessed. Complete a baseline diagnostic to establish your starting level.",
      };
    }

    const gapFromProficient = Number(Math.max(0, 4.0 - record.independentScore).toFixed(2));
    const aiRelianceGap =
      record.aiAssistedScore > 0 && record.independentScore === 0
        ? "Demonstrated with AI only — complete an independent verification."
        : record.aiAssistedScore - record.independentScore >= 1.0
        ? "Notable gap between AI-assisted and independent performance."
        : gapFromProficient > 0
        ? `${gapFromProficient} points below Proficient independent target.`
        : "Meets Proficient independent benchmark.";

    return {
      competencySlug: comp.slug,
      competencyName: comp.nameEn,
      applicationSlug: comp.applicationSlug,
      currentLevel: record.proficiencyLevel,
      independentScore: record.independentScore,
      aiAssistedScore: record.aiAssistedScore,
      gapSummary: aiRelianceGap,
    };
  });
}

export function analyzeCompetencyGaps(userId: string): CompetencyGapItem[] {
  return computeGapsFromProfiles(getUserCompetencyProfiles(userId));
}

export async function fetchCompetencyGaps(userId?: string): Promise<CompetencyGapItem[]> {
  const profiles = await fetchUserCompetencyProfiles(userId);
  return computeGapsFromProfiles(profiles);
}

function computeRecommendations(
  gaps: CompetencyGapItem[],
  evidence: EvidenceRecord[],
  limit = 4
): PersonalizedRecommendation[] {
  const recommendations: PersonalizedRecommendation[] = [];

  for (const gap of gaps) {
    if (gap.aiAssistedScore > 0 && gap.independentScore < 3.0) {
      recommendations.push({
        id: `rec-indep-${gap.competencySlug}`,
        applicationSlug: gap.applicationSlug,
        competencySlug: gap.competencySlug,
        title: `Verify ${gap.competencyName} Independently`,
        reason: gap.gapSummary,
        priority: "high",
        actionUrl: `/apps/${gap.applicationSlug}`,
        ruleApplied: "independence-verification-gap",
      });
    }
  }

  const unassessed = gaps.filter((g) => g.currentLevel === "Unassessed");
  for (const gap of unassessed.slice(0, 3)) {
    recommendations.push({
      id: `rec-assess-${gap.competencySlug}`,
      applicationSlug: gap.applicationSlug,
      competencySlug: gap.competencySlug,
      title: `Start ${gap.competencyName} Baseline`,
      reason: "Establish an initial baseline in this capability area.",
      priority: "medium",
      actionUrl: `/apps/${gap.applicationSlug}`,
      ruleApplied: "unassessed-baseline-discovery",
    });
  }

  if (evidence.length > 0 && recommendations.length < limit) {
    const latestApp = evidence[0].applicationSlug;
    const crossApp = COMPETENCY_TAXONOMY.find((c) => c.applicationSlug !== latestApp);
    if (crossApp) {
      recommendations.push({
        id: `rec-cross-${crossApp.slug}`,
        applicationSlug: crossApp.applicationSlug,
        competencySlug: crossApp.slug,
        title: `Cross-App Growth: ${crossApp.nameEn}`,
        reason: `Complement your recent work in ${latestApp.replace("-", " ")} with ${crossApp.nameEn}.`,
        priority: "low",
        actionUrl: `/apps/${crossApp.applicationSlug}`,
        ruleApplied: "cross-application-synergy",
      });
    }
  }

  return recommendations.slice(0, limit);
}

export function getPersonalizedRecommendations(
  userId: string,
  limit = 4
): PersonalizedRecommendation[] {
  return computeRecommendations(
    analyzeCompetencyGaps(userId),
    getUserEvidence(userId),
    limit
  );
}

export async function fetchPersonalizedRecommendations(
  userId?: string,
  limit = 4
): Promise<PersonalizedRecommendation[]> {
  const [gaps, evidence] = await Promise.all([
    fetchCompetencyGaps(userId),
    fetchUserEvidence(userId),
  ]);
  return computeRecommendations(gaps, evidence, limit);
}
