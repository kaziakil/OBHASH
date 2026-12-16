/**
 * Engine 1: Human Capability Engine
 * Manages the OBHASH v2.0.0 competency taxonomy, 5-level proficiency model,
 * behavioral indicators, application/niche mappings, and user capability profiles.
 */

import { getPersistenceContext } from "../persistence";
import {
  clearStoredCompetencyProfiles,
  getStoredCompetencyMap,
  saveStoredCompetencyProfile,
} from "../guest-store";
import type {
  AppSlug,
  CompetencyDefinition,
  ProficiencyLevel,
  UserCompetencyRecord,
} from "../types";

export const CAPABILITY_FRAMEWORK_VERSION = "v2.0.0-mvp";

export const PROFICIENCY_DESCRIPTIONS: Record<ProficiencyLevel, { en: string; bn: string; minScore: number }> = {
  Emerging: {
    en: "Beginning awareness; relies heavily on templates or guidance.",
    bn: "প্রাথমিক ধারণা; কাঠামোগত নির্দেশনা বা সহায়তার ওপর নির্ভরশীল।",
    minScore: 1.0,
  },
  Developing: {
    en: "Demonstrates foundational understanding with occasional gaps.",
    bn: "মৌলিক ধারণা প্রদর্শন করে, তবে কিছু ক্ষেত্রে অনুশীলন প্রয়োজন।",
    minScore: 2.0,
  },
  Capable: {
    en: "Applies the capability reliably in familiar, structured contexts.",
    bn: "পরিচিত ও নির্ধারিত পরিবেশে নির্ভরযোগ্যভাবে দক্ষতা প্রয়োগ করে।",
    minScore: 3.0,
  },
  Proficient: {
    en: "Handles ambiguous, real-world problems independently with clear reasoning.",
    bn: "অস্পষ্ট ও বাস্তবসম্মত সমস্যা স্বাধীনভাবে ও যুক্তিসঙ্গতভাবে সমাধান করে।",
    minScore: 4.0,
  },
  Advanced: {
    en: "Synthesizes cross-domain insights, mentors others, and innovates independently.",
    bn: "বিভিন্ন ক্ষেত্রের জ্ঞান সমন্বয় করে এবং স্বাধীনভাবে নতুন সমাধান তৈরি করে।",
    minScore: 4.6,
  },
};

