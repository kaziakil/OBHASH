"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { STUDIO_COLORS } from "@/apps/studio-colors";
import { EmptyStatePanel } from "@/components/shared/AppVisuals";
import { GlassCard, Pill, Button, Tag, ProgressBar } from "@/components/ui";
import {
  CollapsiblePanel,
  usePrefersReducedMotion,
} from "@/components/shared/MotionPrimitives";
import type { EvidenceRecord } from "@/core/types";

export interface EnrichedEvidence extends EvidenceRecord {
  appName: string;
  appNumber: string;
  competencyName: string;
  originHref: string;
}

interface EvidenceGroup {
  groupKey: string;
  latest: EnrichedEvidence;
  attempts: EnrichedEvidence[];
}

function useCountUpOnView(target: number, durationMs = 600) {
  const reducedMotion = usePrefersReducedMotion();
  const ref = React.useRef<HTMLDivElement | null>(null);
  const hasAnimatedRef = React.useRef(false);
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (reducedMotion || target <= 0) {
      const id = requestAnimationFrame(() => setCount(target));
      return () => cancelAnimationFrame(id);
    }

    const startAnim = () => {
      if (hasAnimatedRef.current) {
        setCount(target);
        return;
      }
      hasAnimatedRef.current = true;
      const start = performance.now();
      const tick = (now: number) => {
        const progress = Math.min(1, (now - start) / durationMs);
        const eased = 1 - Math.pow(1 - progress, 3);
        setCount(Math.round(eased * target));
        if (progress < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      const id = requestAnimationFrame(startAnim);
      return () => cancelAnimationFrame(id);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          startAnim();
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [target, durationMs, reducedMotion]);

  return { ref, count: reducedMotion ? target : count };
}

export function PortfolioClient({
  evidence,
}: {
  evidence: EnrichedEvidence[];
}) {
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});

  const independentCount = evidence.filter((e) => e.assistanceMode === "independent").length;
  const aiAssistedCount = evidence.filter((e) => e.assistanceMode === "ai_assisted").length;

  const { ref: countRef, count: animatedIndependent } = useCountUpOnView(independentCount, 600);
  const { count: animatedAiAssisted } = useCountUpOnView(aiAssistedCount, 600);

  // Group separate attempts of the same activity + provenance mode without deleting any data
  const groups = useMemo<EvidenceGroup[]>(() => {
    const map = new Map<string, EnrichedEvidence[]>();
    for (const item of evidence) {
      const key = `${item.applicationSlug}::${item.sourceType}::${item.title}::${item.microNicheId || ""}::${item.assistanceMode}`;
      const list = map.get(key) || [];
      list.push(item);
      map.set(key, list);
    }

    const result: EvidenceGroup[] = [];
    for (const [groupKey, list] of map.entries()) {
      const sorted = [...list].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      result.push({
        groupKey,
        latest: sorted[0],
        attempts: sorted,
      });
    }
    return result;
  }, [evidence]);

  const toggleGroup = (key: string) => {
    setExpandedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header GlassCard */}
      <GlassCard padding="lg" className="space-y-5 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full blur-[80px] opacity-20"
          style={{ backgroundColor: "#7C6CFF" }}
        />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <span className="text-[13px] font-bold tracking-normal text-[var(--ai-accent-text)] block">
              Evidence &amp; Artifacts
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--ai-text)]">
              My Portfolio ({evidence.length})
            </h1>
            <p className="text-xs sm:text-sm text-[var(--ai-muted)] leading-relaxed">
              What you have created, completed, and demonstrated across all five studios—each artifact linked back to its original activity.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <Button href="/growth/independence" variant="ghost" size="sm">
              Independence Profile
            </Button>
            <Button href="/apps" variant="primary" size="sm">
              Add Evidence in Apps →
            </Button>
          </div>
        </div>

        <div ref={countRef} className="relative z-10 flex flex-wrap gap-2.5 pt-1">
          <Pill variant="independent" className="tabular-nums">
            Independent: {animatedIndependent}
          </Pill>
          <Pill variant="ai_assisted" className="tabular-nums">
            AI-Assisted: {animatedAiAssisted}
          </Pill>
        </div>
      </GlassCard>

      {groups.length === 0 ? (
        <EmptyStatePanel
          title="No portfolio evidence recorded yet"
          description="Complete a diagnostic assessment, practical challenge, retention check, or prototype iteration in any of the five OBHASH applications to build your evidence-backed portfolio."
          ctaLabel="Explore Applications →"
          ctaHref="/apps"
        />
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {groups.map(({ groupKey, latest, attempts }) => {
            const studioColor = STUDIO_COLORS[latest.applicationSlug] || "#7C6CFF";
            const isIndependent = latest.assistanceMode === "independent";
            const leftEdgeClass = isIndependent
              ? "border-l-[3px] border-l-[var(--ai-independent)]"
              : "border-l-[3px] border-l-[var(--ai-assisted)]";
            const isExpanded = Boolean(expandedGroups[groupKey]);

            return (
              <GlassCard
                key={groupKey}
                padding="md"
                className={`space-y-4 flex flex-col justify-between ${leftEdgeClass}`}
              >
                <div className="space-y-3">
                  {/* Top Row: Studio Icon + Name (left), Provenance & Status Tags (right) */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-7 h-7 rounded-[8px] flex items-center justify-center text-[13px] font-bold border border-white/15 shrink-0"
                        style={{
                          backgroundColor: `${studioColor}22`,
                          color: studioColor,
                        }}
                      >
                        {latest.appNumber}
                      </span>
                      <span className="text-xs font-semibold text-[var(--ai-muted)] break-words">
                        {latest.appName}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <Tag variant={isIndependent ? "independent" : "ai_assisted"}>
                        {isIndependent ? "Independent" : "AI-Assisted"}
                      </Tag>
                      <Tag variant="neutral">Evidence Demonstrated</Tag>
                    </div>
                  </div>

                  {/* Title + Attempt Count Badge */}
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-bold text-base text-[var(--ai-text)]">
                      {latest.title}
                    </h2>
                    {attempts.length > 1 && (
                      <Tag variant="accent" className="tabular-nums">
                        ×{attempts.length} attempts
                      </Tag>
                    )}
                  </div>

                  <p className="text-xs text-[var(--ai-muted)] leading-relaxed">
                    {latest.summary}
                  </p>

                  {/* Score + Thin Animated Bar */}
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[var(--ai-text)]">
                        {latest.proficiencyDemonstrated}
                      </span>
                      <span className="font-bold text-[var(--ai-text)] tabular-nums">
                        {latest.score}/5
                      </span>
                    </div>
                    <ProgressBar
                      value={latest.score}
                      max={5}
                      variant={isIndependent ? "independent" : "ai_assisted"}
                      label={`${latest.title} score`}
                    />
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-[13px] text-[var(--ai-muted)]">
                    <span>Competency: {latest.competencyName}</span>
                    {latest.microNicheTitle && <span>• Niche: {latest.microNicheTitle}</span>}
                  </div>

                  {/* Expandable Attempt History for Grouped Attempts */}
                  {attempts.length > 1 && (
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => toggleGroup(groupKey)}
                        aria-expanded={isExpanded}
                        className="text-[13px] font-bold text-[var(--ai-accent-text)] hover:underline inline-flex items-center gap-1"
                      >
                        <span>
                          {isExpanded
                            ? "Hide attempt history"
                            : `View all ${attempts.length} attempts`}
                        </span>
                        <span
                          className={`inline-block transition-transform duration-150 ${
                            isExpanded ? "rotate-180" : ""
                          }`}
                        >
                          ▾
                        </span>
                      </button>

                      <CollapsiblePanel open={isExpanded}>
                        <div className="mt-2.5 space-y-1.5 border-t border-[var(--ai-panel-border)] pt-2.5">
                          {attempts.map((att, idx) => (
                            <div
                              key={att.id}
                              className="flex items-center justify-between gap-2 text-[13px] rounded-[var(--ai-radius-row)] bg-[var(--ai-panel)] px-3 py-1.5"
                            >
                              <span className="text-[var(--ai-muted)] tabular-nums">
                                Attempt #{attempts.length - idx} •{" "}
                                {new Date(att.createdAt).toLocaleString()}
                              </span>
                              <span className="font-bold text-[var(--ai-text)] tabular-nums">
                                {att.proficiencyDemonstrated} ({att.score}/5)
                              </span>
                            </div>
                          ))}
                        </div>
                      </CollapsiblePanel>
                    </div>
                  )}
                </div>

                {/* Footer Action */}
                <div className="flex items-center justify-between pt-3 border-t border-[var(--ai-panel-border)] text-xs">
                  <span className="text-[13px] text-[var(--ai-muted)] tabular-nums">
                    Latest: {new Date(latest.createdAt).toLocaleDateString()}
                  </span>
                  <Link
                    href={latest.originHref}
                    className="group inline-flex items-center gap-1 font-bold text-[var(--ai-text)] hover:text-[var(--ai-accent-text)] transition-colors"
                  >
                    <span>Return to Activity</span>
                    <span className="inline-block transition-transform duration-200 group-hover:translate-x-1">
                      →
                    </span>
                  </Link>
                </div>
              </GlassCard>
            );
          })}
        </section>
      )}
    </div>
  );
}
