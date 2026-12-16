"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { OBHASH_APPLICATIONS } from "@/apps/registry";
import { STUDIO_COLORS } from "@/apps/studio-colors";
import { GlassCard, Tag, Button } from "@/components/ui";
import { NextBestActionCard } from "@/components/shared/NextBestActionCard";
import { TabPanelTransition } from "@/components/shared/MotionPrimitives";
import {
  PortfolioClient,
  type EnrichedEvidence,
} from "@/components/portfolio/PortfolioClient";
import {
  IndependenceProfileClient,
  type EnrichedIndependenceDimension,
} from "@/components/growth/IndependenceProfileClient";
import type { EvidenceRecord } from "@/core/types";
import type { CompetencyGapItem, PersonalizedRecommendation } from "@/core/personalization";

export type ProgressTab = "pathways" | "portfolio" | "independence";

interface ProgressTabsClientProps {
  initialTab: ProgressTab;
  recommendations: PersonalizedRecommendation[];
  gaps: CompetencyGapItem[];
  enrichedEvidence: EnrichedEvidence[];
  independentCount: number;
  aiAssistedCount: number;
  dimensions: EnrichedIndependenceDimension[];
  rawEvidence: EvidenceRecord[];
}

function getStatusVariant(level: string | undefined): "neutral" | "accent" | "independent" {
  if (!level || level === "Unassessed") return "neutral";
  if (level === "Proficient" || level === "Advanced") return "independent";
  return "accent";
}

