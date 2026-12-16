/**
 * Engine 5: Learning & Growth Engine
 * Provides reusable development pathways, practical challenges, reflection activities,
 * and progression tracking across all five OBHASH applications.
 */

import { persistEvidence, recordEvidence } from "../evidence";
import { scoreToProficiencyLevel } from "../capability";
import {
  clearStoredChallenges,
  getStoredChallenges,
  saveStoredChallenge,
} from "../guest-store";
import type { AppSlug, AssistanceMode } from "../types";

export interface ChallengeSubmission {
  id: string;
  challengeId: string;
  applicationSlug: AppSlug;
  deliverableText: string;
  reflectionText: string;
  assistanceMode: AssistanceMode;
  completedAt: string;
}

export interface LearningChallengeSpec {
  id: string;
  applicationSlug: AppSlug;
  competencySlug: string;
  titleEn: string;
  titleBn: string;
  scenarioEn: string;
  deliverablePromptEn: string;
  reflectionPromptEn: string;
  estimatedMinutes: number;
  niche: string;
}

export interface PathwayStepProgress {
  stepKey: string;
  label: string;
  completed: boolean;
  completedAt?: string;
}

export const CORE_LEARNING_CHALLENGES: LearningChallengeSpec[] = [
  {
    id: "ch-career-cse-debug",
    applicationSlug: "career-readiness",
    competencySlug: "interview-problem-solving",
    titleEn: "Junior Engineer / Bank MT Case & Viva Simulation",
    titleBn: "জুনিয়র ইঞ্জিনিয়ার / ব্যাংক এমটি ভাইভা অনুশীলন",
    scenarioEn:
      "An interviewer asks: 'Tell me about a time a system or plan you built failed under real constraints, how you diagnosed the root cause, and what you would change today.'",
    deliverablePromptEn:
      "Write your structured STAR + Trade-off response (Situation, Task, Root-Cause Diagnosis, Action, Measurable Result).",
    reflectionPromptEn:
      "Which part of your explanation relied on vague claims instead of verifiable facts?",
    estimatedMinutes: 15,
    niche: "CSE / BBA / Engineering",
  },
  {
    id: "ch-personal-english-pitch",
    applicationSlug: "personal-development",
    competencySlug: "structured-communication",
    titleEn: "90-Second Professional Introduction & Workplace Email",
    titleBn: "৯০-সেকেন্ডের পেশাদার পরিচিতি ও কর্মক্ষেত্রের ইমেইল",
    scenarioEn:
      "You are applying for a post-graduation role and need to introduce yourself clearly in English without memorizing robotic scripts.",
    deliverablePromptEn:
      "Draft your 90-second spoken introduction outline (3 bullet anchors) plus a concise 5-sentence follow-up email.",
    reflectionPromptEn:
      "If asked a follow-up question in Bangla or English, which claim in your intro would be hardest to defend?",
    estimatedMinutes: 12,
    niche: "Spoken English & Workplace Writing",
  },
  {
    id: "ch-critical-misinfo-audit",
    applicationSlug: "critical-thinking",
    competencySlug: "ai-media-literacy",
    titleEn: "AI Output & Viral Claim Verification Audit",
    titleBn: "এআই উত্তর ও ভাইরাল তথ্য যাচাই অনুশীলন",
    scenarioEn:
      "An AI assistant generates 3 statistics about youth employment in Bangladesh without citations for a presentation or BCS essay.",
    deliverablePromptEn:
      "Explain the exact verification steps you would take, what primary sources you would check, and how you would rewrite an unverified claim responsibly.",
    reflectionPromptEn:
      "Why is fluency of an AI response often mistaken for factual accuracy?",
    estimatedMinutes: 15,
    niche: "BCS / IELTS / AI Literacy for Teachers",
  },
  {
    id: "ch-learning-feynman-check",
    applicationSlug: "lifelong-learning",
    competencySlug: "self-directed-learning",
    titleEn: "Active Recall & Feynman Teach-Back Exercise",
    titleBn: "সক্রিয় স্মরণ ও সহজ ব্যাখ্যা অনুশীলন",
    scenarioEn:
      "You just studied a complex concept (e.g., SQL Indexing, Supply & Demand Elasticity, or Literature Review Synthesis) for an exam or career transition.",
    deliverablePromptEn:
      "Explain the concept in plain language (English or Bangla/Banglish) as if teaching a first-year student, and include one concrete failure case.",
    reflectionPromptEn:
      "Where did your explanation break down when you avoided textbook jargon?",
    estimatedMinutes: 15,
    niche: "University Exam / Reskilling",
  },
  {
    id: "ch-creative-mvp-sketch",
    applicationSlug: "creative-development",
    competencySlug: "creative-concept-prototyping",
    titleEn: "48-Hour Lean Prototype & Assumption Test",
    titleBn: "৪৮-ঘণ্টার লিন প্রোটোটাইপ ও অনুমান পরীক্ষা",
    scenarioEn:
      "Your student team wants to launch a campus or neighborhood service, but you have zero budget and 48 hours to validate demand.",
    deliverablePromptEn:
      "Define your riskiest assumption, describe a no-code/offline prototype you can test with 5 real users tomorrow, and state what result would prove you wrong.",
    reflectionPromptEn:
      "Which parts of this concept are 100% your original thinking vs. inspired by AI or existing products?",
    estimatedMinutes: 20,
    niche: "Student Entrepreneurs",
  },
];

