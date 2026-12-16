import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { PROFICIENCY_LEVELS } from "../src/core/types";
import {
  COMPETENCY_TAXONOMY,
  scoreToProficiencyLevel,
  getCompetenciesByApp,
} from "../src/core/capability";
import { evaluateAssessmentAttempt } from "../src/core/assessment";
import {
  recordEvidence,
  getUserEvidence,
  buildIndependenceProfile,
} from "../src/core/evidence";
import {
  analyzeCompetencyGaps,
  getPersonalizedRecommendations,
} from "../src/core/personalization";
import {
  CORE_LEARNING_CHALLENGES,
  submitLearningChallenge,
} from "../src/core/learning";
import { OBHASH_APPLICATIONS, getAllMicroNiches } from "../src/apps/registry";
import { MICRO_NICHE_PROMPTS } from "../src/apps/micro-niche-prompts";
import {
  evaluateDocsAccess,
  verifyDocsAdminPasscode,
  getDocsAccessConfig,
} from "../src/lib/docs/access-store";

describe("OBHASH v2.0.0 — Security & Access Control", () => {
  it("never exposes admin passcodes in public docs access config", () => {
    const config = getDocsAccessConfig();
    assert.equal(config.adminBypassPasscode, undefined);
    assert.equal(config.superAdminPasscode, undefined);

    const access = evaluateDocsAccess();
    assert.equal(access.config.adminBypassPasscode, undefined);
    assert.equal(access.config.superAdminPasscode, undefined);
  });

  it("rejects hardcoded legacy passcodes when env vars are unset", () => {
    const res = verifyDocsAdminPasscode("obhash-admin-2026");
    assert.equal(res.isAdmin, false);
    assert.equal(res.isSuperAdmin, false);
  });
});

