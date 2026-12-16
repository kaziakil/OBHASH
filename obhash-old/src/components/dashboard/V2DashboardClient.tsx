"use client";

import React, { useSyncExternalStore } from "react";
import Link from "next/link";
import { useLanguage } from "@/lib/i18n/context";
import { OBHASH_APPLICATIONS } from "@/apps/registry";
import { AppEmblem, WorkflowStatePill } from "@/components/shared/AppVisuals";
import { ProvenanceBadge } from "@/components/shared/DesignSystem";
import { NextBestActionCard } from "@/components/shared/NextBestActionCard";
import { StaggerItem } from "@/components/shared/MotionPrimitives";
import type { EvidenceRecord } from "@/core/types";
import type { PersonalizedRecommendation } from "@/core/personalization";
import type { IndependenceProfileSummary } from "@/core/evidence";

interface OnboardingLocalProfile {
  displayName?: string;
  primaryAppSlug?: string;
  primaryMicroNicheId?: string;
}

const emptySubscribe = () => () => {};
function getOnboardingProfileSnapshot(): string | null {
  try {
    return localStorage.getItem("obhash_onboarding_profile");
  } catch {
    return null;
  }
}

interface Props {
  serverDisplayName: string;
  v2Evidence: EvidenceRecord[];
  v2Recommendations: PersonalizedRecommendation[];
  v2Independence: IndependenceProfileSummary;
}

