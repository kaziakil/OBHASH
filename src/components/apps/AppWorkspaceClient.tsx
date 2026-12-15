"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { LazyMotion, domAnimation, m } from "framer-motion";
import { useLanguage } from "@/lib/i18n/context";
import { MOTION_EASE, useMotionPreference } from "@/lib/motion";
import { AppEmblem, WorkflowStatePill } from "@/components/shared/AppVisuals";
import { AnimatedProgressBar, TabPanelTransition } from "@/components/shared/MotionPrimitives";
import { GlassCard, Pill, Tag } from "@/components/ui";
import { useToast } from "@/components/ui/Toast";
import { useAppShell } from "@/components/shell/AppShellContext";
import type { AppDefinition, MicroNicheSpec } from "@/apps/registry";
import type {
  AssistanceMode,
  CompetencyDefinition,
  EvidenceRecord,
} from "@/core/types";
import type {
  AssessmentEvaluationResult,
  AssessmentTemplate,
} from "@/core/assessment";
import type { CompetencyGapItem } from "@/core/personalization";
import type { LearningChallengeSpec } from "@/core/learning";
import {
  runAppAssessmentAction,
  submitAppChallengeAction,
  recordFollowUpDemonstrationAction,
} from "@/apps/actions";
import { MICRO_NICHE_PROMPTS } from "@/apps/micro-niche-prompts";

interface Props {
  app: AppDefinition;
  initialMicroNicheId?: string;
  initialState: {
    userId: string;
    competencies: CompetencyDefinition[];
    templates: AssessmentTemplate[];
    challenges: LearningChallengeSpec[];
    evidence: EvidenceRecord[];
    gaps: CompetencyGapItem[];
    recentAssessments: AssessmentEvaluationResult[];
  };
}

