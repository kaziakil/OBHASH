/**
 * Engine 6: Evidence & Analytics Engine
 * Records verifiable capability evidence with provenance & timestamps,
 * distinguishes independent vs AI-assisted performance, and aggregates the
 * multi-dimensional Independence Profile (never collapsing to a single arbitrary score).
 */

import { COMPETENCY_TAXONOMY } from "../capability";
import { getPersistenceContext } from "../persistence";
import {
  clearStoredEvidence,
  getStoredEvidence,
  saveStoredEvidence,
} from "../guest-store";
import type { AppSlug, AssistanceMode, EvidenceRecord, ProficiencyLevel } from "../types";

export function clearUserEvidence(userId: string): void {
  clearStoredEvidence(userId);
}

export function recordEvidence(
  input: Omit<EvidenceRecord, "id" | "createdAt">
): EvidenceRecord {
  const record: EvidenceRecord = {
    ...input,
    id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
  };

  saveStoredEvidence(input.userId, record);
  return record;
}

export function getUserEvidence(userId: string, appSlug?: AppSlug): EvidenceRecord[] {
  const all = getStoredEvidence(userId);
  return appSlug ? all.filter((e) => e.applicationSlug === appSlug) : all;
}

/**
 * Persists an evidence record to Supabase `evidence_records` when configured,
 * falling back to in-memory store only when Supabase credentials are absent.
 */
export async function persistEvidence(
  input: Omit<EvidenceRecord, "id" | "createdAt">
): Promise<EvidenceRecord> {
  const ctx = await getPersistenceContext();
  if (ctx.mode === "supabase") {
    const { data, error } = await ctx.supabase
      .from("evidence_records")
      .insert({
        user_id: ctx.userId,
        application_slug: input.applicationSlug,
        competency_slug: input.competencySlug,
        source_type: input.sourceType,
        source_id: input.sourceId,
        assistance_mode: input.assistanceMode,
        condition_notes: input.conditionNotes,
        title: input.title,
        summary: input.summary,
        proficiency_demonstrated: input.proficiencyDemonstrated,
        score: input.score,
        provenance: input.provenance,
      })
      .select("*")
      .single();

    if (!error && data) {
      return {
        id: data.id,
        userId: data.user_id,
        applicationSlug: data.application_slug as AppSlug,
        competencySlug: data.competency_slug,
        sourceType: data.source_type as EvidenceRecord["sourceType"],
        sourceId: data.source_id,
        assistanceMode: data.assistance_mode as AssistanceMode,
        conditionNotes: data.condition_notes ?? "",
        title: data.title,
        summary: data.summary,
        proficiencyDemonstrated: (data.proficiency_demonstrated ?? "Emerging") as ProficiencyLevel,
        score: Number(data.score ?? 0),
        provenance: (data.provenance as EvidenceRecord["provenance"]) ?? input.provenance,
        createdAt: data.created_at,
      };
    }
  }

  return recordEvidence(input);
}

/**
 * Queries evidence records from Supabase `evidence_records` when configured.
 */
export async function fetchUserEvidence(
  userId?: string,
  appSlug?: AppSlug
): Promise<EvidenceRecord[]> {
  const ctx = await getPersistenceContext();
  if (ctx.mode === "unauthenticated") {
    return [];
  }
  const targetUserId = userId || ctx.userId;

  if (ctx.mode === "supabase") {
    let query = ctx.supabase
      .from("evidence_records")
      .select("*")
      .eq("user_id", targetUserId)
      .order("created_at", { ascending: false });

    if (appSlug) {
      query = query.eq("application_slug", appSlug);
    }

    const { data, error } = await query;
    if (!error && data) {
      return data.map((row) => ({
        id: row.id,
        userId: row.user_id,
        applicationSlug: row.application_slug as AppSlug,
        competencySlug: row.competency_slug,
        sourceType: row.source_type as EvidenceRecord["sourceType"],
        sourceId: row.source_id,
        assistanceMode: row.assistance_mode as AssistanceMode,
        conditionNotes: row.condition_notes ?? "",
        title: row.title,
        summary: row.summary,
        proficiencyDemonstrated: (row.proficiency_demonstrated ?? "Emerging") as ProficiencyLevel,
        score: Number(row.score ?? 0),
        provenance: (row.provenance as EvidenceRecord["provenance"]) ?? {
          evaluatedBy: "simulated-rubric",
          frameworkVersion: "v2.0.0-mvp",
        },
        createdAt: row.created_at,
      }));
    }
  }

  return getUserEvidence(targetUserId, appSlug);
}