export function clearUserChallengeSubmissions(userId: string): void {
  clearStoredChallenges(userId);
}

export function getChallengesByApp(appSlug: AppSlug): LearningChallengeSpec[] {
  return CORE_LEARNING_CHALLENGES.filter((c) => c.applicationSlug === appSlug);
}

export function submitLearningChallenge(params: {
  userId: string;
  challengeId: string;
  deliverableText: string;
  reflectionText: string;
  assistanceMode: AssistanceMode;
}) {
  const spec =
    CORE_LEARNING_CHALLENGES.find((c) => c.id === params.challengeId) ||
    CORE_LEARNING_CHALLENGES[0];

  const submissionId = `sub-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const completedAt = new Date().toISOString();

  saveStoredChallenge(params.userId, {
    id: submissionId,
    challengeId: spec.id,
    applicationSlug: spec.applicationSlug,
    deliverableText: params.deliverableText,
    reflectionText: params.reflectionText,
    assistanceMode: params.assistanceMode,
    completedAt,
  });

  const wordCount = params.deliverableText.trim().split(/\s+/).filter(Boolean).length;
  const reflectionWords = params.reflectionText.trim().split(/\s+/).filter(Boolean).length;
  const estimatedScore = Number(
    Math.min(4.8, 2.2 + Math.min(1.5, wordCount / 40) + Math.min(1.1, reflectionWords / 20)).toFixed(2)
  );

  const evidence = recordEvidence({
    userId: params.userId,
    applicationSlug: spec.applicationSlug,
    competencySlug: spec.competencySlug,
    sourceType: spec.applicationSlug === "creative-development" ? "prototype" : "challenge",
    sourceId: submissionId,
    assistanceMode: params.assistanceMode,
    conditionNotes: `Practical challenge + reflection (${params.assistanceMode})`,
    title: spec.titleEn,
    summary: params.deliverableText.trim().slice(0, 180),
    proficiencyDemonstrated: scoreToProficiencyLevel(estimatedScore),
    score: estimatedScore,
    provenance: {
      evaluatedBy: "self-plus-rubric",
      frameworkVersion: "v2.0.0-mvp",
    },
  });

  return {
    submissionId,
    challenge: spec,
    evidence,
    completedAt,
  };
}

export async function persistLearningChallengeSubmission(params: {
  userId: string;
  challengeId: string;
  deliverableText: string;
  reflectionText: string;
  assistanceMode: AssistanceMode;
  nicheTitle?: string;
  microNicheId?: string;
  microNicheTitle?: string;
}) {
  const spec =
    CORE_LEARNING_CHALLENGES.find((c) => c.id === params.challengeId) ||
    CORE_LEARNING_CHALLENGES[0];

  const submissionId = `sub-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const completedAt = new Date().toISOString();

  saveStoredChallenge(params.userId, {
    id: submissionId,
    challengeId: spec.id,
    applicationSlug: spec.applicationSlug,
    deliverableText: params.deliverableText,
    reflectionText: params.reflectionText,
    assistanceMode: params.assistanceMode,
    completedAt,
  });

  const wordCount = params.deliverableText.trim().split(/\s+/).filter(Boolean).length;
  const reflectionWords = params.reflectionText.trim().split(/\s+/).filter(Boolean).length;
  const estimatedScore = Number(
    Math.min(4.8, 2.2 + Math.min(1.5, wordCount / 40) + Math.min(1.1, reflectionWords / 20)).toFixed(2)
  );

  const evidence = await persistEvidence({
    userId: params.userId,
    applicationSlug: spec.applicationSlug,
    competencySlug: spec.competencySlug,
    nicheTitle: params.nicheTitle,
    microNicheId: params.microNicheId,
    microNicheTitle: params.microNicheTitle,
    sourceType: spec.applicationSlug === "creative-development" ? "prototype" : "challenge",
    sourceId: submissionId,
    assistanceMode: params.assistanceMode,
    conditionNotes: `Practical challenge + reflection (${params.assistanceMode})`,
    title: spec.titleEn,
    summary: params.deliverableText.trim().slice(0, 180),
    proficiencyDemonstrated: scoreToProficiencyLevel(estimatedScore),
    score: estimatedScore,
    provenance: {
      evaluatedBy: "self-plus-rubric",
      frameworkVersion: "v2.0.0-mvp",
    },
  });

  return {
    submissionId,
    challenge: spec,
    evidence,
    completedAt,
  };
}

export function getUserChallengeSubmissions(userId: string) {
  return getStoredChallenges(userId);
}
