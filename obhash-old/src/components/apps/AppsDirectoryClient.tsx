"use client";

import React, { useState } from "react";
import Link from "next/link";
import { OBHASH_APPLICATIONS, getAllMicroNiches } from "@/apps/registry";
import { STUDIO_COLORS } from "@/apps/studio-colors";
import { StudioShowcaseSelector } from "@/components/shared/StudioShowcaseSelector";
import { GlassCard, Button } from "@/components/ui";
import { useLanguage } from "@/lib/i18n/context";

export function AppsDirectoryClient() {
  const { lang } = useLanguage();
  const [showAll, setShowAll] = useState(false);

  const totalNiches = OBHASH_APPLICATIONS.reduce((acc, a) => acc + a.niches.length, 0);
  const totalMicroNiches = getAllMicroNiches().length;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--ai-panel-border)] pb-6">
        <div className="space-y-1.5 max-w-2xl">
          <span className="text-xs font-bold tracking-normal text-[var(--ai-accent-text)]">
            5 Apps • {totalNiches} Niches • {totalMicroNiches} Micro-Niches
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--ai-text)]">
            {lang === "bn" ? "পাঁচটি মূল অ্যাপ্লিকেশন" : "Application Studios"}
          </h1>
          <p className="text-sm text-[var(--ai-muted)]">
            {lang === "bn"
              ? "একটি স্টুডিও বেছে নিন, তারপর আপনার উপযোগী ক্ষেত্র ও মাইক্রো-নিশ নির্বাচন করুন।"
              : "Select a studio on the left to inspect its niches and launch a tailored learning focus."}
          </p>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowAll((v) => !v)}
          className="self-start sm:self-auto"
        >
          {showAll
            ? lang === "bn"
              ? "স্টুডিও ভিউতে ফিরুন"
              : "Switch to Focused Studio View"
            : lang === "bn"
            ? "সবগুলো ২৪টি ক্ষেত্র দেখুন"
            : "Show All 24 Focus Areas"}
        </Button>
      </div>

      {!showAll ? (
        <StudioShowcaseSelector groupByNiche enterLabelEn="Enter studio →" />
      ) : (
        /* Full 24 Micro-Niches Expanded View */
        <div className="space-y-6">
          {OBHASH_APPLICATIONS.map((app) => {
            const studioColor = STUDIO_COLORS[app.slug] || "#7C6CFF";
            return (
              <GlassCard key={app.slug} padding="md" className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className="w-9 h-9 rounded-[var(--ai-radius-row)] flex items-center justify-center text-xs font-bold border border-white/15 shrink-0"
                      style={{
                        backgroundColor: `${studioColor}22`,
                        color: studioColor,
                      }}
                    >
                      {app.number}
                    </span>
                    <div>
                      <h2 className="text-xl font-bold text-[var(--ai-text)]">
                        {lang === "bn" ? app.nameBn : app.nameEn}
                      </h2>
                      <p className="text-xs text-[var(--ai-muted)]">
                        {lang === "bn" ? app.purposeBn : app.purposeEn}
                      </p>
                    </div>
                  </div>
                  <Button
                    href={`/apps/${app.slug}`}
                    variant="primary"
                    size="sm"
                    className="self-start sm:self-auto"
                  >
                    Open App →
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {app.niches.map((niche) => (
                    <div
                      key={niche.title}
                      className="rounded-[var(--ai-radius-row)] border border-[var(--ai-panel-border)] bg-[var(--ai-panel)] p-4 space-y-2.5"
                    >
                      <h3 className="text-xs font-bold tracking-normal text-[var(--ai-muted)]">
                        {niche.title}
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {niche.microNiches.map((micro) => {
                          const chipTitle = lang === "bn" ? micro.titleBn : micro.titleEn;
                          return (
                            <Link
                              key={micro.id}
                              href={`/apps/${app.slug}?niche=${micro.id}`}
                              title={chipTitle}
                              className="motion-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--ai-radius-chip)] border border-[var(--ai-panel-border)] bg-[var(--ai-bg)]/50 hover:bg-[var(--ai-panel-hover)] text-xs font-medium text-[var(--ai-text)] leading-snug transition-colors"
                            >
                              <span>{chipTitle}</span>
                              <span className="text-[var(--ai-muted)] shrink-0">→</span>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
