"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { OBHASH_APPLICATIONS, getMicroNicheById } from "@/apps/registry";
import { STUDIO_COLORS } from "@/apps/studio-colors";
import { GlassCard, Button, Pill, ProgressBar, Tag } from "@/components/ui";
import { useLanguage } from "@/lib/i18n/context";
import type { AppSlug } from "@/core/types";

interface GoalMapping {
  id: string;
  labelEn: string;
  labelBn: string;
  appSlug: AppSlug;
  microNicheId: string;
}

const GOAL_MAPPINGS: GoalMapping[] = [
  {
    id: "first-software-job",
    labelEn: "First software job",
    labelBn: "প্রথম সফটওয়্যার চাকরি",
    appSlug: "career-readiness",
    microNicheId: "cse-software-job",
  },
  {
    id: "bank-bcs-prep",
    labelEn: "Bank / BCS preparation",
    labelBn: "ব্যাংক / বিসিএস প্রস্তুতি",
    appSlug: "critical-thinking",
    microNicheId: "bcs-preliminary-reasoning",
  },
  {
    id: "english-writing",
    labelEn: "Improve English & writing",
    labelBn: "ইংরেজি ও লেখালেখি উন্নয়ন",
    appSlug: "personal-development",
    microNicheId: "spoken-english-interviews",
  },
  {
    id: "think-critically",
    labelEn: "Think more critically",
    labelBn: "আরও সমালোচনামূলক চিন্তা",
    appSlug: "critical-thinking",
    microNicheId: "ielts-writing-arguments",
  },
  {
    id: "learn-better",
    labelEn: "Learn better",
    labelBn: "আরও কার্যকরভাবে শেখা",
    appSlug: "lifelong-learning",
    microNicheId: "university-exam-planning",
  },
  {
    id: "build-projects",
    labelEn: "Build projects",
    labelBn: "বাস্তব প্রজেক্ট তৈরি",
    appSlug: "creative-development",
    microNicheId: "student-entrepreneurs-prototypes",
  },
];

const LEVEL_OPTIONS = [
  {
    id: "just-starting",
    en: "Just starting",
    bn: "নতুন শুরু করছি",
    descEn: "Building foundational habits and baseline clarity.",
    descBn: "মৌলিক অভ্যাস ও প্রাথমিক ধারণা তৈরি করছি।",
  },
  {
    id: "some-experience",
    en: "Some experience",
    bn: "কিছু অভিজ্ঞতা আছে",
    descEn: "Ready to spot gaps and prove independent mastery.",
    descBn: "ঘাটতি চিহ্নিত করে স্বাধীন দক্ষতা প্রমাণ করতে প্রস্তুত।",
  },
  {
    id: "preparing-deadline",
    en: "Preparing for a deadline",
    bn: "নির্দিষ্ট সময়সীমার প্রস্তুতি",
    descEn: "Focused preparation for an upcoming exam, viva, or launch.",
    descBn: "আসন্ন পরীক্ষা, ভাইভা বা প্রজেক্টের জন্য লক্ষ্যভিত্তিক প্রস্তুতি।",
  },
] as const;

const TIME_OPTIONS = [
  { id: "2h", en: "2 hrs / week", bn: "সপ্তাহে ২ ঘণ্টা" },
  { id: "5h", en: "5 hrs / week", bn: "সপ্তাহে ৫ ঘণ্টা" },
  { id: "10h+", en: "10+ hrs / week", bn: "সপ্তাহে ১০+ ঘণ্টা" },
] as const;