export function ProgressTabsClient({
  initialTab,
  hasExplicitTabParam = false,
  recommendations,
  gaps,
  enrichedEvidence,
  independentCount,
  aiAssistedCount,
  dimensions,
  rawEvidence,
}: ProgressTabsClientProps & { hasExplicitTabParam?: boolean }) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ProgressTab>(initialTab);

  useEffect(() => {
    if (hasExplicitTabParam) return;
    try {
      const saved = sessionStorage.getItem("obhash_last_progress_tab");
      if (saved === "pathways" || saved === "portfolio" || saved === "independence") {
        const id = requestAnimationFrame(() => setActiveTab(saved));
        return () => cancelAnimationFrame(id);
      }
    } catch {
      // Ignore
    }
  }, [hasExplicitTabParam]);

  const handleSelectTab = (tab: ProgressTab) => {
    setActiveTab(tab);
    try {
      sessionStorage.setItem("obhash_last_progress_tab", tab);
    } catch {
      // Ignore
    }
    router.replace(`/progress?tab=${tab}`, { scroll: false });
  };

  const hasAnyAssessed = gaps.some((g) => g.currentLevel && g.currentLevel !== "Unassessed");
  const topAction = recommendations[0];

  const tabs: Array<{ id: ProgressTab; label: string }> = [
    { id: "pathways", label: "Pathways" },
    { id: "portfolio", label: `Portfolio (${enrichedEvidence.length})` },
    { id: "independence", label: "Independence" },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Unified My Progress Tab Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--ai-panel-border)] pb-4">
        <div>
          <span className="text-[13px] font-bold tracking-normal text-[var(--ai-accent-text)] block">
            My Progress
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ai-text)]">
            Pathways, Portfolio &amp; Independence
          </h1>
        </div>

        <div
          role="tablist"
          aria-label="My Progress sections"
          className="inline-flex rounded-full border border-[var(--ai-panel-border)] bg-[var(--ai-panel)] p-1 self-start sm:self-auto"
        >
          {tabs.map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`progress-tab-${tab.id}`}
                aria-selected={isSelected}
                aria-controls={`progress-panel-${tab.id}`}
                onClick={() => handleSelectTab(tab.id)}
                className={`motion-press px-4 py-1.5 rounded-full text-xs font-bold transition-colors ${
                  isSelected
                    ? "bg-[var(--ai-button-primary-bg)] text-[var(--ai-button-primary-text)]"
                    : "text-[var(--ai-muted)] hover:text-[var(--ai-text)]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <TabPanelTransition panelKey={activeTab}>
        {activeTab === "pathways" && (
          <div
            role="tabpanel"
            id="progress-panel-pathways"
            aria-labelledby="progress-tab-pathways"
            className="space-y-8"
          >
            {topAction && (
              <NextBestActionCard
                title={topAction.title}
                reason={topAction.reason}
                actionUrl={topAction.actionUrl}
              />
            )}

            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold tracking-tight text-[var(--ai-text)]">
                  Next Recommended Milestones
                </h2>
                {!hasAnyAssessed && (
                  <Button href="/apps/career-readiness" variant="primary" size="sm">
                    Take baseline diagnostic →
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {recommendations.map((rec) => {
                  const priorityVariant = rec.priority === "low" ? "neutral" : "accent";
                  return (
                    <Link key={rec.id} href={rec.actionUrl} className="group block">
                      <GlassCard interactive padding="md" className="h-full flex flex-col justify-between gap-4">
                        <div className="space-y-2">
                          <Tag variant={priorityVariant}>{rec.priority} priority</Tag>
                          <h3 className="font-bold text-sm text-[var(--ai-text)]">
                            {rec.title}
                          </h3>
                          <p className="text-xs text-[var(--ai-muted)] leading-relaxed">
                            {rec.reason}
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ai-text)]">
                          <span>Start Activity</span>
                          <span className="inline-block transition-transform duration-200 group-hover:translate-x-1">
                            →
                          </span>
                        </span>
                      </GlassCard>
                    </Link>
                  );
                })}
              </div>
            </section>

            <section className="space-y-4">
              <h2 className="text-lg font-bold tracking-tight text-[var(--ai-text)]">
                Pathway Status Across All Five Applications
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {OBHASH_APPLICATIONS.map((app) => {
                  const appGaps = gaps.filter((g) => g.applicationSlug === app.slug);
                  const studioColor = STUDIO_COLORS[app.slug] || "#7C6CFF";
                  return (
                    <GlassCard key={app.slug} padding="md" className="space-y-4">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="w-8 h-8 rounded-[var(--ai-radius-row)] flex items-center justify-center text-xs font-bold border border-white/15 shrink-0"
                            style={{
                              backgroundColor: `${studioColor}22`,
                              color: studioColor,
                            }}
                          >
                            {app.number}
                          </span>
                          <h3 className="font-bold text-base text-[var(--ai-text)]">
                            {app.nameEn}
                          </h3>
                        </div>
                        <Link
                          href={`/apps/${app.slug}`}
                          className="text-xs font-bold text-[var(--ai-accent-text)] hover:underline shrink-0"
                        >
                          Open App →
                        </Link>
                      </div>

                      <div className="space-y-2">
                        {appGaps.map((g) => {
                          const status = g.currentLevel || "Unassessed";
                          return (
                            <div
                              key={g.competencySlug}
                              className="rounded-[var(--ai-radius-row)] border border-[var(--ai-panel-border)] bg-[var(--ai-panel)] p-3 text-xs space-y-1.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-[var(--ai-text)]">
                                  {g.competencyName}
                                </span>
                                <Tag variant={getStatusVariant(status)}>{status}</Tag>
                              </div>
                              <p className="text-[var(--ai-muted)]">{g.gapSummary}</p>
                            </div>
                          );
                        })}
                      </div>
                    </GlassCard>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {activeTab === "portfolio" && (
          <div
            role="tabpanel"
            id="progress-panel-portfolio"
            aria-labelledby="progress-tab-portfolio"
            className="-mx-4 sm:-mx-6 lg:-mx-8 -my-10"
          >
            <PortfolioClient evidence={enrichedEvidence} />
          </div>
        )}

        {activeTab === "independence" && (
          <div
            role="tabpanel"
            id="progress-panel-independence"
            aria-labelledby="progress-tab-independence"
            className="-mx-4 sm:-mx-6 lg:-mx-8 -my-10"
          >
            <IndependenceProfileClient
              independentCount={independentCount}
              aiAssistedCount={aiAssistedCount}
              dimensions={dimensions}
              evidence={rawEvidence}
              nextMilestoneUrl={topAction?.actionUrl || "/apps/career-readiness"}
              nextMilestoneTitle={topAction?.title || "Take baseline diagnostic"}
            />
          </div>
        )}
      </TabPanelTransition>
    </div>
  );
}