export function V2DashboardClient({
  serverDisplayName,
  v2Evidence,
  v2Recommendations,
  v2Independence,
}: Props) {
  const { lang } = useLanguage();
  const rawOnboarding = useSyncExternalStore(
    emptySubscribe,
    getOnboardingProfileSnapshot,
    () => null
  );

  let localProfile: OnboardingLocalProfile | null = null;
  if (rawOnboarding) {
    try {
      localProfile = JSON.parse(rawOnboarding) as OnboardingLocalProfile;
    } catch {
      localProfile = null;
    }
  }

  const displayName = localProfile?.displayName || serverDisplayName;
  const primaryApp = localProfile?.primaryAppSlug
    ? OBHASH_APPLICATIONS.find((a) => a.slug === localProfile?.primaryAppSlug)
    : undefined;

  const topRecommendation = v2Recommendations[0];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Next Best Action Card at top of Dashboard */}
      {topRecommendation && (
        <NextBestActionCard
          title={topRecommendation.title}
          reason={topRecommendation.reason}
          actionUrl={topRecommendation.actionUrl}
          ctaLabel={lang === "bn" ? "এখনই শুরু করুন →" : "Start now →"}
        />
      )}

      {/* Top Editorial Greeting */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#DFDBD0] dark:border-[#2E2D29] pb-6">
        <div className="space-y-1">
          <span className="text-xs font-bold uppercase tracking-widest text-[#B8532A]">
            {lang === "bn" ? "ব্যক্তিগত সক্ষমতা ওয়ার্কস্পেস" : "Personal Capability Workspace"}
          </span>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#141413] dark:text-[#F4F1EA]">
            {lang === "bn" ? `স্বাগতম, ${displayName}` : `Welcome back, ${displayName}`}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <Link
            href="/onboarding"
            className="motion-press px-3.5 py-2 rounded-xl border border-[#DFDBD0] dark:border-[#2E2D29] bg-[#FFFDF9] dark:bg-[#191917] hover:border-[#1B3B6F] font-semibold"
          >
            {lang === "bn" ? "লক্ষ্য পরিবর্তন" : "Update Goal"}
          </Link>
          <Link
            href="/coach"
            className="motion-press px-4 py-2 rounded-xl bg-[#1B3B6F] hover:bg-[#132A52] dark:bg-[#7DA2E3] dark:text-[#111110] text-white font-bold"
          >
            {lang === "bn" ? "এআই সহায়ক →" : "Growth Coach →"}
          </Link>
        </div>
      </header>

      {/* Asymmetric 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Main Workspace (8 cols) */}
        <div className="lg:col-span-8 space-y-8">
          {/* Question 2: What am I currently working on? */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-widest text-zinc-500">
                {lang === "bn" ? "২. আমি এখন কী নিয়ে কাজ করছি?" : "2. What am I currently working on?"}
              </h2>
              <Link href="/apps" className="text-xs font-bold text-[#1B3B6F] dark:text-[#7DA2E3] hover:underline">
                {lang === "bn" ? "সব স্টুডিও →" : "Explore all studios →"}
              </Link>
            </div>

            {primaryApp && (
              <div className="rounded-2xl border border-[#1B3B6F]/25 bg-[#E9EFF8]/65 dark:bg-[#182336] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 obhash-card">
                <div className="flex items-start gap-3.5">
                  <AppEmblem slug={primaryApp.slug} className="w-10 h-10" />
                  <div className="space-y-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#1B3B6F] dark:text-[#7DA2E3]">
                      {lang === "bn" ? "চলমান ফোকাস" : "Active Focus"}
                    </span>
                    <h3 className="font-editorial text-xl font-semibold text-[#141413] dark:text-[#F4F1EA]">
                      {lang === "bn" ? primaryApp.nameBn : primaryApp.nameEn}
                    </h3>
                    <p className="text-xs text-zinc-600 dark:text-zinc-300 max-w-lg">
                      {lang === "bn" ? primaryApp.purposeBn : primaryApp.purposeEn}
                    </p>
                  </div>
                </div>
                <Link
                  href={`/apps/${primaryApp.slug}${
                    localProfile?.primaryMicroNicheId ? `?niche=${localProfile.primaryMicroNicheId}` : ""
                  }`}
                  className="px-5 py-2.5 rounded-xl bg-[#1B3B6F] hover:bg-[#132A52] text-white text-xs font-bold shrink-0 self-start sm:self-auto"
                >
                  {lang === "bn" ? "কাজ চালিয়ে যান →" : "Continue Activity →"}
                </Link>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {OBHASH_APPLICATIONS.map((app, index) => {
                const count = v2Evidence.filter((e) => e.applicationSlug === app.slug).length;
                return (
                  <StaggerItem key={app.slug} index={index}>
                    <Link
                      href={`/apps/${app.slug}`}
                      className="motion-card-hover motion-press rounded-2xl border border-[#DFDBD0] dark:border-[#2E2D29] bg-[#FFFDF9] dark:bg-[#191917] p-4 hover:border-[#1B3B6F] transition-colors flex flex-col justify-between gap-3 obhash-card h-full"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <AppEmblem slug={app.slug} className="w-8 h-8" />
                        <span className="text-[11px] font-mono font-bold text-zinc-500 tabular-nums">
                          {count} {lang === "bn" ? "টি" : "ev."}
                        </span>
                      </div>
                      <h3 className="font-bold text-sm text-[#141413] dark:text-[#F4F1EA]">
                        {lang === "bn" ? app.nameBn : app.nameEn}
                      </h3>
                      <div className="pt-2 border-t border-[#DFDBD0] dark:border-[#2E2D29] flex items-center justify-between">
                        <WorkflowStatePill
                          state={count > 0 ? "evidence_demonstrated" : "not_started"}
                          labelOverride={
                            count > 0
                              ? lang === "bn"
                                ? "প্রমাণিত"
                                : "Active"
                              : lang === "bn"
                              ? "শুরু হয়নি"
                              : "Not Started"
                          }
                        />
                        <span className="text-xs font-bold text-[#1B3B6F] dark:text-[#7DA2E3]">→</span>
                      </div>
                    </Link>
                  </StaggerItem>
                );
              })}
            </div>
          </section>

          {/* Question 3: What should I do next? */}
          <section className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-widest text-zinc-500">
              {lang === "bn" ? "৩. এরপর আমার কী করা উচিত?" : "3. What should I do next?"}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {v2Recommendations.slice(0, 2).map((rec) => (
                <Link
                  key={rec.id}
                  href={rec.actionUrl}
                  className="rounded-2xl border border-[#DFDBD0] dark:border-[#2E2D29] bg-[#FFFDF9] dark:bg-[#191917] p-5 hover:border-[#1B3B6F] active:translate-y-px transition-colors flex items-center justify-between gap-4 obhash-card"
                >
                  <div className="space-y-1">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#B8532A]">
                      {rec.priority} priority
                    </span>
                    <h3 className="font-bold text-sm text-[#141413] dark:text-[#F4F1EA]">
                      {rec.title}
                    </h3>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400">
                      {rec.reason}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-[#1B3B6F] dark:text-[#7DA2E3] shrink-0">→</span>
                </Link>
              ))}
            </div>
          </section>
        </div>

        {/* Right Independence & Evidence Rail (4 cols) */}
        <aside className="lg:col-span-4 rounded-2xl border border-[#DFDBD0] dark:border-[#2E2D29] bg-[#FFFDF9] dark:bg-[#191917] p-6 space-y-5 obhash-elevated">
          <div className="space-y-1">
            <span className="text-xs font-bold uppercase tracking-widest text-[#B8532A]">
              {lang === "bn" ? "১. আমি এখন কোথায় আছি?" : "1. Where am I?"}
            </span>
            <h2 className="font-editorial text-xl font-semibold text-[#141413] dark:text-[#F4F1EA]">
              {lang === "bn" ? "স্বাধীনতা ও প্রমাণ সারসংক্ষেপ" : "Independence & Evidence"}
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-2.5 tabular-nums">
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 p-3.5">
              <span className="text-[10px] font-bold uppercase text-emerald-800 dark:text-emerald-300 block">
                {lang === "bn" ? "স্বাধীন প্রমাণ" : "Independent"}
              </span>
              <span className="text-2xl font-extrabold text-emerald-900 dark:text-emerald-100">
                {v2Independence.independentCount}
              </span>
            </div>
            <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 p-3.5">
              <span className="text-[10px] font-bold uppercase text-amber-800 dark:text-amber-300 block">
                {lang === "bn" ? "এআই-সহায়ক" : "AI-Assisted"}
              </span>
              <span className="text-2xl font-extrabold text-amber-900 dark:text-amber-100">
                {v2Independence.aiAssistedCount}
              </span>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-[#DFDBD0] dark:border-[#2E2D29]">
            <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
              {lang === "bn" ? "সাম্প্রতিক প্রমাণ" : "Recent Evidence"}
            </p>
            {v2Evidence.length === 0 ? (
              <p className="text-xs text-zinc-500">
                {lang === "bn"
                  ? "এখনো কোনো প্রমাণ সংরক্ষিত হয়নি। একটি স্টুডিও শুরু করুন।"
                  : "No evidence recorded yet. Start an assessment or challenge in any studio."}
              </p>
            ) : (
              v2Evidence.slice(0, 3).map((ev) => (
                <div
                  key={ev.id}
                  className="p-2.5 rounded-xl bg-[#F7F4EE] dark:bg-[#111110] border border-[#DFDBD0] dark:border-[#2E2D29] space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#141413] dark:text-[#F4F1EA] truncate">
                      {ev.title}
                    </span>
                    <ProvenanceBadge mode={ev.assistanceMode} />
                  </div>
                  <p className="text-[11px] text-zinc-500">
                    {ev.proficiencyDemonstrated} ({ev.score}/5)
                  </p>
                </div>
              ))
            )}
          </div>

          <div className="space-y-2 pt-2 border-t border-[#DFDBD0] dark:border-[#2E2D29] text-xs font-bold">
            <Link
              href="/portfolio"
              className="flex items-center justify-between p-3 rounded-xl border border-[#DFDBD0] dark:border-[#2E2D29] hover:border-[#1B3B6F]"
            >
              <span>{lang === "bn" ? `আমার পোর্টফোলিও (${v2Evidence.length})` : `My Portfolio (${v2Evidence.length})`}</span>
              <span>→</span>
            </Link>
            <Link
              href="/growth/independence"
              className="flex items-center justify-between p-3 rounded-xl border border-[#DFDBD0] dark:border-[#2E2D29] hover:border-[#1B3B6F]"
            >
              <span>{lang === "bn" ? "আমার বিকাশ প্রোফাইল" : "My Growth & Independence"}</span>
              <span>→</span>
            </Link>
            <Link
              href="/journey"
              className="flex items-center justify-between p-3 rounded-xl border border-[#DFDBD0] dark:border-[#2E2D29] hover:border-[#1B3B6F]"
            >
              <span>{lang === "bn" ? "আমার বিকাশ পথ" : "My Journey"}</span>
              <span>→</span>
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