describe("OBHASH v2.0.0 — Five Applications & Six Core Engines", () => {
  it("registers all five official OBHASH v2.0.0 applications", () => {
    assert.equal(OBHASH_APPLICATIONS.length, 5);
    const slugs = OBHASH_APPLICATIONS.map((a) => a.slug);
    assert.deepEqual(slugs, [
      "career-readiness",
      "personal-development",
      "critical-thinking",
      "lifelong-learning",
      "creative-development",
    ]);

    const totalNiches = OBHASH_APPLICATIONS.reduce((sum, a) => sum + a.niches.length, 0);
    const allMicroNiches = getAllMicroNiches();
    assert.equal(totalNiches, 11);
    assert.equal(allMicroNiches.length, 24);
    for (const micro of allMicroNiches) {
      assert.ok(
        COMPETENCY_TAXONOMY.some((c) => c.slug === micro.competencySlug),
        `Invalid competencySlug for micro-niche ${micro.id}`
      );
      assert.ok(micro.learningObjectiveEn.length > 10);
      assert.ok(micro.evidenceRequirementEn.length > 10);

      const pack = MICRO_NICHE_PROMPTS[micro.id];
      assert.ok(pack, `Missing MicroNichePromptPack for ${micro.id}`);
      assert.ok(pack.assessmentPromptEn.length > 20);
      assert.ok(/[\u0980-\u09FF]/.test(pack.assessmentPromptBn), `Missing Bangla assessmentPromptBn for ${micro.id}`);
      assert.equal(pack.evaluationCriteriaEn.length, 3);
      assert.equal(pack.evaluationCriteriaBn.length, 3);
      assert.ok(/[\u0980-\u09FF]/.test(pack.challengeScenarioBn), `Missing Bangla challengeScenarioBn for ${micro.id}`);
    }

    const uniquePrompts = new Set(
      allMicroNiches.map((m) => MICRO_NICHE_PROMPTS[m.id].assessmentPromptEn)
    );
    assert.equal(uniquePrompts.size, 24, "All 24 micro-niches must have distinct assessment prompts");
  });

  it("defines 5 proficiency levels and competencies for every application", () => {
    assert.equal(PROFICIENCY_LEVELS.length, 5);
    for (const app of OBHASH_APPLICATIONS) {
      const comps = getCompetenciesByApp(app.slug);
      assert.ok(comps.length >= 1, `Expected competencies for ${app.slug}`);
    }
    assert.equal(scoreToProficiencyLevel(1.2), "Emerging");
    assert.equal(scoreToProficiencyLevel(2.5), "Developing");
    assert.equal(scoreToProficiencyLevel(3.4), "Capable");
    assert.equal(scoreToProficiencyLevel(4.2), "Proficient");
    assert.equal(scoreToProficiencyLevel(4.8), "Advanced");
  });

  it("tracks independent vs AI-assisted evidence separately in Independence Profile", () => {
    const testUser = `test-user-${Date.now()}`;
    recordEvidence({
      userId: testUser,
      applicationSlug: "critical-thinking",
      competencySlug: "argument-evidence-evaluation",
      sourceType: "assessment",
      sourceId: "att-1",
      assistanceMode: "independent",
      conditionNotes: "No AI",
      title: "Claim Analysis",
      summary: "Evaluated assumptions clearly",
      proficiencyDemonstrated: "Proficient",
      score: 4.2,
      provenance: { evaluatedBy: "simulated-rubric", frameworkVersion: "v2.0.0-mvp" },
    });

    recordEvidence({
      userId: testUser,
      applicationSlug: "career-readiness",
      competencySlug: "role-readiness-articulation",
      sourceType: "challenge",
      sourceId: "ch-1",
      assistanceMode: "ai_assisted",
      conditionNotes: "With AI Coach",
      title: "CSE Viva Prep",
      summary: "Drafted STAR response",
      proficiencyDemonstrated: "Capable",
      score: 3.5,
      provenance: { evaluatedBy: "self-plus-rubric", frameworkVersion: "v2.0.0-mvp" },
    });

    const profile = buildIndependenceProfile(testUser);
    assert.equal(profile.totalEvidenceCount, 2);
    assert.equal(profile.independentCount, 1);
    assert.equal(profile.aiAssistedCount, 1);

    const ctDim = profile.dimensions.find(
      (d) => d.competencySlug === "argument-evidence-evaluation"
    );
    assert.equal(ctDim?.verificationStatus, "independently-verified");

    const careerDim = profile.dimensions.find(
      (d) => d.competencySlug === "role-readiness-articulation"
    );
    assert.equal(careerDim?.verificationStatus, "ai-assisted-only");
  });

  it("records challenge submissions and generates deterministic recommendations", () => {
    const testUser = `test-learner-${Date.now()}`;
    assert.equal(CORE_LEARNING_CHALLENGES.length, 5);

    const submission = submitLearningChallenge({
      userId: testUser,
      challengeId: "ch-creative-mvp-sketch",
      deliverableText:
        "We will test a campus textbook exchange using a simple Google Form and WhatsApp group with 5 students tomorrow.",
      reflectionText:
        "The core assumption about delivery trust is 100% original from our campus interviews.",
      assistanceMode: "independent",
    });

    assert.ok(submission.submissionId.startsWith("sub-"));
    assert.equal(getUserEvidence(testUser, "creative-development").length, 1);

    const gaps = analyzeCompetencyGaps(testUser);
    assert.equal(gaps.length, COMPETENCY_TAXONOMY.length);

    const recs = getPersonalizedRecommendations(testUser, 3);
    assert.ok(recs.length >= 1);
  });

  it("evaluates assessment attempts via Engine 3 with transparent simulated fallback", async () => {
    const testUser = `test-assess-${Date.now()}`;
    const result = await evaluateAssessmentAttempt({
      userId: testUser,
      templateId: "assess-critical-bcs-ielts",
      responseText:
        "Because AI grading lacks contextual judgment for creative essays, universities should pilot hybrid portfolios first. For example, a 1-semester CSE pilot with human moderation would provide concrete evidence of trade-offs.",
      assistanceMode: "independent",
    });

    assert.equal(result.applicationSlug, "critical-thinking");
    assert.equal(result.assistanceMode, "independent");
    assert.equal(result.meta.mode, "simulated");
    assert.ok(result.score >= 2.0 && result.score <= 5.0);
    assert.equal(getUserEvidence(testUser, "critical-thinking").length, 1);
  });

  it("generates Bangla deterministic rubric feedback when lang is bn", async () => {
    const testUser = `test-bn-${Date.now()}`;
    const result = await evaluateAssessmentAttempt({
      userId: testUser,
      templateId: "assess-critical-bcs-ielts",
      responseText:
        "কারণ এআই সবসময় সঠিক তথ্য দেয় না, তাই প্রমাণ যাচাই করে সিদ্ধান্ত নেওয়া জরুরি। উদাহরণ হিসেবে আমাদের ক্লাস প্রজেক্টে আমরা প্রাথমিক সূত্র যাচাই করেছি।",
      assistanceMode: "independent",
      lang: "bn",
    });

    assert.equal(result.meta.mode, "simulated");
    assert.ok(/[\u0980-\u09FF]/.test(result.strengths[0]));
    assert.ok(/[\u0980-\u09FF]/.test(result.nextStepGuidance));
  });
});
