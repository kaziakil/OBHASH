"use server";

import {
  getCompetenciesByApp,
  getTemplatesByApp,
  getChallengesByApp,
  fetchUserEvidence,
  fetchCompetencyGaps,
  evaluateAssessmentAttempt,
  persistLearningChallengeSubmission,
  getAssessmentHistory,
  clearUserCompetencyProfiles,
  clearUserEvidence,
  clearAssessmentHistory,
  clearUserChallengeSubmissions,
  persistEvidence,
  scoreToProficiencyLevel,
} from "@/core";
import { revalidatePath } from "next/cache";
import { getPersistenceContext } from "@/core/persistence";
import type { AppSlug, AssistanceMode } from "@/core/types";

export async function getAppWorkspaceStateAction(appSlug: AppSlug) {
  const ctx = await getPersistenceContext();
  const userId = ctx.userId || "unauthenticated";

  const competencies = getCompetenciesByApp(appSlug);
  const templates = getTemplatesByApp(appSlug);
  const challenges = getChallengesByApp(appSlug);

  if (ctx.mode === "unauthenticated") {
    return {
      userId,
      competencies,
      templates,
      challenges,
      evidence: [],
      gaps: [],
      recentAssessments: [],
    };
  }

  const [evidence, allGaps] = await Promise.all([
    fetchUserEvidence(userId, appSlug),
    fetchCompetencyGaps(userId),
  ]);

  const gaps = allGaps.filter((g) => g.applicationSlug === appSlug);
  const recentAssessments = getAssessmentHistory(userId).filter(
    (a) => a.applicationSlug === appSlug
  );

  return {
    userId,
    competencies,
    templates,
    challenges,
    evidence,
    gaps,
    recentAssessments,
  };
}

export async function runAppAssessmentAction(params: {
  templateId: string;
  responseText: string;
  assistanceMode: AssistanceMode;
  attemptType?: "baseline" | "follow_up";
  nicheTitle?: string;
  microNicheId?: string;
  microNicheTitle?: string;
  lang?: "en" | "bn";
  customPrompt?: string;
  customRubricCriteria?: string[];
}) {
  const ctx = await getPersistenceContext();
  if (ctx.mode === "unauthenticated") {
    return {
      success: false as const,
      error: "Authentication required to submit an assessment.",
    };
  }

  if (!params.responseText || params.responseText.trim().length < 10) {
    return {
      success: false as const,
      error:
        params.lang === "bn"
          ? "মূল্যায়নের জন্য অনুগ্রহ করে কমপক্ষে ১০ অক্ষরের উত্তর লিখুন।"
          : "Please write at least 10 characters so the rubric can evaluate your reasoning.",
    };
  }

  const result = await evaluateAssessmentAttempt({
    userId: ctx.userId,
    templateId: params.templateId,
    responseText: params.responseText,
    assistanceMode: params.assistanceMode,
    attemptType: params.attemptType || "baseline",
    nicheTitle: params.nicheTitle,
    microNicheId: params.microNicheId,
    microNicheTitle: params.microNicheTitle,
    lang: params.lang,
    customPrompt: params.customPrompt,
    customRubricCriteria: params.customRubricCriteria,
  });

  return {
    success: true as const,
    data: result,
  };
}

export async function submitAppChallengeAction(params: {
  challengeId: string;
  deliverableText: string;
  reflectionText: string;
  assistanceMode: AssistanceMode;
  nicheTitle?: string;
  microNicheId?: string;
  microNicheTitle?: string;
}) {
  const ctx = await getPersistenceContext();
  if (ctx.mode === "unauthenticated") {
    return {
      success: false as const,
      error: "Authentication required to submit a practical challenge.",
    };
  }

  if (!params.deliverableText || params.deliverableText.trim().length < 15) {
    return {
      success: false as const,
      error: "Please provide a substantive deliverable (at least 15 characters).",
    };
  }
  if (!params.reflectionText || params.reflectionText.trim().length < 10) {
    return {
      success: false as const,
      error: "Please include a brief reflection on your process or assumptions.",
    };
  }

  const submission = await persistLearningChallengeSubmission({
    userId: ctx.userId,
    challengeId: params.challengeId,
    deliverableText: params.deliverableText,
    reflectionText: params.reflectionText,
    assistanceMode: params.assistanceMode,
    nicheTitle: params.nicheTitle,
    microNicheId: params.microNicheId,
    microNicheTitle: params.microNicheTitle,
  });

  return {
    success: true as const,
    data: submission,
  };
}

export async function recordFollowUpDemonstrationAction(params: {
  applicationSlug: AppSlug;
  competencySlug: string;
  sourceType: "retention_check" | "prototype";
  title: string;
  notes: string;
  assistanceMode: AssistanceMode;
  nicheTitle?: string;
  microNicheId?: string;
  microNicheTitle?: string;
}) {
  const ctx = await getPersistenceContext();
  if (ctx.mode === "unauthenticated") {
    return {
      success: false as const,
      error: "Authentication required.",
    };
  }
  if (!params.notes || params.notes.trim().length < 15) {
    return {
      success: false as const,
      error: "Please write at least 15 characters documenting your check or iteration.",
    };
  }

  const words = params.notes.trim().split(/\s+/).filter(Boolean).length;
  const score = Number(Math.min(4.9, 2.8 + Math.min(1.8, words / 25)).toFixed(2));
  const evidence = await persistEvidence({
    userId: ctx.userId,
    applicationSlug: params.applicationSlug,
    competencySlug: params.competencySlug,
    nicheTitle: params.nicheTitle,
    microNicheId: params.microNicheId,
    microNicheTitle: params.microNicheTitle,
    sourceType: params.sourceType,
    sourceId: `${params.sourceType}-${Date.now()}`,
    assistanceMode: params.assistanceMode,
    conditionNotes:
      params.sourceType === "retention_check"
        ? `Closed-book retention check (${params.assistanceMode})`
        : `Prototype v2 iteration (${params.assistanceMode})`,
    title: params.title,
    summary: params.notes.trim().slice(0, 180),
    proficiencyDemonstrated: scoreToProficiencyLevel(score),
    score,
    provenance: {
      evaluatedBy: "self-plus-rubric",
      frameworkVersion: "v2.0.0-mvp",
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/portfolio");
  revalidatePath("/growth/independence");
  return { success: true as const, data: evidence };
}

export async function resetLocalDemoSessionAction() {
  const ctx = await getPersistenceContext();
  if (ctx.mode !== "memory-fallback") {
    return {
      success: false as const,
      error: "Reset is only available in Local Demo Mode.",
    };
  }

  clearUserCompetencyProfiles(ctx.userId);
  clearUserEvidence(ctx.userId);
  clearAssessmentHistory(ctx.userId);
  clearUserChallengeSubmissions(ctx.userId);

  revalidatePath("/dashboard");
  revalidatePath("/capabilities");
  revalidatePath("/growth/independence");
  revalidatePath("/apps");
  return { success: true as const };
}
