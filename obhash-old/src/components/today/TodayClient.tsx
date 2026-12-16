"use client";

import React, { useSyncExternalStore } from "react";
import Link from "next/link";
import { GlassCard, Button, Tag } from "@/components/ui";
import { NextBestActionCard } from "@/components/shared/NextBestActionCard";
import { STUDIO_COLORS } from "@/apps/studio-colors";
import { useLanguage } from "@/lib/i18n/context";
import type { EvidenceRecord } from "@/core/types";
import type { PersonalizedRecommendation } from "@/core/personalization";

interface LastActivity {
  title: string;
  href: string;
}

const emptySubscribe = () => () => {};
function getLastActivitySnapshot(): string {
  try {
    const last = localStorage.getItem("obhash_last_activity");
    if (last) return last;
    const onboard = localStorage.getItem("obhash_onboarding_profile");
    if (onboard) {
      const parsed = JSON.parse(onboard) as {
        primaryAppSlug?: string;
        primaryMicroNicheId?: string;
        goalId?: string;
      };
      if (parsed.primaryAppSlug) {
        return JSON.stringify({
          title: parsed.goalId ? parsed.goalId.replace(/-/g, " ") : parsed.primaryAppSlug,
          href: `/apps/${parsed.primaryAppSlug}${
            parsed.primaryMicroNicheId ? `?niche=${parsed.primaryMicroNicheId}` : ""
          }`,
        });
      }
    }
  } catch {
    // Ignore
  }
  return "";
}

export function TodayClient({
  displayName,
  nextRecommendation,
  recentEvidence,
}: {
  displayName: string;
  nextRecommendation: PersonalizedRecommendation | null;
  recentEvidence: EvidenceRecord[];
}) {
  const { lang } = useLanguage();
  const rawLast = useSyncExternalStore(emptySubscribe, getLastActivitySnapshot, () => "");
  let lastActivity: LastActivity | null = null;
  if (rawLast) {
    try {
      lastActivity = JSON.parse(rawLast) as LastActivity;
    } catch {
      lastActivity = null;
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Greeting + Marketing Home link */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--ai-panel-border)] pb-5">
        <div className="space-y-1">
          <span className="text-[13px] font-bold tracking-normal text-[var(--ai-accent-text)] block">
            {lang === "bn" ? "আজকের ওয়ার্কস্পেস" : "Today"}
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--ai-text)]">
            {lang === "bn" ? `স্বাগতম, ${displayName}` : `Welcome back, ${displayName}`}
          </h1>
        </div>
        <Link
          href="/?marketing=1"
          className="text-xs font-semibold text-[var(--ai-muted)] hover:text-[var(--ai-text)] transition-colors"
        >
          {lang === "bn" ? "মার্কেটিং হোম দেখুন →" : "Marketing home →"}
        </Link>
      </div>

      {/* 1. Continue Card */}
      <GlassCard padding="md" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <Tag variant="independent">
            {lang === "bn" ? "চলমান কার্যক্রম" : "Continue"}
          </Tag>
          <h2 className="text-lg font-bold text-[var(--ai-text)]">
            {lastActivity
              ? lastActivity.title
              : lang === "bn"
              ? "আপনার প্রথম স্বাধীন প্রচেষ্টা শুরু করুন"
              : "Start your first independent activity"}
          </h2>
          <p className="text-xs text-[var(--ai-muted)]">
            {lastActivity
              ? lang === "bn"
                ? "যেখান থেকে শেষ করেছিলেন সেখান থেকে চালিয়ে যান।"
                : "Pick up right where you left off."
              : lang === "bn"
              ? "একটি স্টুডিও বেছে নিন অথবা ৩-ধাপের গাইড অনুসরণ করুন।"
              : "Choose a studio or complete the 3-step goal setup."}
          </p>
        </div>
        <Button
          href={lastActivity ? lastActivity.href : "/apps"}
          variant="primary"
          size="md"
          className="shrink-0 self-start sm:self-auto"
        >
          {lastActivity
            ? lang === "bn"
              ? "চালিয়ে যান →"
              : "Continue →"
            : lang === "bn"
            ? "স্টুডিও দেখুন →"
            : "Browse Studios →"}
        </Button>
      </GlassCard>

      {/* 2. Next Recommended Milestone */}
      {nextRecommendation && (
        <NextBestActionCard
          title={nextRecommendation.title}
          reason={nextRecommendation.reason}
          actionUrl={nextRecommendation.actionUrl}
          ctaLabel={lang === "bn" ? "শুরু করুন →" : "Start milestone →"}
        />
      )}

      {/* 3. Recent Evidence */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[var(--ai-text)]">
            {lang === "bn" ? "সাম্প্রতিক প্রমাণ" : "Recent Evidence"}
          </h2>
          <Link
            href="/progress?tab=portfolio"
            className="text-xs font-bold text-[var(--ai-accent-text)] hover:underline"
          >
            {lang === "bn" ? "সব পোর্টফোলিও দেখুন →" : "View full portfolio →"}
          </Link>
        </div>

        {recentEvidence.length === 0 ? (
          <GlassCard padding="md" className="text-center space-y-2">
            <p className="text-sm font-semibold text-[var(--ai-text)]">
              No evidence recorded yet
            </p>
            <p className="text-xs text-[var(--ai-muted)]">
              Submit your first independent attempt in any studio to build your ledger.
            </p>
          </GlassCard>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {recentEvidence.slice(0, 4).map((ev) => {
              const isInd = ev.assistanceMode === "independent";
              const color = STUDIO_COLORS[ev.applicationSlug] || "#7C6CFF";
              return (
                <GlassCard
                  key={ev.id}
                  padding="sm"
                  className={`space-y-2 border-l-[3px] ${
                    isInd
                      ? "border-l-[var(--ai-independent)]"
                      : "border-l-[var(--ai-assisted)]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-bold" style={{ color }}>
                      {ev.applicationSlug}
                    </span>
                    <Tag variant={isInd ? "independent" : "ai_assisted"}>
                      {isInd ? "Independent" : "AI-Assisted"}
                    </Tag>
                  </div>
                  <h3 className="text-sm font-bold text-[var(--ai-text)] break-words">
                    {ev.title}
                  </h3>
                  <div className="flex items-center justify-between text-xs text-[var(--ai-muted)]">
                    <span className="tabular-nums">
                      {ev.proficiencyDemonstrated} ({ev.score}/5)
                    </span>
                    <Link
                      href={`/apps/${ev.applicationSlug}${
                        ev.microNicheId ? `?niche=${ev.microNicheId}` : ""
                      }`}
                      className="font-bold text-[var(--ai-text)] hover:text-[var(--ai-accent-text)]"
                    >
                      Open →
                    </Link>
                  </div>
                </GlassCard>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
