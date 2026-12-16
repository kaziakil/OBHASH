"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/lib/i18n/context";
import { getAllMicroNiches } from "@/apps/registry";
import { AppEmblem, WorkflowStatePill } from "@/components/shared/AppVisuals";
import { StudioShowcaseSelector } from "@/components/shared/StudioShowcaseSelector";
import { GlassCard, Pill, Button, Tag } from "@/components/ui";
import {
  RevealOnScroll,
  StaggerItem,
} from "@/components/shared/MotionPrimitives";
import type { AppSlug } from "@/core/types";

const SAMPLE_LEDGER_ROWS = [
  {
    slug: "critical-thinking" as AppSlug,
    title: "BCS Preliminary Reasoning",
    sub: "Closed-book deduction",
    prov: "independent" as const,
    state: "evidence_demonstrated" as const,
  },
  {
    slug: "career-readiness" as AppSlug,
    title: "Technical Interview Prep",
    sub: "System trade-off practice",
    prov: "ai_assisted" as const,
    state: "in_progress" as const,
  },
  {
    slug: "creative-development" as AppSlug,
    title: "Campus Prototype v2",
    sub: "48h test + human reflection",
    prov: "independent" as const,
    state: "completed" as const,
  },
];

const CYCLE_STEPS = [
  { en: "Assess", bn: "মূল্যায়ন", descEn: "Establish an honest baseline", descBn: "বর্তমান অবস্থান বুঝুন" },
  { en: "Understand", bn: "বিশ্লেষণ", descEn: "Spot real capability gaps", descBn: "সক্ষমতার ঘাটতি চিহ্নিত করুন" },
  { en: "Develop", bn: "বিকাশ", descEn: "Follow tailored pathways", descBn: "নির্ধারিত পথে এগোন" },
  { en: "Practice", bn: "অনুশীলন", descEn: "Solve real-world tasks", descBn: "বাস্তব সমস্যা সমাধান করুন" },
  { en: "Reflect", bn: "পর্যালোচনা", descEn: "Examine your own reasoning", descBn: "নিজের যুক্তি যাচাই করুন" },
  { en: "Demonstrate", bn: "প্রমাণ", descEn: "Prove skill without AI", descBn: "এআই ছাড়া দক্ষতা প্রমাণ করুন" },
  { en: "Adapt", bn: "সমন্বয়", descEn: "Evolve with new evidence", descBn: "নতুন প্রমাণের সাথে এগিয়ে যান" },
];

