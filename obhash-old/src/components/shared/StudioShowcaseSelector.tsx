"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, LazyMotion, domAnimation, m } from "framer-motion";
import { OBHASH_APPLICATIONS } from "@/apps/registry";
import { STUDIO_COLORS } from "@/apps/studio-colors";
import { useLanguage } from "@/lib/i18n/context";
import { MOTION_EASE, STAGGER_STEP, useMotionPreference } from "@/lib/motion";
import { GlassCard, Button } from "@/components/ui";
import type { AppSlug } from "@/core/types";

interface StudioShowcaseSelectorProps {
  initialSlug?: AppSlug;
  groupByNiche?: boolean;
  enterLabelEn?: string;
}

export function StudioShowcaseSelector({
  initialSlug = "career-readiness",
  groupByNiche = false,
  enterLabelEn = "Enter studio →",
}: StudioShowcaseSelectorProps) {
  const { lang } = useLanguage();
  const { reduced } = useMotionPreference();
  const [selectedSlug, setSelectedSlug] = useState<AppSlug>(initialSlug);

  const selectedApp =
    OBHASH_APPLICATIONS.find((a) => a.slug === selectedSlug) || OBHASH_APPLICATIONS[0];
  const studioColor = STUDIO_COLORS[selectedApp.slug] || "#7C6CFF";
  const flatMicroNiches = selectedApp.niches.flatMap((n) => n.microNiches);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      {/* Left Studio Selector */}
      <div className="lg:col-span-5 space-y-2.5">
        {OBHASH_APPLICATIONS.map((app) => {
          const isSelected = app.slug === selectedSlug;
          const color = STUDIO_COLORS[app.slug] || "#7C6CFF";
          const focusCount = app.niches.reduce((s, n) => s + n.microNiches.length, 0);

          return (
            <button
              key={app.slug}
              type="button"
              onClick={() => setSelectedSlug(app.slug)}
              style={
                isSelected
                  ? { borderColor: color, boxShadow: `0 0 24px -8px ${color}` }
                  : undefined
              }
              className={`motion-press w-full text-left p-4 rounded-[var(--ai-radius-row)] border transition-[background-color,border-color,box-shadow] duration-200 flex items-center gap-3.5 ${
                isSelected
                  ? "ai-glass-panel bg-[var(--ai-panel-hover)]"
                  : "border-[var(--ai-panel-border)] bg-[var(--ai-panel)]/60 hover:bg-[var(--ai-panel)]"
              }`}
            >
              <span
                aria-hidden="true"
                className="w-3 h-3 rounded-full shrink-0"
                style={{ backgroundColor: color }}
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-[var(--ai-muted)]">
                    Studio {app.number}
                  </span>
                  <span className="text-[13px] font-semibold text-[var(--ai-muted)] tabular-nums">
                    {focusCount} {lang === "bn" ? "টি ক্ষেত্র" : "focus areas"}
                  </span>
                </div>
                <h3 className="font-bold text-sm text-[var(--ai-text)] break-words mt-0.5">
                  {lang === "bn" ? app.nameBn : app.nameEn}
                </h3>
              </div>
            </button>
          );
        })}
      </div>

      {/* Right Active Studio Detail Panel */}
      <GlassCard
        padding="lg"
        className="lg:col-span-7 relative overflow-hidden"
        style={{ viewTransitionName: `studio-card-${selectedApp.slug}` }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full blur-[75px] opacity-30 transition-colors duration-500"
          style={{ backgroundColor: studioColor }}
        />

        <LazyMotion features={domAnimation}>
          <AnimatePresence mode="wait">
            <m.div
              key={selectedApp.slug}
              initial={reduced ? { opacity: 1 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? { opacity: 1 } : { opacity: 0, y: -4 }}
              transition={{ duration: reduced ? 0 : 0.2, ease: MOTION_EASE }}
              className="relative z-10 flex flex-col justify-between gap-6 h-full"
            >
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <span
                    className="w-10 h-10 rounded-[var(--ai-radius-row)] flex items-center justify-center text-xs font-bold border border-white/15 shrink-0"
                    style={{
                      backgroundColor: `${studioColor}22`,
                      color: studioColor,
                    }}
                  >
                    {selectedApp.number}
                  </span>
                  <div>
                    <span
                      className="text-[13px] tracking-normal font-bold"
                      style={{ color: studioColor }}
                    >
                      Studio {selectedApp.number}
                    </span>
                    <h3 className="text-2xl font-bold text-[var(--ai-text)] tracking-tight">
                      {lang === "bn" ? selectedApp.nameBn : selectedApp.nameEn}
                    </h3>
                  </div>
                </div>

                <p className="text-sm text-[var(--ai-muted)] leading-relaxed">
                  {lang === "bn" ? selectedApp.purposeBn : selectedApp.purposeEn}
                </p>

                {groupByNiche ? (
                  <div className="space-y-4 pt-2">
                    {selectedApp.niches.map((niche, nIdx) => (
                      <div key={niche.title} className="space-y-2">
                        <p className="text-[13px] font-bold tracking-normal text-[var(--ai-muted)]">
                          {niche.title} ({niche.microNiches.length})
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {niche.microNiches.map((mItem, mIdx) => {
                            const chipTitle = lang === "bn" ? mItem.titleBn : mItem.titleEn;
                            return (
                              <m.div
                                key={mItem.id}
                                initial={reduced ? false : { opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                  duration: reduced ? 0 : 0.2,
                                  delay: reduced ? 0 : Math.min((nIdx * 2 + mIdx) * STAGGER_STEP, 0.3),
                                  ease: MOTION_EASE,
                                }}
                              >
                                <Link
                                  href={`/apps/${selectedApp.slug}?niche=${mItem.id}`}
                                  title={chipTitle}
                                  className="motion-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--ai-radius-chip)] border border-[var(--ai-panel-border)] bg-[var(--ai-panel)] hover:bg-[var(--ai-panel-hover)] text-xs font-medium text-[var(--ai-text)] leading-snug transition-colors max-w-full"
                                >
                                  <span>{chipTitle}</span>
                                  <span className="text-[var(--ai-muted)] shrink-0">→</span>
                                </Link>
                              </m.div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-2.5 pt-2">
                    <p className="text-[13px] font-bold tracking-normal text-[var(--ai-muted)]">
                      {lang === "bn" ? "উপলব্ধ ফোকাস ক্ষেত্রসমূহ" : "Included Focus Areas"}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {flatMicroNiches.map((mItem, idx) => {
                        const chipTitle = lang === "bn" ? mItem.titleBn : mItem.titleEn;
                        return (
                          <m.div
                            key={mItem.id}
                            initial={reduced ? false : { opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                              duration: reduced ? 0 : 0.2,
                              delay: reduced ? 0 : Math.min(idx * STAGGER_STEP, 0.3),
                              ease: MOTION_EASE,
                            }}
                          >
                            <Link
                              href={`/apps/${selectedApp.slug}?niche=${mItem.id}`}
                              title={chipTitle}
                              className="motion-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--ai-radius-chip)] border border-[var(--ai-panel-border)] bg-[var(--ai-panel)] hover:bg-[var(--ai-panel-hover)] text-xs font-medium text-[var(--ai-text)] leading-snug transition-colors max-w-full"
                            >
                              <span>{chipTitle}</span>
                              <span className="text-[var(--ai-muted)] shrink-0">→</span>
                            </Link>
                          </m.div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--ai-panel-border)]">
                <span className="text-xs text-[var(--ai-muted)]">
                  {selectedApp.flagshipJourney.slice(0, 4).join(" → ")} → ...
                </span>
                <Button href={`/apps/${selectedApp.slug}`} variant="primary" size="md">
                  <span>{lang === "bn" ? "স্টুডিও খুলুন →" : enterLabelEn}</span>
                </Button>
              </div>
            </m.div>
          </AnimatePresence>
        </LazyMotion>
      </GlassCard>
    </div>
  );
}