export interface IndependenceDimensionBreakdown {
  competencySlug: string;
  competencyName: string;
  applicationSlug: AppSlug;
  independentEvidenceCount: number;
  aiAssistedEvidenceCount: number;
  averageIndependentScore: number | null;
  averageAiAssistedScore: number | null;
  verificationStatus:
    | "unverified"
    | "ai-assisted-only"
    | "independently-verified"
    | "balanced";
  recentRecords: EvidenceRecord[];
}

export interface IndependenceProfileSummary {
  userId: string;
  totalEvidenceCount: number;
  independentCount: number;
  aiAssistedCount: number;
  dimensions: IndependenceDimensionBreakdown[];
  generatedAt: string;
}

/**
 * Builds a multi-dimensional Independence Profile.
 * Explicitly separates independent vs AI-assisted evidence and refuses to collapse
 * human capability into a single arbitrary number.
 */
export function buildIndependenceProfileFromRecords(
  userId: string,
  all: EvidenceRecord[]
): IndependenceProfileSummary {
  const independentCount = all.filter((e) => e.assistanceMode === "independent").length;
  const aiAssistedCount = all.filter((e) => e.assistanceMode === "ai_assisted").length;

  const dimensions: IndependenceDimensionBreakdown[] = COMPETENCY_TAXONOMY.map((comp) => {
    const records = all.filter((e) => e.competencySlug === comp.slug);
    const indep = records.filter((e) => e.assistanceMode === "independent");
    const ai = records.filter((e) => e.assistanceMode === "ai_assisted");

    const avgIndep =
      indep.length > 0
        ? Number((indep.reduce((sum, r) => sum + r.score, 0) / indep.length).toFixed(2))
        : null;
    const avgAi =
      ai.length > 0
        ? Number((ai.reduce((sum, r) => sum + r.score, 0) / ai.length).toFixed(2))
        : null;

    let verificationStatus: IndependenceDimensionBreakdown["verificationStatus"] = "unverified";
    if (indep.length > 0 && ai.length > 0) {
      verificationStatus = "balanced";
    } else if (indep.length > 0) {
      verificationStatus = "independently-verified";
    } else if (ai.length > 0) {
      verificationStatus = "ai-assisted-only";
    }

    return {
      competencySlug: comp.slug,
      competencyName: comp.nameEn,
      applicationSlug: comp.applicationSlug,
      independentEvidenceCount: indep.length,
      aiAssistedEvidenceCount: ai.length,
      averageIndependentScore: avgIndep,
      averageAiAssistedScore: avgAi,
      verificationStatus,
      recentRecords: records.slice(0, 3),
    };
  });

  return {
    userId,
    totalEvidenceCount: all.length,
    independentCount,
    aiAssistedCount,
    dimensions,
    generatedAt: all[0]?.createdAt ?? "2026-12-15T00:00:00.000Z",
  };
}

export function buildIndependenceProfile(userId: string): IndependenceProfileSummary {
  return buildIndependenceProfileFromRecords(userId, getUserEvidence(userId));
}

export async function fetchIndependenceProfile(
  userId?: string
): Promise<IndependenceProfileSummary> {
  const ctx = await getPersistenceContext();
  if (ctx.mode === "unauthenticated") {
    return buildIndependenceProfileFromRecords("unauthenticated", []);
  }
  const targetUserId = userId || ctx.userId;
  const records = await fetchUserEvidence(targetUserId);
  return buildIndependenceProfileFromRecords(targetUserId, records);
}
