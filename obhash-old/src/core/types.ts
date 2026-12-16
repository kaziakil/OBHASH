/**
 * OBHASH Core v2.0.0 — Shared Domain & Engine Contracts
 */

export type AppSlug =
  | "career-readiness"
  | "personal-development"
  | "critical-thinking"
  | "lifelong-learning"
  | "creative-development";

export type ProficiencyLevel =
  | "Emerging"
  | "Developing"
  | "Capable"
  | "Proficient"
  | "Advanced";

export const PROFICIENCY_LEVELS: readonly ProficiencyLevel[] = [
  "Emerging",
  "Developing",
  "Capable",
  "Proficient",
  "Advanced",
] as const;

export type AssistanceMode = "independent" | "ai_assisted";

export interface EngineExecutionMeta {
  mode: "live" | "simulated";
  provider: string;
  model: string;
  timestamp: string;
  disclaimer?: string;
}

export interface CompetencyDefinition {
  slug: string;
  applicationSlug: AppSlug;
  nameEn: string;
  nameBn: string;
  definitionEn: string;
  definitionBn: string;
  behavioralIndicators: Record<ProficiencyLevel, string>;
  relatedCompetencies: string[];
  niches: string[];
  frameworkVersion: string;
  rubricStatus: "mvp-unvalidated" | "validated";
}

export interface UserCompetencyRecord {
  userId: string;
  competencySlug: string;
  proficiencyLevel: ProficiencyLevel;
  independentScore: number; // 1-5 scale
  aiAssistedScore: number; // 1-5 scale
  evidenceCount: number;
  lastAssessedAt: string;
}

export interface EvidenceRecord {
  id: string;
  userId: string;
  applicationSlug: AppSlug;
  competencySlug: string;
  nicheTitle?: string;
  microNicheId?: string;
  microNicheTitle?: string;
  sourceType:
    | "assessment"
    | "challenge"
    | "reflection"
    | "prototype"
    | "interview_prep"
    | "retention_check";
  sourceId: string;
  assistanceMode: AssistanceMode;
  conditionNotes: string;
  title: string;
  summary: string;
  proficiencyDemonstrated: ProficiencyLevel;
  score: number; // 1-5 scale
  provenance: {
    evaluatedBy: "live-ai" | "simulated-rubric" | "self-plus-rubric";
    frameworkVersion: string;
  };
  createdAt: string;
}