export default function OnboardingPage() {
  const router = useRouter();
  const { lang } = useLanguage();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedGoalId, setSelectedGoalId] = useState<string>(GOAL_MAPPINGS[0].id);
  const [level, setLevel] = useState<string>(LEVEL_OPTIONS[0].id);
  const [weeklyTime, setWeeklyTime] = useState<string>("5h");

  const resolvedGoals = useMemo(() => {
    return GOAL_MAPPINGS.map((g) => {
      const app = OBHASH_APPLICATIONS.find((a) => a.slug === g.appSlug) || OBHASH_APPLICATIONS[0];
      const micro = getMicroNicheById(g.microNicheId);
      const color = STUDIO_COLORS[app.slug] || "#7C6CFF";
      return {
        ...g,
        app,
        micro,
        color,
      };
    });
  }, []);

  const activeGoal =
    resolvedGoals.find((g) => g.id === selectedGoalId) || resolvedGoals[0];

  const milestones = useMemo(() => {
    const appName = lang === "bn" ? activeGoal.app.nameBn : activeGoal.app.nameEn;
    const focusTitle = lang === "bn"
      ? activeGoal.micro?.titleBn || activeGoal.labelBn
      : activeGoal.micro?.titleEn || activeGoal.labelEn;

    return [
      {
        num: "01",
        title:
          lang === "bn"
            ? `${focusTitle} — বেসলাইন মূল্যায়ন`
            : `${focusTitle} — Baseline Diagnostic`,
        detail:
          lang === "bn"
            ? "এআই ছাড়াই আপনার প্রথম স্বাধীন উত্তর জমা দিন।"
            : activeGoal.micro?.assessmentFocusEn || "Submit your first independent baseline attempt.",
        href: `/apps/${activeGoal.app.slug}?niche=${activeGoal.microNicheId}`,
      },
      {
        num: "02",
        title:
          lang === "bn"
            ? `${appName} — ব্যবহারিক অনুশীলন`
            : `${appName} — Guided Practice`,
        detail:
          lang === "bn"
            ? "ঘাটতি বিশ্লেষণ ও এআই সহায়তার মাধ্যমে যুক্তি পরিমার্জন করুন।"
            : "Review feedback, compare with AI guidance, and practice core skills.",
        href: `/apps/${activeGoal.app.slug}?niche=${activeGoal.microNicheId}`,
      },
      {
        num: "03",
        title:
          lang === "bn"
            ? "স্বাধীন প্রমাণ ও টাইমলাইন"
            : "Independent Proof & Timeline",
        detail:
          lang === "bn"
            ? "আপনার অগ্রগতি পোর্টফোলিও ও স্বাধীনতা প্রোফাইলে যাচাই করুন।"
            : activeGoal.micro?.evidenceRequirementEn || "Verify your independent progress over time.",
        href: "/growth/independence",
      },
    ];
  }, [activeGoal, lang]);

  const persistOnboarding = async () => {
    const payload = {
      displayName: "Explorer",
      preferredLanguage: lang,
      goalId: activeGoal.id,
      primaryAppSlug: activeGoal.app.slug,
      primaryMicroNicheId: activeGoal.microNicheId,
      level,
      weeklyTime,
      completedAt: new Date().toISOString(),
    };

    try {
      localStorage.setItem("obhash_onboarding_profile", JSON.stringify(payload));
      document.cookie = `obhash_onboarding_prefs=${encodeURIComponent(
        JSON.stringify({
          primaryAppSlug: activeGoal.app.slug,
          primaryMicroNicheId: activeGoal.microNicheId,
          level,
          weeklyTime,
          goalLabel: activeGoal.labelEn,
        })
      )}; path=/; max-age=2592000; SameSite=Lax`;

      const profRes = await fetch("/api/profiles", { cache: "no-store" });
      if (profRes.ok) {
        const profData = (await profRes.json()) as { activeProfileId?: string };
        if (profData.activeProfileId) {
          await fetch(`/api/profiles/${profData.activeProfileId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              preferred_language: lang,
              goal: {
                appSlug: activeGoal.app.slug,
                microNicheId: activeGoal.microNicheId,
                level,
                weeklyTime,
                label: activeGoal.labelEn,
              },
            }),
          });
        }
      }
    } catch {
      // Ignore storage errors
    }
  };

  const handleStartDiagnostic = async () => {
    await persistOnboarding();
    router.push(`/apps/${activeGoal.app.slug}?niche=${activeGoal.microNicheId}`);
  };

  return (
    <div className="flex-1 flex items-stretch sm:items-center justify-center sm:px-4 sm:py-10 max-w-4xl mx-auto w-full">
      <GlassCard
        padding="lg"
        className="w-full min-h-[calc(100dvh-4rem)] sm:min-h-0 rounded-none sm:rounded-[var(--ai-radius-card)] flex flex-col justify-between gap-6"
      >
        {/* Top Progress & Skip */}
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <Pill variant="accent" className="tabular-nums">
              {lang === "bn" ? `ধাপ ${step} / ৩` : `Step ${step} of 3`}
            </Pill>
            <Link
              href="/apps"
              className="text-xs font-semibold text-[var(--ai-muted)] hover:text-[var(--ai-text)] transition-colors"
            >
              {lang === "bn" ? "এড়িয়ে যান →" : "Skip for now →"}
            </Link>
          </div>
          <ProgressBar
            value={step}
            max={3}
            variant="accent"
            label={`Onboarding step ${step} of 3`}
          />
        </div>

        {/* Step Content with 250ms horizontal slide */}
        <div key={step} className="ai-step-slide flex-1 flex flex-col justify-center py-2">
          {step === 1 && (
            <div className="space-y-5">
              <div className="space-y-1.5">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ai-text)]">
                  {lang === "bn"
                    ? "আপনার প্রধান লক্ষ্য কী?"
                    : "What is your main goal right now?"}
                </h1>
                <p className="text-xs sm:text-sm text-[var(--ai-muted)]">
                  {lang === "bn"
                    ? "একটি লক্ষ্য বেছে নিন—আমরা সঠিক স্টুডিও ও ফোকাস ক্ষেত্র সাজিয়ে দেব।"
                    : "Pick one goal to map your path to the right OBHASH studio and focus area."}
                </p>
              </div>

              <div
                role="radiogroup"
                aria-label={lang === "bn" ? "লক্ষ্য নির্বাচন" : "Select your goal"}
                className="grid grid-cols-1 sm:grid-cols-2 gap-3"
              >
                {resolvedGoals.map((goal) => {
                  const isSelected = goal.id === selectedGoalId;
                  return (
                    <button
                      key={goal.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => setSelectedGoalId(goal.id)}
                      style={
                        isSelected
                          ? {
                              borderColor: goal.color,
                              boxShadow: `0 0 24px -8px ${goal.color}`,
                            }
                          : undefined
                      }
                      className={`motion-press text-left p-4 rounded-[var(--ai-radius-row)] border transition-[border-color,box-shadow,background-color] duration-200 space-y-1.5 ${
                        isSelected
                          ? "ai-glass-panel bg-[var(--ai-panel-hover)]"
                          : "border-[var(--ai-panel-border)] bg-[var(--ai-panel)]/60 hover:bg-[var(--ai-panel)]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-[var(--ai-text)]">
                          {lang === "bn" ? goal.labelBn : goal.labelEn}
                        </span>
                        <span
                          aria-hidden="true"
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: goal.color }}
                        />
                      </div>
                      <p className="text-[13px] text-[var(--ai-muted)] leading-snug">
                        {lang === "bn" ? goal.app.nameBn : goal.app.nameEn} •{" "}
                        {lang === "bn"
                          ? goal.micro?.titleBn
                          : goal.micro?.titleEn}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div className="space-y-1.5">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ai-text)]">
                  {lang === "bn"
                    ? "আপনার বর্তমান অবস্থান কোথায়?"
                    : "Where are you starting from?"}
                </h1>
                <p className="text-xs sm:text-sm text-[var(--ai-muted)]">
                  {lang === "bn"
                    ? "এটি আপনার পথ ও সুপারিশকৃত ধাপগুলো নির্ধারণে সাহায্য করবে।"
                    : "This shapes your recommended milestones in My Journey."}
                </p>
              </div>

              <div
                role="radiogroup"
                aria-label={lang === "bn" ? "অভিজ্ঞতার স্তর" : "Select your current level"}
                className="grid grid-cols-1 gap-3"
              >
                {LEVEL_OPTIONS.map((opt) => {
                  const isSelected = level === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => setLevel(opt.id)}
                      style={
                        isSelected
                          ? {
                              borderColor: activeGoal.color,
                              boxShadow: `0 0 24px -8px ${activeGoal.color}`,
                            }
                          : undefined
                      }
                      className={`motion-press text-left p-4 rounded-[var(--ai-radius-row)] border transition-[border-color,box-shadow,background-color] duration-200 ${
                        isSelected
                          ? "ai-glass-panel bg-[var(--ai-panel-hover)]"
                          : "border-[var(--ai-panel-border)] bg-[var(--ai-panel)]/60 hover:bg-[var(--ai-panel)]"
                      }`}
                    >
                      <span className="font-bold text-sm text-[var(--ai-text)] block">
                        {lang === "bn" ? opt.bn : opt.en}
                      </span>
                      <span className="text-xs text-[var(--ai-muted)] mt-0.5 block">
                        {lang === "bn" ? opt.descBn : opt.descEn}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2 pt-1">
                <span className="text-xs font-bold text-[var(--ai-muted)] block">
                  {lang === "bn"
                    ? "সাপ্তাহিক সময় (ঐচ্ছিক)"
                    : "Time per week (optional)"}
                </span>
                <div className="flex flex-wrap gap-2">
                  {TIME_OPTIONS.map((t) => {
                    const active = weeklyTime === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setWeeklyTime(t.id)}
                        className={`motion-press px-3.5 py-1.5 rounded-full border text-xs font-semibold transition-colors ${
                          active
                            ? "bg-[var(--ai-button-primary-bg)] text-[var(--ai-button-primary-text)] border-transparent"
                            : "bg-[var(--ai-panel)] border-[var(--ai-panel-border)] text-[var(--ai-muted)] hover:text-[var(--ai-text)]"
                        }`}
                      >
                        {lang === "bn" ? t.bn : t.en}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div className="space-y-1.5">
                <Tag variant="accent">
                  {lang === "bn" ? activeGoal.app.nameBn : activeGoal.app.nameEn}
                </Tag>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ai-text)]">
                  {lang === "bn"
                    ? "আপনার ব্যক্তিগত ৩-ধাপের পরিকল্পনা"
                    : "Your personalized 3-milestone plan"}
                </h1>
                <p className="text-xs sm:text-sm text-[var(--ai-muted)]">
                  {lang === "bn"
                    ? "এআই ছাড়াই প্রথম ধাপ শুরু করুন; এরপর আপনার অগ্রগতি আমার যাত্রায় সংরক্ষিত থাকবে।"
                    : "Start independently on milestone 01. Your selections are saved to My Journey."}
                </p>
              </div>

              <div className="space-y-3">
                {milestones.map((m) => (
                  <div
                    key={m.num}
                    className="rounded-[var(--ai-radius-row)] border border-[var(--ai-panel-border)] bg-[var(--ai-panel)] p-4 flex items-start gap-3.5"
                  >
                    <span
                      className="w-8 h-8 rounded-[8px] flex items-center justify-center text-xs font-bold shrink-0"
                      style={{
                        backgroundColor: `${activeGoal.color}22`,
                        color: activeGoal.color,
                      }}
                    >
                      {m.num}
                    </span>
                    <div className="space-y-1">
                      <h2 className="font-bold text-sm text-[var(--ai-text)]">
                        {m.title}
                      </h2>
                      <p className="text-xs text-[var(--ai-muted)] leading-relaxed">
                        {m.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Navigation Controls */}
        <div className="flex items-center justify-between gap-3 pt-4 border-t border-[var(--ai-panel-border)]">
          <div>
            {step > 1 && (
              <Button
                variant="ghost"
                size="md"
                onClick={() => setStep((prev) => (prev === 3 ? 2 : 1))}
              >
                ← {lang === "bn" ? "পিছনে" : "Back"}
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {step < 3 ? (
              <Button
                variant="primary"
                size="md"
                onClick={() => setStep((prev) => (prev === 1 ? 2 : 3))}
              >
                {lang === "bn" ? "পরবর্তী →" : "Next →"}
              </Button>
            ) : (
              <Button
                variant="primary"
                size="md"
                onClick={handleStartDiagnostic}
              >
                {lang === "bn"
                  ? "বেসলাইন মূল্যায়ন শুরু করুন →"
                  : "Start baseline diagnostic →"}
              </Button>
            )}
          </div>
        </div>
      </GlassCard>
    </div>
  );
}