export function V2LandingClient() {
  const { lang } = useLanguage();
  const router = useRouter();
  const [ledgerFilter, setLedgerFilter] = useState<"all" | "independent" | "ai_assisted">("all");
  const totalMicroNiches = getAllMicroNiches().length;

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("marketing") === "1") return;
      const hasLast = Boolean(localStorage.getItem("obhash_last_activity"));
      const hasOnboard = Boolean(localStorage.getItem("obhash_onboarding_profile"));
      if (hasLast || hasOnboard) {
        router.replace("/today");
      }
    } catch {
      // Ignore storage errors
    }
  }, [router]);

  return (
    <div className="flex-1 flex flex-col">
      {/* 1. Editorial AI Hero + Capability Ledger */}
      <section className="border-b border-[var(--ai-panel-border)] py-14 sm:py-20 lg:py-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Hero Column */}
            <div className="lg:col-span-7 space-y-6">
              <StaggerItem index={0}>
                <Pill variant="neutral">
                  <span
                    className="w-2 h-2 rounded-full bg-[var(--ai-independent)] animate-pulse"
                    aria-hidden="true"
                  />
                  <span>
                    {lang === "bn"
                      ? "মানব সক্ষমতা প্রথম • এআই সহায়ক মাত্র"
                      : "Human capability first, AI as a catalyst"}
                  </span>
                </Pill>
              </StaggerItem>

              <StaggerItem index={1}>
                <h1 className="text-[clamp(36px,5.4vw,66px)] font-bold tracking-[-0.03em] leading-[1.06] text-[var(--ai-text)]">
                  {lang === "bn" ? (
                    <>
                      এআই-এর সাথে আরও সক্ষম হন।{" "}
                      <span className="ai-gradient-shift">
                        এআই ছাড়াও স্বাধীন থাকুন।
                      </span>
                    </>
                  ) : (
                    <>
                      Get more capable with AI.{" "}
                      <span className="ai-gradient-shift">
                        Prove it without it.
                      </span>
                    </>
                  )}
                </h1>
              </StaggerItem>

              <StaggerItem index={2}>
                <p className="text-base sm:text-lg text-[var(--ai-muted)] leading-relaxed max-w-[520px]">
                  {lang === "bn"
                    ? "বাংলাদেশের শিক্ষার্থী, চাকরিপ্রার্থী এবং পেশাজীবীদের জন্য একটি সমন্বিত প্ল্যাটফর্ম—যেখানে এআই আপনার কাজ করে দেয় না, বরং আপনার চিন্তা, দক্ষতা এবং আত্মনির্ভরতা গড়ে তোলে।"
                    : "An editorial capability studio for Bangladesh and beyond. Practice real-world reasoning, communication, career readiness, and creative prototyping—while keeping independent mastery separate from AI assistance."}
                </p>
              </StaggerItem>

              <StaggerItem index={3}>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                  <Button
                    href="/onboarding"
                    variant="primary"
                    size="lg"
                    className="shadow-[0_0_26px_rgba(124,108,255,0.4)] hover:-translate-y-0.5"
                  >
                    <span>{lang === "bn" ? "আপনার যাত্রা শুরু করুন" : "Get Started — Choose Your Path"}</span>
                    <span>→</span>
                  </Button>
                  <Button href="/apps" variant="ghost" size="lg">
                    <span>
                      {lang === "bn"
                        ? `৫টি অ্যাপ ও ${totalMicroNiches}টি ক্ষেত্র দেখুন`
                        : `Explore 5 Studios & ${totalMicroNiches} Paths`}
                    </span>
                  </Button>
                </div>
              </StaggerItem>
            </div>

            {/* Right Interactive Preview: Capability Ledger */}
            <StaggerItem index={2} className="lg:col-span-5">
              <GlassCard padding="md" className="space-y-4">
                <div className="flex items-center justify-between border-b border-[var(--ai-panel-border)] pb-3.5">
                  <div>
                    <span className="text-xs font-bold tracking-normal text-[var(--ai-accent-text)] block">
                      {lang === "bn" ? "নমুনা প্রমাণ লেজার" : "Capability ledger"}
                    </span>
                    <h2 className="text-sm font-bold text-[var(--ai-text)] mt-0.5">
                      {lang === "bn" ? "স্বাধীন বনাম এআই-সহায়ক প্রমাণ" : "Independent vs. AI-Assisted Proof"}
                    </h2>
                  </div>
                  <Tag variant="neutral">Demo Preview</Tag>
                </div>

                {/* Interactive Provenance Pill Toggles */}
                <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter sample evidence">
                  {[
                    { id: "all" as const, en: "All", bn: "সব" },
                    { id: "independent" as const, en: "Independent", bn: "স্বাধীন" },
                    { id: "ai_assisted" as const, en: "AI-Assisted", bn: "এআই-সহায়ক" },
                  ].map((tab) => {
                    const isActive = ledgerFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setLedgerFilter(tab.id)}
                        className={`motion-press px-3 py-1 rounded-full text-[13px] font-semibold border transition-colors ${
                          isActive
                            ? tab.id === "independent"
                              ? "bg-[var(--ai-independent-soft)] border-[var(--ai-independent)]/50 text-[var(--ai-independent)]"
                              : tab.id === "ai_assisted"
                              ? "bg-[var(--ai-assisted-soft)] border-[var(--ai-assisted)]/50 text-[var(--ai-assisted)]"
                              : "bg-[var(--ai-button-primary-bg)] border-transparent text-[var(--ai-button-primary-text)]"
                            : "bg-[var(--ai-panel)] border-[var(--ai-panel-border)] text-[var(--ai-muted)] hover:text-[var(--ai-text)]"
                        }`}
                      >
                        {lang === "bn" ? tab.bn : tab.en}
                      </button>
                    );
                  })}
                </div>

                {/* All 3 rows remain mounted; non-matching rows fade to 18% opacity & scale(0.98) */}
                <div className="space-y-2.5">
                  {SAMPLE_LEDGER_ROWS.map((row, idx) => {
                    const isMatch = ledgerFilter === "all" || row.prov === ledgerFilter;
                    const leftBorder =
                      row.prov === "independent"
                        ? "border-l-[3px] border-l-[var(--ai-independent)]"
                        : "border-l-[3px] border-l-[var(--ai-assisted)]";

                    return (
                      <div
                        key={row.title}
                        className={`ai-glass-panel rounded-[var(--ai-radius-row)] p-3 flex items-center justify-between gap-2 transition-[opacity,transform] duration-[350ms] ease-[var(--ease-standard)] ${leftBorder} ${
                          idx === 0 ? "ai-light-sweep" : ""
                        } ${isMatch ? "opacity-100 scale-100" : "opacity-[0.18] scale-[0.98]"}`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <AppEmblem slug={row.slug} className="w-8 h-8" />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[var(--ai-text)] break-words">
                              {row.title}
                            </p>
                            <p className="text-[13px] text-[var(--ai-muted)]">{row.sub}</p>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <Tag variant={row.prov === "independent" ? "independent" : "ai_assisted"}>
                            {row.prov === "independent" ? "Independent" : "AI-Assisted"}
                          </Tag>
                          <WorkflowStatePill state={row.state} />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-2 border-t border-[var(--ai-panel-border)] flex items-center justify-between text-[13px]">
                  <span className="text-[var(--ai-muted)]">
                    {lang === "bn" ? "কোনো কাল্পনিক স্কোর নেই" : "Provenance-tracked • No inflated scores"}
                  </span>
                  <Link href="/dashboard" className="font-bold text-[var(--ai-accent-text)] hover:underline">
                    {lang === "bn" ? "ড্যাশবোর্ড দেখুন →" : "Open Workspace →"}
                  </Link>
                </div>
              </GlassCard>
            </StaggerItem>
          </div>
        </div>
      </section>

      {/* 2. Interactive Five-Studio Showcase */}
      <section className="py-14 sm:py-20 border-b border-[var(--ai-panel-border)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <span className="text-xs font-bold tracking-normal text-[var(--ai-accent-text)]">
                {lang === "bn" ? "পাঁচটি সমন্বিত স্টুডিও" : "Five Integrated Studios"}
              </span>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-[var(--ai-text)]">
                {lang === "bn"
                  ? "একটি প্ল্যাটফর্মে সক্ষমতা বিকাশের পাঁচটি ক্ষেত্র"
                  : "One platform across five human capability domains"}
              </h2>
            </div>
            <Link
              href="/apps"
              className="text-xs font-bold text-[var(--ai-accent-text)] hover:underline shrink-0"
            >
              {lang === "bn" ? "সবগুলো ২৪টি মাইক্রো-নিশ দেখুন →" : "Explore all 24 focus areas →"}
            </Link>
          </div>

          <StudioShowcaseSelector enterLabelEn="Enter studio →" />
        </div>
      </section>

      {/* 3. Unified 7-Stage Development Meridian */}
      <RevealOnScroll>
        <section className="py-12 sm:py-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <div className="space-y-1">
              <span className="text-xs font-bold tracking-normal text-[var(--ai-accent-text)]">
                {lang === "bn" ? "সমন্বিত বিকাশ চক্র" : "The Unified Capability Cycle"}
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ai-text)]">
                {lang === "bn"
                  ? "প্রতিটি স্টুডিওতে সাত ধাপের ধারাবাহিক প্রক্রিয়া"
                  : "Assess → Understand → Develop → Practice → Reflect → Demonstrate → Adapt"}
              </h2>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
              {CYCLE_STEPS.map((step, i) => (
                <GlassCard key={step.en} interactive padding="sm" className="rounded-[var(--ai-radius-row)]">
                  <span className="text-[13px] font-bold text-[var(--ai-accent-text)] tabular-nums">
                    0{i + 1}
                  </span>
                  <h3 className="font-bold text-sm text-[var(--ai-text)] mt-1">
                    {lang === "bn" ? step.bn : step.en}
                  </h3>
                  <p className="text-[13px] text-[var(--ai-muted)] mt-1">
                    {lang === "bn" ? step.descBn : step.descEn}
                  </p>
                </GlassCard>
              ))}
            </div>
          </div>
        </section>
      </RevealOnScroll>
    </div>
  );
}