export const COMPETENCY_TAXONOMY: CompetencyDefinition[] = [
  // App 1: Career Readiness
  {
    slug: "role-readiness-articulation",
    applicationSlug: "career-readiness",
    nameEn: "Role Readiness & Competency Articulation",
    nameBn: "পেশাগত প্রস্তুতি ও দক্ষতা উপস্থাপন",
    definitionEn: "Ability to map personal skills to target roles (CSE, BBA, Engineering) and articulate concrete evidence.",
    definitionBn: "নিজের দক্ষতাকে নির্দিষ্ট চাকরির (সিএসই, বিবিএ, ইঞ্জিনিয়ারিং) সাথে মিলিয়ে প্রমাণসহ উপস্থাপন করার ক্ষমতা।",
    behavioralIndicators: {
      Emerging: "Lists generic skills without connecting them to role requirements.",
      Developing: "Identifies key role expectations but provides limited evidence.",
      Capable: "Maps skills to target role criteria with relevant project examples.",
      Proficient: "Articulates clear value, trade-offs, and measurable impact for interviews/vivas.",
      Advanced: "Adapts positioning across multiple roles and recovers strategically from rejections.",
    },
    relatedCompetencies: ["structured-communication", "analytical-reasoning"],
    niches: ["CSE Graduates", "BBA Bank & MT", "Engineering Industry", "Viva & Technical Interviews"],
    frameworkVersion: CAPABILITY_FRAMEWORK_VERSION,
    rubricStatus: "mvp-unvalidated",
  },
  {
    slug: "interview-problem-solving",
    applicationSlug: "career-readiness",
    nameEn: "Structured Interview & Viva Problem Solving",
    nameBn: "ইন্টারভিউ ও ভাইভা সমস্যা সমাধান",
    definitionEn: "Ability to break down technical, case, or viva questions calmly and reason aloud with clarity.",
    definitionBn: "টেকনিক্যাল, কেস বা ভাইভা প্রশ্ন ধাপে ধাপে বিশ্লেষণ করে স্পষ্টভাবে ব্যাখ্যা করার ক্ষমতা।",
    behavioralIndicators: {
      Emerging: "Jumps to fragmented answers without clarifying constraints.",
      Developing: "Attempts structured answers but struggles under follow-up probing.",
      Capable: "Clarifies assumptions and walks through a coherent solution.",
      Proficient: "Evaluates trade-offs, handles edge cases, and communicates concisely.",
      Advanced: "Demonstrates executive composure and adapts seamlessly to unexpected follow-ups.",
    },
    relatedCompetencies: ["argument-evidence-evaluation", "structured-communication"],
    niches: ["Bank & MT Viva", "Technical Interview Prep", "Post-Job Placement"],
    frameworkVersion: CAPABILITY_FRAMEWORK_VERSION,
    rubricStatus: "mvp-unvalidated",
  },

  // App 2: Personal Development
  {
    slug: "structured-communication",
    applicationSlug: "personal-development",
    nameEn: "Workplace Writing & Spoken Clarity",
    nameBn: "কর্মক্ষেত্রের লেখা ও স্পষ্ট যোগাযোগ",
    definitionEn: "Communicating ideas clearly in English and Bangla for interviews, emails, and team collaboration.",
    definitionBn: "ইন্টারভিউ, ইমেইল এবং দলীয় কাজের জন্য ইংরেজি ও বাংলায় স্পষ্টভাবে ভাব প্রকাশের দক্ষতা।",
    behavioralIndicators: {
      Emerging: "Messages are unclear, overly informal, or omit key context.",
      Developing: "Conveys basic intent but lacks structure or audience awareness.",
      Capable: "Writes and speaks clearly with appropriate tone and actionable next steps.",
      Proficient: "Tailors communication to stakeholders and resolves ambiguity proactively.",
      Advanced: "Inspires alignment across diverse teams with concise, empathetic communication.",
    },
    relatedCompetencies: ["role-readiness-articulation", "feedback-resilience"],
    niches: ["Spoken English for Interviews", "Workplace Writing"],
    frameworkVersion: CAPABILITY_FRAMEWORK_VERSION,
    rubricStatus: "mvp-unvalidated",
  },
  {
    slug: "feedback-resilience",
    applicationSlug: "personal-development",
    nameEn: "Ownership, Feedback & Self-Regulation",
    nameBn: "দায়িত্ববোধ, ফিডব্যাক গ্রহণ ও আত্ম-নিয়ন্ত্রণ",
    definitionEn: "Practicing ownership in teams, receiving constructive feedback without defensiveness, and setting realistic goals.",
    definitionBn: "দলে দায়িত্ব নেওয়া, গঠনমূলক সমালোচনা গ্রহণ এবং বাস্তবসম্মত ব্যক্তিগত লক্ষ্য নির্ধারণের ক্ষমতা।",
    behavioralIndicators: {
      Emerging: "Avoids accountability or reacts defensively to feedback.",
      Developing: "Accepts feedback passively without translating it into concrete actions.",
      Capable: "Identifies actionable adjustments from feedback and tracks personal goals.",
      Proficient: "Seeks feedback proactively, takes ownership of outcomes, and supports teammates.",
      Advanced: "Models psychological safety and sustains resilience through major transitions.",
    },
    relatedCompetencies: ["self-directed-learning", "role-readiness-articulation"],
    niches: ["Teamwork & Ownership", "Final-Year Goal Setting"],
    frameworkVersion: CAPABILITY_FRAMEWORK_VERSION,
    rubricStatus: "mvp-unvalidated",
  },

  // App 3: Critical Thinking
  {
    slug: "argument-evidence-evaluation",
    applicationSlug: "critical-thinking",
    nameEn: "Argument Analysis & Evidence Evaluation",
    nameBn: "যুক্তি বিশ্লেষণ ও প্রমাণ যাচাই",
    definitionEn: "Distinguishing claims from evidence, spotting logical fallacies, and weighing competing explanations.",
    definitionBn: "দাবি ও প্রমাণের পার্থক্য করা, যুক্তির ত্রুটি শনাক্ত এবং বিকল্প ব্যাখ্যা মূল্যায়নের দক্ষতা।",
    behavioralIndicators: {
      Emerging: "Accepts claims at face value or confuses opinion with evidence.",
      Developing: "Identifies obvious gaps but struggles to evaluate source reliability.",
      Capable: "Separates premises, evidence, and assumptions in structured arguments.",
      Proficient: "Constructs balanced, multi-perspective analyses (e.g., IELTS/BCS reasoning).",
      Advanced: "Evaluates complex systemic claims and exposes subtle cognitive biases.",
    },
    relatedCompetencies: ["ai-media-literacy", "interview-problem-solving"],
    niches: ["BCS Preliminary Reasoning", "IELTS Writing Arguments"],
    frameworkVersion: CAPABILITY_FRAMEWORK_VERSION,
    rubricStatus: "mvp-unvalidated",
  },
  {
    slug: "ai-media-literacy",
    applicationSlug: "critical-thinking",
    nameEn: "AI & Information Literacy",
    nameBn: "এআই ও তথ্য সাক্ষরতা",
    definitionEn: "Verifying AI-generated outputs, recognizing hallucinations/misinformation, and using AI responsibly.",
    definitionBn: "এআই-এর উত্তর যাচাই, ভুল তথ্য শনাক্তকরণ এবং দায়িত্বশীলভাবে এআই ব্যবহারের ক্ষমতা।",
    behavioralIndicators: {
      Emerging: "Copies AI outputs uncritically without verification.",
      Developing: "Notices obvious errors when prompted but lacks a verification habit.",
      Capable: "Cross-checks AI claims against primary evidence and discloses AI assistance.",
      Proficient: "Designs verification workflows and teaches safe AI literacy to peers/students.",
      Advanced: "Critically audits AI limitations, bias, and provenance across domains.",
    },
    relatedCompetencies: ["argument-evidence-evaluation", "self-directed-learning"],
    niches: ["AI Literacy for Teachers", "Bias & Misinformation Recognition"],
    frameworkVersion: CAPABILITY_FRAMEWORK_VERSION,
    rubricStatus: "mvp-unvalidated",
  },

  // App 4: Lifelong Learning
  {
    slug: "self-directed-learning",
    applicationSlug: "lifelong-learning",
    nameEn: "Self-Directed Study & Knowledge Retention",
    nameBn: "স্বাধীন অধ্যয়ন ও জ্ঞান ধারণ",
    definitionEn: "Planning study/reskilling pathways, testing recall actively, and applying concepts beyond passive reading.",
    definitionBn: "অধ্যয়ন ও রিস্কিলিং পরিকল্পনা, সক্রিয় অনুশীলন এবং বাস্তব প্রয়োগের মাধ্যমে জ্ঞান ধরে রাখার দক্ষতা।",
    behavioralIndicators: {
      Emerging: "Equates passive reading or video watching with mastery.",
      Developing: "Creates study plans inconsistently without testing retention.",
      Capable: "Uses active recall, spaced practice, and applied exercises to verify learning.",
      Proficient: "Adapts learning strategies across new domains (e.g., data/AI reskilling).",
      Advanced: "Designs independent research/learning systems and transfers knowledge rapidly.",
    },
    relatedCompetencies: ["ai-media-literacy", "feedback-resilience"],
    niches: ["University Exam & Admission Prep", "Thesis & Research", "Corporate Upskilling", "Reskilling"],
    frameworkVersion: CAPABILITY_FRAMEWORK_VERSION,
    rubricStatus: "mvp-unvalidated",
  },

  // App 5: Creative Development
  {
    slug: "creative-concept-prototyping",
    applicationSlug: "creative-development",
    nameEn: "Problem Discovery & Concept Prototyping",
    nameBn: "সমস্যা অনুসন্ধান ও প্রোটোটাইপ নির্মাণ",
    definitionEn: "Framing open-ended problems, generating diverse original alternatives, and iterating tangible prototypes.",
    definitionBn: "উন্মুক্ত সমস্যা চিহ্নিত করা, মৌলিক বিকল্প ধারণা তৈরি এবং পরীক্ষামূলক প্রোটোটাইপ নির্মাণের দক্ষতা।",
    behavioralIndicators: {
      Emerging: "Fixates on the first obvious idea without exploring alternatives.",
      Developing: "Generates multiple ideas but struggles to test or refine them.",
      Capable: "Frames user problems clearly and builds testable low-fidelity concepts.",
      Proficient: "Iterates prototypes using real feedback while preserving original human authorship.",
      Advanced: "Leads creative synthesis across constraints to deliver novel, viable solutions.",
    },
    relatedCompetencies: ["argument-evidence-evaluation", "role-readiness-articulation"],
    niches: ["Student Entrepreneurs & Prototypes"],
    frameworkVersion: CAPABILITY_FRAMEWORK_VERSION,
    rubricStatus: "mvp-unvalidated",
  },
];

