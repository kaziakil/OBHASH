"use client";

import React from "react";
import Link from "next/link";
import { STUDIO_COLORS } from "@/apps/studio-colors";
import { GlassCard, Pill, Tag, ProgressBar } from "@/components/ui";
import { CapabilityTimeline } from "@/components/growth/CapabilityTimeline";
import type { IndependenceProfileSummary } from "@/core/evidence";
import type { EvidenceRecord } from "@/core/types";

export interface EnrichedIndependenceDimension {
  competencySlug: string;
  competencyName: string;
  applicationSlug: IndependenceProfileSummary["dimensions"][number]["applicationSlug"];
  appName: string;
  appNumber: string;
  verificationStatus: IndependenceProfileSummary["dimensions"][number]["verificationStatus"];
  averageIndependentScore: number | null;
  independentEvidenceCount: number;
  averageAiAssistedScore: number | null;
  aiAssistedEvidenceCount: number;
  latestEvidenceTitle: string | null;
}

export function IndependenceProfileClient({
  independentCount,
  aiAssistedCount,
  dimensions,
  evidence,
  nextMilestoneUrl,
  nextMilestoneTitle,
}: {
  independentCount: number;
  aiAssistedCount: number;
  dimensions: EnrichedIndependenceDimension[];
  evidence: EvidenceRecord[];
  nextMilestoneUrl: string;
  nextMilestoneTitle: string;
}) {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header GlassCard */}
      <GlassCard padding="lg" className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full blur-[80px] opacity-20"
          style={{ backgroundColor: "#7C6CFF" }}
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <span className="text-[13px] font-bold tracking-normal text-[var(--ai-accent-text)] block">
              My Growth &amp; Independence
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--ai-text)]">
              Independence Profile
            </h1>
            <p className="text-sm text-[var(--ai-muted)] leading-relaxed">
              What capabilities you are developing, and how independently you can demonstrate them.
            </p>
            <p className="text-sm sm:text-base font-medium text-[var(--ai-text)] pt-1">
              Your capability is never reduced to a single arbitrary score.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Pill variant="independent" className="tabular-nums">
              Independent Evidence: {independentCount}
            </Pill>
            <Pill variant="ai_assisted" className="tabular-nums">
              AI-Assisted Evidence: {aiAssistedCount}
            </Pill>
          </div>
        </div>
      </GlassCard>

      {/* Capability Timeline above Competency Cards */}
      <CapabilityTimeline
        evidence={evidence}
        nextMilestoneUrl={nextMilestoneUrl}
        nextMilestoneTitle={nextMilestoneTitle}
      />

      {/* Competency Cards Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {dimensions.map((dim) => {
          const studioColor = STUDIO_COLORS[dim.applicationSlug] || "#7C6CFF";
          const isIndependentlyVerified =
            dim.verificationStatus === "independently-verified" ||
            dim.verificationStatus === "balanced";

          return (
            <GlassCard
              key={dim.competencySlug}
              padding="md"
              className="flex flex-col justify-between gap-5"
            >
              <div className="space-y-4">
                {/* Card Header: Studio Name + Competency Title (left) & Verification Tag (right) */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span
                      className="w-7 h-7 rounded-[8px] flex items-center justify-center text-[13px] font-bold border border-white/15 shrink-0 mt-0.5"
                      style={{
                        backgroundColor: `${studioColor}22`,
                        color: studioColor,
                      }}
                    >
                      {dim.appNumber}
                    </span>
                    <div className="min-w-0">
                      <span className="text-xs text-[var(--ai-muted)] block break-words">
                        {dim.appName}
                      </span>
                      <h2 className="font-bold text-base text-[var(--ai-text)] leading-snug">
                        {dim.competencyName}
                      </h2>
                    </div>
                  </div>

                  <Tag
                    variant={isIndependentlyVerified ? "independent" : "neutral"}
                    className="shrink-0"
                  >
                    {isIndependentlyVerified ? "Independently verified" : "Unverified"}
                  </Tag>
                </div>

                {/* Stacked Meters: Independent (teal) and AI-Assisted (amber) */}
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[var(--ai-independent)]">
                        Independent
                      </span>
                      <span className="font-semibold text-[var(--ai-text)] tabular-nums">
                        {dim.averageIndependentScore !== null
                          ? `${dim.averageIndependentScore} / 5`
                          : "Not verified yet"}
                      </span>
                    </div>
                    <ProgressBar
                      value={dim.averageIndependentScore ?? 0}
                      max={5}
                      variant="independent"
                      animateOnView
                      label={`${dim.competencyName} independent mastery`}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[var(--ai-assisted)]">
                        AI-Assisted
                      </span>
                      <span className="font-semibold text-[var(--ai-text)] tabular-nums">
                        {dim.averageAiAssistedScore !== null
                          ? `${dim.averageAiAssistedScore} / 5`
                          : "Not verified yet"}
                      </span>
                    </div>
                    <ProgressBar
                      value={dim.averageAiAssistedScore ?? 0}
                      max={5}
                      variant="ai_assisted"
                      animateOnView
                      label={`${dim.competencyName} AI-assisted score`}
                    />
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between gap-3 pt-3 border-t border-[var(--ai-panel-border)] text-xs">
                <span className="text-[var(--ai-muted)] break-words">
                  {dim.latestEvidenceTitle
                    ? `Latest: ${dim.latestEvidenceTitle}`
                    : "No evidence recorded yet"}
                </span>
                <Link
                  href={`/apps/${dim.applicationSlug}`}
                  className="group inline-flex items-center gap-1 font-bold text-[var(--ai-text)] hover:text-[var(--ai-independent)] transition-colors shrink-0"
                >
                  <span>Verify</span>
                  <span className="inline-block transition-transform duration-200 group-hover:translate-x-1">
                    →
                  </span>
                </Link>
              </div>
            </GlassCard>
          );
        })}
      </section>
    </div>
  );
}