export function AppWorkspaceClient({
  app,
  initialMicroNicheId,
  initialState,
}: Props) {
  const { lang } = useLanguage();
  const allMicroNiches: MicroNicheSpec[] = app.niches.flatMap(
    (n) => n.microNiches
  );
  const [selectedMicroNicheId, setSelectedMicroNicheId] = useState(
    initialMicroNicheId || allMicroNiches[0]?.id || ""
  );
  const selectedMicroNiche =
    allMicroNiches.find((m) => m.id === selectedMicroNicheId) ||
    allMicroNiches[0];
  const promptPack = selectedMicroNiche
    ? MICRO_NICHE_PROMPTS[selectedMicroNiche.id]
    : undefined;

  const [activeTab, setActiveTab] = useState<
    "assess" | "pathway" | "challenge" | "evidence"
  >("assess");

  // Assessment state
  const template =
    initialState.templates.find(
      (t) => t.id === selectedMicroNiche?.templateId
    ) || initialState.templates[0];
  const [assistanceMode, setAssistanceMode] =
    useState<AssistanceMode>("independent");
  const [modeAnnouncement, setModeAnnouncement] = useState("");
  const [responseText, setResponseText] = useState("");
  const [assessLoading, setAssessLoading] = useState(false);
  const [assessError, setAssessError] = useState<string | null>(null);
  const [latestAssessment, setLatestAssessment] =
    useState<AssessmentEvaluationResult | null>(
      initialState.recentAssessments[0] || null
    );
  const [independentAttempt, setIndependentAttempt] =
    useState<AssessmentEvaluationResult | null>(
      initialState.recentAssessments.find((a) => a.assistanceMode === "independent") || null
    );
  const [aiAssistedAttempt, setAiAssistedAttempt] =
    useState<AssessmentEvaluationResult | null>(
      initialState.recentAssessments.find((a) => a.assistanceMode === "ai_assisted") || null
    );
  const [independentResponseExcerpt, setIndependentResponseExcerpt] = useState("");
  const [aiAssistedResponseExcerpt, setAiAssistedResponseExcerpt] = useState("");
  const [aiNoticeReflection, setAiNoticeReflection] = useState("");
  const [aiNoticeSaved, setAiNoticeSaved] = useState(false);

  const { showToast } = useToast();
  const { setHasUnsavedWork, setActivityProgress, setActivityMode } = useAppShell();
  const { reduced } = useMotionPreference();
  const [aiThinking, setAiThinking] = useState(false);
  const [typedGuidanceCount, setTypedGuidanceCount] = useState<number>(Infinity);
  const [verifiedMilestoneName, setVerifiedMilestoneName] = useState<string | null>(null);

  useEffect(() => {
    setActivityMode(assistanceMode);
  }, [assistanceMode, setActivityMode]);

  // Challenge state
  const challenge =
    initialState.challenges.find(
      (c) => c.id === selectedMicroNiche?.challengeId
    ) || initialState.challenges[0];
  const [deliverableText, setDeliverableText] = useState("");
  const [reflectionText, setReflectionText] = useState("");
  const [challengeMode, setChallengeMode] =
    useState<AssistanceMode>("independent");
  const [challengeLoading, setChallengeLoading] = useState(false);
  const [challengeError, setChallengeError] = useState<string | null>(null);
  const [challengeSuccess, setChallengeSuccess] = useState<string | null>(null);

  // Follow-up demonstration state (Creative Iteration / Lifelong Retention Check)
  const [followUpNotes, setFollowUpNotes] = useState("");
  const [followUpLoading, setFollowUpLoading] = useState(false);
  const [followUpSuccess, setFollowUpSuccess] = useState<string | null>(null);
  const [followUpError, setFollowUpError] = useState<string | null>(null);

  // Evidence state
  const [evidenceList, setEvidenceList] = useState<EvidenceRecord[]>(
    initialState.evidence
  );

  useEffect(() => {
    const dirty =
      responseText.trim().length > 0 ||
      deliverableText.trim().length > 0 ||
      reflectionText.trim().length > 0;
    setHasUnsavedWork(dirty);
    return () => setHasUnsavedWork(false);
  }, [responseText, deliverableText, reflectionText, setHasUnsavedWork]);

  useEffect(() => {
    setActivityProgress(evidenceList.length > 0 ? 100 : latestAssessment ? 45 : 10);
  }, [evidenceList.length, latestAssessment, setActivityProgress]);

  const handleAssessmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!template) return;
    setAssessLoading(true);
    setAssessError(null);

    try {
      const res = await runAppAssessmentAction({
        templateId: template.id,
        responseText,
        assistanceMode,
        nicheTitle: selectedMicroNiche?.nicheTitle,
        microNicheId: selectedMicroNiche?.id,
        microNicheTitle: selectedMicroNiche?.titleEn,
        lang,
        customPrompt:
          lang === "bn" ? promptPack?.assessmentPromptBn : promptPack?.assessmentPromptEn,
        customRubricCriteria: promptPack
          ? lang === "bn"
            ? promptPack.evaluationCriteriaBn
            : promptPack.evaluationCriteriaEn
          : selectedMicroNiche
          ? [selectedMicroNiche.assessmentFocusEn, selectedMicroNiche.evidenceRequirementEn]
          : undefined,
      });
      if (!res.success) {
        setAssessError(res.error);
      } else {
        setLatestAssessment(res.data);
        window.dispatchEvent(new CustomEvent("obhash:evidence-landed"));
        if (res.data.assistanceMode === "independent") {
          setModeAnnouncement(
            "Independent attempt saved. AI help panel is now unlocked."
          );
          if (res.data.score >= 3.0) {
            setVerifiedMilestoneName(selectedMicroNiche?.titleEn || template.titleEn);
            setTimeout(() => setVerifiedMilestoneName(null), 5000);
          }
        }
        if (!reduced) {
          setAiThinking(true);
          setTypedGuidanceCount(0);
          setTimeout(() => {
            setAiThinking(false);
            const total = res.data.nextStepGuidance.length;
            let count = 0;
            const iv = setInterval(() => {
              count += 4;
              setTypedGuidanceCount(count);
              if (count >= total) clearInterval(iv);
            }, 22);
          }, 600);
        } else {
          setAiThinking(false);
          setTypedGuidanceCount(Infinity);
        }
        showToast(
          res.data.assistanceMode === "independent"
            ? "Saved as Independent evidence"
            : "Saved as AI-Assisted evidence",
          res.data.assistanceMode === "independent" ? "independent" : "ai_assisted"
        );
        try {
          const activityTitle = selectedMicroNiche?.titleEn || template.titleEn;
          const activityHref = selectedMicroNiche?.id
            ? `/apps/${app.slug}?niche=${selectedMicroNiche.id}`
            : `/apps/${app.slug}`;
          localStorage.setItem(
            "obhash_last_activity",
            JSON.stringify({ title: activityTitle, href: activityHref })
          );
          window.dispatchEvent(new Event("obhash:activity-updated"));
        } catch {
          // Ignore storage errors
        }
        if (res.data.assistanceMode === "independent") {
          setIndependentAttempt(res.data);
          setIndependentResponseExcerpt(responseText.trim());
        } else {
          setAiAssistedAttempt(res.data);
          setAiAssistedResponseExcerpt(responseText.trim());
        }
        const newEvId = res.data.evidenceId || res.data.attemptId;
        setEvidenceList((prev) => {
          const filtered = prev.filter(
            (e) => e.id !== newEvId && e.sourceId !== res.data.attemptId
          );
          return [
            {
              id: newEvId,
              userId: res.data.userId,
              applicationSlug: res.data.applicationSlug,
              competencySlug: res.data.competencySlug,
              nicheTitle: selectedMicroNiche?.nicheTitle,
              microNicheId: selectedMicroNiche?.id,
              microNicheTitle: selectedMicroNiche?.titleEn,
              sourceType: "assessment",
              sourceId: res.data.attemptId,
              assistanceMode: res.data.assistanceMode,
              conditionNotes: `${res.data.attemptType} assessment (${res.data.assistanceMode})`,
              title: template.titleEn,
              summary: res.data.strengths[0] || "Assessment completed",
              proficiencyDemonstrated: res.data.proficiencyLevel,
              score: res.data.score,
              provenance: {
                evaluatedBy:
                  res.data.meta.mode === "live" ? "live-ai" : "simulated-rubric",
                frameworkVersion: "v2.0.0-mvp",
              },
              createdAt: res.data.createdAt,
            },
            ...filtered,
          ];
        });
      }
    } catch {
      setAssessError("Failed to evaluate assessment. Please try again.");
    } finally {
      setAssessLoading(false);
    }
  };

  const handleChallengeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!challenge) return;
    setChallengeLoading(true);
    setChallengeError(null);
    setChallengeSuccess(null);

    try {
      const res = await submitAppChallengeAction({
        challengeId: challenge.id,
        deliverableText,
        reflectionText,
        assistanceMode: challengeMode,
        nicheTitle: selectedMicroNiche?.nicheTitle,
        microNicheId: selectedMicroNiche?.id,
        microNicheTitle: selectedMicroNiche?.titleEn,
      });
      if (!res.success) {
        setChallengeError(res.error);
      } else {
        setChallengeSuccess(
          `Challenge recorded (${res.data.evidence.proficiencyDemonstrated}, ${res.data.evidence.assistanceMode}). Added to your Evidence, Independence Profile, and Portfolio.`
        );
        setEvidenceList((prev) => [res.data.evidence, ...prev]);
        setDeliverableText("");
        setReflectionText("");
      }
    } catch {
      setChallengeError("Failed to submit challenge. Please try again.");
    } finally {
      setChallengeLoading(false);
    }
  };

  const handleFollowUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMicroNiche) return;
    setFollowUpLoading(true);
    setFollowUpError(null);
    setFollowUpSuccess(null);

    const isCreative = app.slug === "creative-development";
    try {
      const res = await recordFollowUpDemonstrationAction({
        applicationSlug: app.slug,
        competencySlug: selectedMicroNiche.competencySlug,
        sourceType: isCreative ? "prototype" : "retention_check",
        title: isCreative
          ? `Prototype v2 Iteration — ${selectedMicroNiche.titleEn}`
          : `Closed-Book Retention Check — ${selectedMicroNiche.titleEn}`,
        notes: followUpNotes,
        assistanceMode: "independent",
        nicheTitle: selectedMicroNiche.nicheTitle,
        microNicheId: selectedMicroNiche.id,
        microNicheTitle: selectedMicroNiche.titleEn,
      });
      if (!res.success) {
        setFollowUpError(res.error);
      } else {
        setFollowUpSuccess(
          isCreative
            ? "Prototype v2 iteration logged as independent evidence."
            : "Closed-book retention check logged as independent evidence."
        );
        setEvidenceList((prev) => [res.data, ...prev]);
        setFollowUpNotes("");
      }
    } catch {
      setFollowUpError("Failed to record follow-up demonstration.");
    } finally {
      setFollowUpLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header Banner */}
      <section
        className={`rounded-2xl border p-6 sm:p-8 obhash-card ${app.accentClass}`}
        style={{ viewTransitionName: `studio-card-${app.slug}` }}
      >
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <AppEmblem slug={app.slug} className="w-9 h-9" />
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${app.badgeClass}`}
              >
                App {app.number}
              </span>
              <span className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                {app.slug === "career-readiness"
                  ? "Career Readiness Studio"
                  : app.slug === "personal-development"
                  ? "Communication & Reflection Studio"
                  : app.slug === "critical-thinking"
                  ? "Reasoning & Evidence Lab"
                  : app.slug === "lifelong-learning"
                  ? "Active Learning & Retention Studio"
                  : "Discovery & Prototyping Lab"}
              </span>
              <WorkflowStatePill
                state={
                  evidenceList.length > 0
                    ? "evidence_demonstrated"
                    : latestAssessment
                    ? "in_progress"
                    : "not_started"
                }
              />
            </div>
            <h1 className="font-editorial text-2xl sm:text-4xl font-semibold tracking-tight text-[#141413] dark:text-[#F4F1EA]">
              {lang === "bn" ? app.nameBn : app.nameEn}
            </h1>
            <p className="text-sm sm:text-base text-zinc-700 dark:text-zinc-300">
              {lang === "bn" ? app.purposeBn : app.purposeEn}
            </p>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 pt-1">
              <strong>{lang === "bn" ? "নীতিমালা:" : "Design Principle:"}</strong>{" "}
              {app.guardrailNote}
            </p>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            <Link
              href="/apps"
              className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 hover:border-[#0F5257] transition-colors"
            >
              {lang === "bn" ? "সব অ্যাপ ও নিশ" : "All Niches"}
            </Link>
            <Link
              href="/coach"
              className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 hover:border-[#0F5257] transition-colors"
            >
              {lang === "bn" ? "এআই সহায়ক" : "Ask AI Companion"}
            </Link>
            <Link
              href="/growth/independence"
              className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#0F5257] text-white hover:bg-[#0B3E42] transition-colors"
            >
              {lang === "bn" ? "স্বাধীনতা প্রোফাইল" : "Independence Profile"}
            </Link>
          </div>
        </div>

        {/* Flagship Journey Stepper */}
        <div className="mt-6 pt-5 border-t border-zinc-200/70 dark:border-zinc-800/70">
          <p className="text-[13px] font-bold tracking-normal text-zinc-500 mb-2.5">
            {lang === "bn" ? "ফ্ল্যাগশিপ যাত্রা" : "Flagship Journey"}
          </p>
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {app.flagshipJourney.map((step, idx) => (
              <React.Fragment key={step}>
                <span className="px-2.5 py-1 rounded-md bg-white/80 dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 font-medium text-zinc-800 dark:text-zinc-200">
                  {idx + 1}. {step}
                </span>
                {idx < app.flagshipJourney.length - 1 && (
                  <span className="text-zinc-400">→</span>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </section>

      {/* Niche & Micro-Niche Selector + Mapped Contract */}
      <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#161421] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5 flex-1">
            <label
              htmlFor="niche-select"
              className="block text-xs font-bold tracking-normal text-zinc-500"
            >
              {lang === "bn"
                ? "১. আপনার লক্ষ্য ও মাইক্রো-নিশ নির্বাচন করুন"
                : "1. Select Your Target Niche / Micro-Niche"}
            </label>
            <select
              id="niche-select"
              value={selectedMicroNicheId}
              onChange={(e) => setSelectedMicroNicheId(e.target.value)}
              className="w-full sm:max-w-xl rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#0F5257]"
            >
              {app.niches.map((group) => (
                <optgroup key={group.title} label={group.title}>
                  {group.microNiches.map((micro) => (
                    <option key={micro.id} value={micro.id}>
                      {lang === "bn" ? micro.titleBn : micro.titleEn}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
          {selectedMicroNiche && (
            <span className="px-3 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 text-xs font-semibold text-zinc-700 dark:text-zinc-300 self-start sm:self-auto">
              Niche: {selectedMicroNiche.nicheTitle}
            </span>
          )}
        </div>

        {selectedMicroNiche && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-zinc-100 dark:border-zinc-800 text-xs">
            <div className="rounded-xl bg-zinc-50 dark:bg-zinc-900/60 p-3">
              <span className="font-bold text-zinc-500 text-xs block">
                Learning Objective
              </span>
              <p className="text-zinc-800 dark:text-zinc-200 mt-1">
                {selectedMicroNiche.learningObjectiveEn}
              </p>
            </div>
            <div className="rounded-xl bg-zinc-50 dark:bg-zinc-900/60 p-3">
              <span className="font-bold text-zinc-500 text-xs block">
                Assessment Focus
              </span>
              <p className="text-zinc-800 dark:text-zinc-200 mt-1">
                {selectedMicroNiche.assessmentFocusEn}
              </p>
            </div>
            <div className="rounded-xl bg-zinc-50 dark:bg-zinc-900/60 p-3">
              <span className="font-bold text-zinc-500 text-xs block">
                Evidence Requirement
              </span>
              <p className="text-zinc-800 dark:text-zinc-200 mt-1">
                {selectedMicroNiche.evidenceRequirementEn}
              </p>
              {selectedMicroNiche.mvpScope === "learner-mvp-institutional-deferred" && (
                <p className="text-[13px] text-amber-700 dark:text-amber-300 mt-1.5 font-semibold">
                  Note: Multi-tenant institutional placement dashboard is deferred post-MVP; learner readiness artifact is active.
                </p>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Workspace Navigation Tabs + Studio Momentum */}
      <div className="space-y-2.5 border-b border-zinc-200 dark:border-zinc-800 pb-3">
        <div className="flex items-center justify-between gap-4 text-[13px] text-zinc-500">
          <span>
            {lang === "bn" ? "স্টুডিও অগ্রগতি" : "Studio Momentum"}
          </span>
          <span className="tabular-nums">
            {evidenceList.length > 0
              ? "3 / 3"
              : latestAssessment
              ? "1 / 3"
              : "0 / 3"}{" "}
            {lang === "bn" ? "ধাপ সম্পন্ন" : "milestones"}
          </span>
        </div>
        <AnimatedProgressBar
          percent={evidenceList.length > 0 ? 100 : latestAssessment ? 40 : 8}
          label="Studio workflow progress"
          barClassName="bg-[#1B3B6F] dark:bg-[#7DA2E3]"
        />
        <div className="flex flex-wrap gap-2 pt-1">
          {(
            [
              { id: "assess", en: "2. Diagnostic Assessment", bn: "২. মূল্যায়ন" },
              { id: "pathway", en: "3. Gaps & Pathway", bn: "৩. ঘাটতি ও পথ" },
              { id: "challenge", en: "4. Practical Challenge", bn: "৪. অনুশীলন চ্যালেঞ্জ" },
              {
                id: "evidence",
                en: `5. Evidence (${evidenceList.length})`,
                bn: `৫. প্রমাণ (${evidenceList.length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`motion-press px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                activeTab === tab.id
                  ? "bg-[#1B3B6F] text-white dark:bg-[#7DA2E3] dark:text-[#111110]"
                  : "bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-800"
              }`}
            >
              {lang === "bn" ? tab.bn : tab.en}
            </button>
          ))}
        </div>
      </div>

      <TabPanelTransition panelKey={activeTab}>
      {/* Persistent Mode Indicator + Screen-Reader Live Announcement */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[var(--ai-radius-row)] border border-[var(--ai-panel-border)] bg-[var(--ai-panel)] px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-semibold text-[var(--ai-muted)]">
            {lang === "bn" ? "বর্তমান মোড:" : "Current Mode:"}
          </span>
          <Pill variant={assistanceMode === "independent" ? "independent" : "ai_assisted"}>
            {assistanceMode === "independent"
              ? lang === "bn"
                ? "স্বাধীন"
                : "Independent"
              : lang === "bn"
              ? "এআই-সহায়ক"
              : "AI-assisted"}
          </Pill>
        </div>
        <span className="sr-only" role="status" aria-live="polite">
          {modeAnnouncement}
        </span>
        <span className="text-[13px] text-[var(--ai-muted)]">
          {assistanceMode === "independent"
            ? lang === "bn"
              ? "প্রথমে নিজে চেষ্টা করুন — এআই সহায়তা আনলক হবে জমা দেওয়ার পর।"
              : "Work on your own first — AI help unlocks after your first attempt."
            : lang === "bn"
            ? "এআই-সহায়ক মোড সক্রিয় — নতুন জমা আলাদাভাবে সংরক্ষিত হবে।"
            : "AI-assisted active — new submissions are tagged separately."}
        </span>
      </div>

      {/* Tab 1: Assessment */}
      {activeTab === "assess" && template && (
        <div className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <form
            onSubmit={handleAssessmentSubmit}
            className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#161421] p-6 space-y-4"
          >
            <div>
              <span className="text-[13px] font-bold tracking-normal text-[#0F5257] dark:text-teal-300">
                {lang === "bn"
                  ? selectedMicroNiche?.titleBn || template.nicheTag
                  : selectedMicroNiche?.titleEn || template.nicheTag}
              </span>
              <h2 className="text-lg font-bold text-zinc-900 dark:text-white mt-1">
                {lang === "bn" ? template.titleBn : template.titleEn}
              </h2>
              <p className="text-sm text-zinc-600 dark:text-zinc-300 mt-2">
                {lang === "bn"
                  ? promptPack?.assessmentPromptBn || template.promptBn
                  : promptPack?.assessmentPromptEn || template.promptEn}
              </p>
              {promptPack && (
                <div className="mt-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 p-3 space-y-1.5 text-xs">
                  <p className="font-bold text-zinc-700 dark:text-zinc-200">
                    {lang === "bn" ? "মূল্যায়নের মানদণ্ড:" : "Evaluation Criteria:"}
                  </p>
                  <ul className="list-disc pl-4 space-y-0.5 text-zinc-600 dark:text-zinc-400">
                    {(lang === "bn" ? promptPack.evaluationCriteriaBn : promptPack.evaluationCriteriaEn).map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                  <p className="text-[13px] text-[#0F5257] dark:text-teal-300 pt-1">
                    <strong>{lang === "bn" ? "নির্দেশনা:" : "Guidance:"}</strong>{" "}
                    {lang === "bn" ? promptPack.learningGuidanceBn : promptPack.learningGuidanceEn}
                  </p>
                </div>
              )}
            </div>

            <div>
              <label
                htmlFor="assessment-response"
                className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5"
              >
                {lang === "bn"
                  ? "আপনার উত্তর (বাংলা, ইংরেজি বা বাংলিশে লিখুন)"
                  : "Your Response (English, Bangla, or Banglish)"}
              </label>
              <textarea
                id="assessment-response"
                rows={6}
                value={responseText}
                onChange={(e) => setResponseText(e.target.value)}
                placeholder="Explain your reasoning, evidence, and trade-offs..."
                className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ai-independent)]"
              />
            </div>

            {assessError && (
              <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
                {assessError}
              </p>
            )}

            <button
              type="submit"
              disabled={assessLoading}
              className={`motion-press w-full py-2.5 px-4 rounded-full text-sm font-bold transition-colors disabled:opacity-50 ${
                assistanceMode === "independent"
                  ? "bg-[var(--ai-independent)] text-[#080B1A] hover:opacity-90"
                  : "bg-[var(--ai-assisted)] text-[#080B1A] hover:opacity-90"
              }`}
            >
              {assessLoading
                ? "Evaluating..."
                : assistanceMode === "independent"
                ? "Submit independent attempt"
                : "Submit AI-assisted attempt"}
            </button>
          </form>

          {/* AI Help Side Panel (Locked until first independent attempt, then slides in 300ms) */}
          {!independentAttempt && !latestAssessment ? (
            <GlassCard padding="md" className="space-y-3 border-dashed">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-full bg-[var(--ai-panel)] border border-[var(--ai-panel-border)] flex items-center justify-center text-[var(--ai-muted)]">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </span>
                <div>
                  <h3 className="text-sm font-bold text-[var(--ai-text)]">
                    AI Help Locked
                  </h3>
                  <p className="text-xs text-[var(--ai-muted)]">
                    AI help is available after you submit your first attempt.
                  </p>
                </div>
              </div>
            </GlassCard>
          ) : (
            <LazyMotion features={domAnimation}>
              <m.div
                initial={reduced ? { opacity: 1 } : { opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: reduced ? 0 : 0.3, ease: MOTION_EASE }}
                className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#161421] p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <m.span
                      initial={reduced ? false : { rotate: -25, y: -3 }}
                      animate={{ rotate: 0, y: 0 }}
                      transition={{ duration: reduced ? 0 : 0.3, ease: MOTION_EASE }}
                      className="w-7 h-7 rounded-full bg-[var(--ai-independent-soft)] text-[var(--ai-independent)] flex items-center justify-center"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
                      </svg>
                    </m.span>
                    <h3 className="text-base font-bold text-zinc-900 dark:text-white">
                      Evaluation &amp; AI Help
                    </h3>
                  </div>

                {assistanceMode === "independent" ? (
                  <button
                    type="button"
                    onClick={() => {
                      setAssistanceMode("ai_assisted");
                      setModeAnnouncement(
                        "Mode switched to AI-assisted. New submissions will be saved separately as AI-assisted evidence."
                      );
                    }}
                    className="motion-press px-3.5 py-1.5 rounded-full bg-[var(--ai-assisted-soft)] border border-[var(--ai-assisted)]/50 text-[var(--ai-assisted)] text-xs font-bold hover:opacity-90 transition-opacity"
                  >
                    Continue with AI help →
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setAssistanceMode("independent");
                      setModeAnnouncement(
                        "Mode switched to Independent. New submissions will be saved as independent evidence."
                      );
                    }}
                    className="motion-press px-3 py-1.5 rounded-full bg-[var(--ai-independent-soft)] border border-[var(--ai-independent)]/50 text-[var(--ai-independent)] text-xs font-bold"
                  >
                    Return to Independent mode
                  </button>
                )}
              </div>

              {latestAssessment && (
                <div className="space-y-4 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-[#0F5257]/10 text-[#0F5257] font-bold text-xs">
                      Level: {latestAssessment.proficiencyLevel} ({latestAssessment.score}/5)
                    </span>
                    <Tag variant={latestAssessment.assistanceMode === "independent" ? "independent" : "ai_assisted"}>
                      {latestAssessment.assistanceMode === "independent"
                        ? "Independent"
                        : "AI-Assisted"}
                    </Tag>
                    <span className="px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-200 text-xs font-medium">
                      {latestAssessment.meta.mode === "live"
                        ? `Live AI (${latestAssessment.meta.model})`
                        : "Simulated Rubric Fallback"}
                    </span>
                  </div>

                  {latestAssessment.meta.disclaimer && (
                    <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 p-2.5 rounded-lg">
                      {latestAssessment.meta.disclaimer}
                    </p>
                  )}

                  <div>
                    <p className="text-xs font-bold text-zinc-500 mb-1">
                      Strengths
                    </p>
                    <ul className="list-disc pl-5 space-y-1 text-zinc-700 dark:text-zinc-300">
                      {latestAssessment.strengths.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <p className="text-xs font-bold text-zinc-500 mb-1">
                      Growth Opportunities
                    </p>
                    <ul className="list-disc pl-5 space-y-1 text-zinc-700 dark:text-zinc-300">
                      {latestAssessment.gaps.map((g, i) => (
                        <li key={i}>{g}</li>
                      ))}
                    </ul>
                  </div>

                  {aiThinking ? (
                    <div className="p-4 rounded-xl bg-[var(--ai-panel)] border border-[var(--ai-panel-border)] flex items-center gap-2 text-xs font-semibold text-[var(--ai-muted)] motion-safe:animate-pulse">
                      <span className="w-2 h-2 rounded-full bg-[var(--ai-accent)]" />
                      <span>AI rubric thinking...</span>
                    </div>
                  ) : (
                    <>
                      <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold text-zinc-700 dark:text-zinc-200">
                            Recommended Next Step:
                          </p>
                          {typedGuidanceCount < latestAssessment.nextStepGuidance.length && (
                            <button
                              type="button"
                              onClick={() => setTypedGuidanceCount(Infinity)}
                              className="text-xs font-bold text-[var(--ai-accent-text)] hover:underline"
                            >
                              Skip
                            </button>
                          )}
                        </div>
                        <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
                          {latestAssessment.nextStepGuidance.slice(0, typedGuidanceCount)}
                        </p>
                        <p className="text-[13px] text-zinc-400 mt-2">
                          Rubric status: {latestAssessment.rubricStatus} (MVP baseline)
                        </p>
                      </div>
                    </>
                  )}
                </div>
              )}
              </m.div>
            </LazyMotion>
          )}
        </div>

        {/* Verified Milestone Progress Ring Celebration (< 1.5s, no confetti, dismiss + auto-close) */}
        {verifiedMilestoneName && (
          <GlassCard
            role="status"
            padding="sm"
            className="flex items-center justify-between gap-4 border-[var(--ai-independent)]/50"
          >
            <div className="flex items-center gap-3">
              <svg className="w-10 h-10 shrink-0 -rotate-90" viewBox="0 0 36 36" aria-hidden="true">
                <circle cx="18" cy="18" r="15" fill="none" stroke="var(--ai-panel-border)" strokeWidth="3" />
                <circle
                  cx="18"
                  cy="18"
                  r="15"
                  fill="none"
                  stroke="var(--ai-independent)"
                  strokeWidth="3"
                  strokeDasharray="94.2"
                  strokeDashoffset="0"
                  style={{ transition: reduced ? "none" : "stroke-dashoffset 1.1s var(--motion-ease)" }}
                />
              </svg>
              <div>
                <Tag variant="independent">Independently verified</Tag>
                <p className="text-xs font-bold text-[var(--ai-text)] mt-0.5">
                  {verifiedMilestoneName}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setVerifiedMilestoneName(null)}
              className="px-3 py-1 rounded-full border border-[var(--ai-panel-border)] text-xs font-semibold text-[var(--ai-muted)] hover:text-[var(--ai-text)]"
            >
              Dismiss
            </button>
          </GlassCard>
        )}

        {/* Side-by-Side Comparison Card (Independent vs AI-Assisted) + One-Line Reflection */}
        {independentAttempt && aiAssistedAttempt && (
          <GlassCard padding="md" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[var(--ai-text)]">
                Independent vs. AI-Assisted Comparison
              </h3>
              <span className="text-xs text-[var(--ai-muted)]">
                Stored as separate evidence records
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-[var(--ai-radius-row)] border border-[var(--ai-panel-border)] border-l-[3px] border-l-[var(--ai-independent)] bg-[var(--ai-panel)] p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Tag variant="independent">Independent</Tag>
                  <span className="text-xs font-bold text-[var(--ai-text)] tabular-nums">
                    {independentAttempt.proficiencyLevel} ({independentAttempt.score}/5)
                  </span>
                </div>
                <p className="text-xs text-[var(--ai-muted)] line-clamp-3">
                  {independentResponseExcerpt || independentAttempt.strengths[0]}
                </p>
              </div>

              <div className="rounded-[var(--ai-radius-row)] border border-[var(--ai-panel-border)] border-l-[3px] border-l-[var(--ai-assisted)] bg-[var(--ai-panel)] p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Tag variant="ai_assisted">AI-Assisted</Tag>
                  <span className="text-xs font-bold text-[var(--ai-text)] tabular-nums">
                    {aiAssistedAttempt.proficiencyLevel} ({aiAssistedAttempt.score}/5)
                  </span>
                </div>
                <p className="text-xs text-[var(--ai-muted)] line-clamp-3">
                  {aiAssistedResponseExcerpt || aiAssistedAttempt.strengths[0]}
                </p>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (aiNoticeReflection.trim()) {
                  setAiNoticeSaved(true);
                }
              }}
              className="flex flex-col sm:flex-row sm:items-end gap-3 pt-2 border-t border-[var(--ai-panel-border)]"
            >
              <div className="flex-1 space-y-1">
                <label
                  htmlFor="ai-notice-reflection"
                  className="block text-xs font-bold text-[var(--ai-text)]"
                >
                  What did the AI help you notice?
                </label>
                <input
                  id="ai-notice-reflection"
                  type="text"
                  value={aiNoticeReflection}
                  onChange={(e) => {
                    setAiNoticeReflection(e.target.value);
                    setAiNoticeSaved(false);
                  }}
                  placeholder="One-line reflection on what changed after AI guidance..."
                  className="w-full rounded-[var(--ai-radius-row)] border border-[var(--ai-panel-border)] bg-[var(--ai-panel)] px-3.5 py-2 text-xs text-[var(--ai-text)] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="motion-press px-4 py-2 rounded-full bg-[var(--ai-button-primary-bg)] text-[var(--ai-button-primary-text)] text-xs font-bold shrink-0"
              >
                {aiNoticeSaved ? "Saved ✓" : "Save reflection"}
              </button>
            </form>
          </GlassCard>
        )}
        </div>
      )}

      {/* Tab 2: Gaps & Pathway */}
      {activeTab === "pathway" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {initialState.competencies.map((comp) => {
              const gap = initialState.gaps.find(
                (g) => g.competencySlug === comp.slug
              );
              return (
                <div
                  key={comp.slug}
                  className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#161421] p-5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-sm text-zinc-900 dark:text-white">
                      {lang === "bn" ? comp.nameBn : comp.nameEn}
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-zinc-100 dark:bg-zinc-800">
                      {gap?.currentLevel || "Unassessed"}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400">
                    {lang === "bn" ? comp.definitionBn : comp.definitionEn}
                  </p>
                  {gap && (
                    <p className="text-xs text-[#0F5257] font-medium pt-1">
                      {gap.gapSummary}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
          <div className="flex justify-end">
            <Link
              href="/journey"
              className="px-4 py-2 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-bold"
            >
              Open Full Development Pathways →
            </Link>
          </div>
        </div>
      )}

      {/* Tab 3: Practical Challenge */}
      {activeTab === "challenge" && challenge && (
        <div className="space-y-6">
        <form
          onSubmit={handleChallengeSubmit}
          className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#161421] p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-white">
              {lang === "bn" ? challenge.titleBn : challenge.titleEn}
            </h2>
            <span className="text-xs font-semibold text-zinc-500">
              ~{challenge.estimatedMinutes} min • {selectedMicroNiche?.titleEn || challenge.niche}
            </span>
          </div>

          <div className="text-sm text-zinc-700 dark:text-zinc-300 bg-zinc-50 dark:bg-zinc-900 p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 space-y-1.5">
            <p>
              {lang === "bn"
                ? promptPack?.challengeScenarioBn || challenge.scenarioEn
                : promptPack?.challengeScenarioEn || challenge.scenarioEn}
            </p>
            {selectedMicroNiche && (
              <p className="text-xs text-[#0F5257] font-semibold">
                {lang === "bn" ? "প্রমাণের লক্ষ্য:" : "Evidence Target:"}{" "}
                {selectedMicroNiche.evidenceRequirementEn}
              </p>
            )}
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setChallengeMode("independent")}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                challengeMode === "independent"
                  ? "border-[#0F5257] bg-[#0F5257]/10 text-[#0F5257]"
                  : "border-zinc-200 dark:border-zinc-700"
              }`}
            >
              Completed Independently
            </button>
            <button
              type="button"
              onClick={() => setChallengeMode("ai_assisted")}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                challengeMode === "ai_assisted"
                  ? "border-[#0F5257] bg-[#0F5257]/10 text-[#0F5257]"
                  : "border-zinc-200 dark:border-zinc-700"
              }`}
            >
              Completed with AI Assistance
            </button>
          </div>

          <div>
            <label
              htmlFor="challenge-deliverable"
              className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1"
            >
              {lang === "bn" ? "কাজ:" : "Deliverable:"}{" "}
              {lang === "bn"
                ? promptPack?.challengeDeliverableBn || challenge.deliverablePromptEn
                : promptPack?.challengeDeliverableEn || challenge.deliverablePromptEn}
            </label>
            <textarea
              id="challenge-deliverable"
              rows={5}
              value={deliverableText}
              onChange={(e) => setDeliverableText(e.target.value)}
              className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F5257]"
            />
          </div>

          <div>
            <label
              htmlFor="challenge-reflection"
              className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1"
            >
              {lang === "bn" ? "আত্ম-পর্যালোচনা:" : "Reflection:"}{" "}
              {lang === "bn"
                ? promptPack?.challengeReflectionBn || challenge.reflectionPromptEn
                : promptPack?.challengeReflectionEn || challenge.reflectionPromptEn}
            </label>
            <textarea
              id="challenge-reflection"
              rows={3}
              value={reflectionText}
              onChange={(e) => setReflectionText(e.target.value)}
              className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F5257]"
            />
          </div>

          {challengeError && (
            <p className="text-xs font-medium text-red-600">{challengeError}</p>
          )}
          {challengeSuccess && (
            <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              {challengeSuccess}
            </p>
          )}

          <button
            type="submit"
            disabled={challengeLoading}
            className="py-2.5 px-5 rounded-xl bg-[#0F5257] hover:bg-[#0B3E42] text-white text-sm font-bold disabled:opacity-50"
          >
            {challengeLoading ? "Recording Evidence..." : "Submit Challenge & Reflection"}
          </button>
        </form>

        {(app.slug === "creative-development" || app.slug === "lifelong-learning") && (
          <form
            onSubmit={handleFollowUpSubmit}
            className="rounded-2xl border border-emerald-500/30 bg-emerald-50/30 dark:bg-emerald-950/10 p-6 space-y-4"
          >
            <div>
              <span className="text-[13px] font-bold tracking-normal text-emerald-700 dark:text-emerald-400">
                {app.slug === "creative-development"
                  ? "Prototype Iteration (v1 → Feedback → v2)"
                  : "Follow-Up Retention Check (Closed-Book Recall)"}
              </span>
              <h3 className="text-base font-bold text-zinc-900 dark:text-white mt-1">
                {app.slug === "creative-development"
                  ? "Log What Changed in Your v2 Prototype"
                  : "Prove Retention Without Looking at Your Notes"}
              </h3>
            </div>
            <div>
              <label
                htmlFor="followup-notes"
                className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1"
              >
                {app.slug === "creative-development"
                  ? "Describe the user feedback you received and what you changed in v2:"
                  : "Summarize key mechanisms, edge cases, and real applications from memory:"}
              </label>
              <textarea
                id="followup-notes"
                rows={3}
                value={followUpNotes}
                onChange={(e) => setFollowUpNotes(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F5257]"
              />
            </div>
            {followUpError && <p className="text-xs font-medium text-red-600">{followUpError}</p>}
            {followUpSuccess && (
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                {followUpSuccess}
              </p>
            )}
            <button
              type="submit"
              disabled={followUpLoading}
              className="py-2 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-50"
            >
              {followUpLoading
                ? "Recording..."
                : app.slug === "creative-development"
                ? "Record v2 Prototype Iteration"
                : "Record Retention Check"}
            </button>
          </form>
        )}
        </div>
      )}

      {/* Tab 4: Evidence */}
      {activeTab === "evidence" && (
        <div className="space-y-3">
          {evidenceList.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-700 p-8 text-center text-sm text-zinc-500">
              No evidence recorded yet in {app.nameEn}. Complete an assessment or practical challenge to generate verifiable evidence.
            </div>
          ) : (
            evidenceList.map((ev) => (
              <div
                key={ev.id}
                className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#161421] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm text-zinc-900 dark:text-white">
                      {ev.title}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[13px] font-bold bg-[#0F5257]/10 text-[#0F5257]">
                      {ev.proficiencyDemonstrated} ({ev.score}/5)
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[13px] font-semibold ${
                        ev.assistanceMode === "independent"
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200"
                          : "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200"
                      }`}
                    >
                      {ev.assistanceMode === "independent"
                        ? "Independent"
                        : "AI-Assisted"}
                    </span>
                    {ev.microNicheTitle && (
                      <span className="px-2 py-0.5 rounded-full text-[13px] bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
                        {ev.microNicheTitle}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400">
                    {ev.summary}
                  </p>
                  <p className="text-[13px] text-zinc-400">
                    {ev.conditionNotes} • {new Date(ev.createdAt).toLocaleString()}
                  </p>
                </div>
                <Link
                  href="/portfolio"
                  className="motion-press text-xs font-semibold text-[#1B3B6F] dark:text-[#7DA2E3] hover:underline shrink-0"
                >
                  View in Portfolio →
                </Link>
              </div>
            ))
          )}
        </div>
      )}
      </TabPanelTransition>
    </div>
  );
}