export function clearUserCompetencyProfiles(userId: string): void {
  clearStoredCompetencyProfiles(userId);
}

export function scoreToProficiencyLevel(score: number): ProficiencyLevel {
  if (score >= 4.6) return "Advanced";
  if (score >= 4.0) return "Proficient";
  if (score >= 3.0) return "Capable";
  if (score >= 2.0) return "Developing";
  return "Emerging";
}

export function getCompetenciesByApp(appSlug: AppSlug): CompetencyDefinition[] {
  return COMPETENCY_TAXONOMY.filter((c) => c.applicationSlug === appSlug);
}

export function getCompetencyBySlug(slug: string): CompetencyDefinition | undefined {
  return COMPETENCY_TAXONOMY.find((c) => c.slug === slug);
}

export function getUserCompetencyProfiles(userId: string): UserCompetencyRecord[] {
  const existing = getStoredCompetencyMap(userId);
  return Object.values(existing);
}

export function upsertUserCompetencyRecord(record: UserCompetencyRecord): UserCompetencyRecord {
  saveStoredCompetencyProfile(record.userId, record.competencySlug, record);
  return record;
}

/**
 * Supabase-backed competency profile lookup with disclosed memory fallback when unconfigured.
 */
export async function fetchUserCompetencyProfiles(userId?: string): Promise<UserCompetencyRecord[]> {
  const ctx = await getPersistenceContext();
  if (ctx.mode === "unauthenticated") {
    return [];
  }
  const targetUserId = userId || ctx.userId;

  if (ctx.mode === "supabase") {
    const { data, error } = await ctx.supabase
      .from("user_competency_profiles")
      .select("*")
      .eq("user_id", targetUserId);

    if (!error && data) {
      return data.map((row) => ({
        userId: row.user_id,
        competencySlug: row.competency_slug,
        proficiencyLevel: row.proficiency_level as ProficiencyLevel,
        independentScore: Number(row.independent_score ?? 0),
        aiAssistedScore: Number(row.ai_assisted_score ?? 0),
        evidenceCount: row.evidence_count,
        lastAssessedAt: row.last_assessed_at ?? row.updated_at,
      }));
    }
  }

  return getUserCompetencyProfiles(targetUserId);
}

/**
 * Supabase-backed competency profile upsert with disclosed memory fallback when unconfigured.
 */
export async function persistUserCompetencyRecord(
  record: UserCompetencyRecord
): Promise<UserCompetencyRecord> {
  const ctx = await getPersistenceContext();
  if (ctx.mode === "supabase") {
    await ctx.supabase.from("user_competency_profiles").upsert(
      {
        user_id: ctx.userId,
        competency_slug: record.competencySlug,
        proficiency_level: record.proficiencyLevel,
        independent_score: record.independentScore,
        ai_assisted_score: record.aiAssistedScore,
        evidence_count: record.evidenceCount,
        last_assessed_at: record.lastAssessedAt,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,competency_slug" }
    );
  }

  return upsertUserCompetencyRecord(record);
}
