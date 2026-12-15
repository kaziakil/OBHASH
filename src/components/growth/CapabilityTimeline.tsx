"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { OBHASH_APPLICATIONS } from "@/apps/registry";
import { GlassCard, Button, Tag } from "@/components/ui";
import { usePrefersReducedMotion } from "@/components/shared/MotionPrimitives";
import type { AppSlug, EvidenceRecord } from "@/core/types";

interface TimelinePoint {
  id: string;
  weekIndex: number;
  weekLabel: string;
  mode: "independent" | "ai_assisted";
  score: number;
  title: string;
  dateLabel: string;
  count: number;
}

interface CapabilityTimelineProps {
  evidence: EvidenceRecord[];
  nextMilestoneUrl: string;
  nextMilestoneTitle: string;
}

const SVG_WIDTH = 720;
const SVG_HEIGHT = 240;
const PAD_LEFT = 42;
const PAD_RIGHT = 24;
const PAD_TOP = 20;
const PAD_BOTTOM = 36;

function computePolylineLength(coords: Array<{ x: number; y: number }>): number {
  let len = 0;
  for (let i = 1; i < coords.length; i++) {
    len += Math.hypot(coords[i].x - coords[i - 1].x, coords[i].y - coords[i - 1].y);
  }
  return Math.max(len, 1);
}

export function CapabilityTimeline({
  evidence,
  nextMilestoneUrl,
  nextMilestoneTitle,
}: CapabilityTimelineProps) {
  const [studioFilter, setStudioFilter] = useState<"all" | AppSlug>("all");
  const [weeksRange, setWeeksRange] = useState<4 | 12>(4);
  const [activePoint, setActivePoint] = useState<TimelinePoint | null>(null);
  const [drawn, setDrawn] = useState(false);
  const chartRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (reducedMotion) return;
    const node = chartRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      const id = requestAnimationFrame(() => setDrawn(true));
      return () => cancelAnimationFrame(id);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setDrawn(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [reducedMotion]);

  const { independentPoints, aiAssistedPoints, allPoints, summaryText } = useMemo(() => {
    const nowMs = evidence.reduce(
      (max, ev) => Math.max(max, new Date(ev.createdAt).getTime()),
      0
    );
    const referenceMs = nowMs > 0 ? nowMs : Date.UTC(2026, 11, 15);
    const weekMs = 7 * 24 * 60 * 60 * 1000;
    const windowStartMs = referenceMs - weeksRange * weekMs;

    const filtered = evidence.filter((ev) => {
      if (studioFilter !== "all" && ev.applicationSlug !== studioFilter) return false;
      const t = new Date(ev.createdAt).getTime();
      return t >= windowStartMs && t <= referenceMs;
    });

    const buildSeries = (mode: "independent" | "ai_assisted"): TimelinePoint[] => {
      const buckets = new Map<number, EvidenceRecord[]>();
      for (const ev of filtered) {
        if (ev.assistanceMode !== mode) continue;
        const t = new Date(ev.createdAt).getTime();
        const ageWeeks = Math.floor((referenceMs - t) / weekMs);
        const weekIdx = Math.max(0, Math.min(weeksRange - 1, weeksRange - 1 - ageWeeks));
        const list = buckets.get(weekIdx) || [];
        list.push(ev);
        buckets.set(weekIdx, list);
      }

      return Array.from(buckets.entries())
        .sort(([a], [b]) => a - b)
        .map(([weekIndex, items]) => {
          const sorted = [...items].sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
          const avg =
            Math.round((items.reduce((s, i) => s + i.score, 0) / items.length) * 10) / 10;
          const latest = sorted[0];
          return {
            id: `${mode}-w${weekIndex}`,
            weekIndex,
            weekLabel: `W${weekIndex + 1}`,
            mode,
            score: avg,
            title: latest.title,
            dateLabel: new Date(latest.createdAt).toLocaleDateString(),
            count: items.length,
          };
        });
    };

    const ind = buildSeries("independent");
    const ai = buildSeries("ai_assisted");
    const combined = [...ind, ...ai].sort((a, b) => a.weekIndex - b.weekIndex);

    let summary = "";
    if (ind.length >= 2) {
      const delta = Math.round((ind[ind.length - 1].score - ind[0].score) * 10) / 10;
      if (delta > 0) {
        summary = `Your independent score rose ${delta} in ${weeksRange} weeks.`;
      } else if (delta < 0) {
        summary = `Your independent score shifted ${delta} in ${weeksRange} weeks.`;
      } else {
        summary = `Your independent score held steady at ${ind[0].score}/5 over ${weeksRange} weeks.`;
      }
    } else if (ai.length >= 2) {
      const delta = Math.round((ai[ai.length - 1].score - ai[0].score) * 10) / 10;
      summary =
        delta >= 0
          ? `Your AI-assisted score changed by +${delta} across ${weeksRange} weeks.`
          : `Your AI-assisted score changed by ${delta} across ${weeksRange} weeks.`;
    } else if (combined.length >= 2) {
      summary = `Recorded ${ind.length} independent and ${ai.length} AI-assisted weekly points over ${weeksRange} weeks.`;
    }

    return {
      independentPoints: ind,
      aiAssistedPoints: ai,
      allPoints: combined,
      summaryText: summary,
    };
  }, [evidence, studioFilter, weeksRange]);

  const plotWidth = SVG_WIDTH - PAD_LEFT - PAD_RIGHT;
  const plotHeight = SVG_HEIGHT - PAD_TOP - PAD_BOTTOM;

  const toX = (weekIndex: number) => {
    if (weeksRange <= 1) return PAD_LEFT + plotWidth / 2;
    return PAD_LEFT + (weekIndex / (weeksRange - 1)) * plotWidth;
  };
  const toY = (score: number) => {
    const clamped = Math.max(0, Math.min(5, score));
    return PAD_TOP + plotHeight - (clamped / 5) * plotHeight;
  };

  const indCoords = independentPoints.map((p) => ({ x: toX(p.weekIndex), y: toY(p.score), point: p }));
  const aiCoords = aiAssistedPoints.map((p) => ({ x: toX(p.weekIndex), y: toY(p.score), point: p }));

  const indPath = indCoords.map((c, i) => `${i === 0 ? "M" : "L"} ${c.x} ${c.y}`).join(" ");
  const aiPath = aiCoords.map((c, i) => `${i === 0 ? "M" : "L"} ${c.x} ${c.y}`).join(" ");
  const indLength = computePolylineLength(indCoords);
  const aiLength = computePolylineLength(aiCoords);

  const hasEnoughPoints = allPoints.length >= 2;
  const isDrawn = reducedMotion || drawn;

  return (
    <GlassCard padding="md" className="space-y-5">
      {/* Header & Filter Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="text-[13px] font-bold tracking-normal text-[var(--ai-accent-text)] block">
            Capability Timeline
          </span>
          <h2 className="text-xl font-bold text-[var(--ai-text)] tracking-tight">
            Independent vs. AI-Assisted Trend
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="timeline-studio-filter" className="sr-only">
            Filter timeline by studio
          </label>
          <select
            id="timeline-studio-filter"
            value={studioFilter}
            onChange={(e) => setStudioFilter(e.target.value as "all" | AppSlug)}
            className="rounded-full border border-[var(--ai-panel-border)] bg-[var(--ai-panel)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ai-text)] focus:outline-none"
          >
            <option value="all">All studios</option>
            {OBHASH_APPLICATIONS.map((app) => (
              <option key={app.slug} value={app.slug}>
                {app.nameEn}
              </option>
            ))}
          </select>

          <div
            role="group"
            aria-label="Timeline week range"
            className="inline-flex rounded-full border border-[var(--ai-panel-border)] bg-[var(--ai-panel)] p-0.5"
          >
            {([4, 12] as const).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setWeeksRange(w)}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                  weeksRange === w
                    ? "bg-[var(--ai-button-primary-bg)] text-[var(--ai-button-primary-text)]"
                    : "text-[var(--ai-muted)] hover:text-[var(--ai-text)]"
                }`}
              >
                {w}-week
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Chart or Empty State */}
      <div ref={chartRef} className="relative">
        {!hasEnoughPoints ? (
          <div className="rounded-[var(--ai-radius-row)] border border-dashed border-[var(--ai-panel-border)] bg-[var(--ai-panel)]/50 p-8 text-center space-y-3">
            <p className="text-sm font-semibold text-[var(--ai-text)]">
              Complete two activities to see your trend
            </p>
            <p className="text-xs text-[var(--ai-muted)] max-w-md mx-auto">
              Only real evidence records across separate weeks are plotted—no scores are simulated or smoothed.
            </p>
            <div className="pt-1">
              <Button href={nextMilestoneUrl} variant="primary" size="sm">
                {nextMilestoneTitle ? `Next: ${nextMilestoneTitle} →` : "Go to Next Milestone →"}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Legend */}
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <span className="inline-flex items-center gap-1.5 text-[var(--ai-independent)] font-semibold">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--ai-independent)]" />
                Independent
              </span>
              <span className="inline-flex items-center gap-1.5 text-[var(--ai-assisted)] font-semibold">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--ai-assisted)]" />
                AI-Assisted
              </span>
            </div>

            <div className="relative w-full overflow-x-auto">
              <svg
                viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
                className="w-full h-auto min-w-[320px] select-none"
                role="img"
                aria-label={`Capability timeline chart over ${weeksRange} weeks`}
              >
                {/* Horizontal Score Grid Lines (1..5) */}
                {[1, 2, 3, 4, 5].map((score) => {
                  const y = toY(score);
                  return (
                    <g key={score}>
                      <line
                        x1={PAD_LEFT}
                        y1={y}
                        x2={SVG_WIDTH - PAD_RIGHT}
                        y2={y}
                        stroke="currentColor"
                        className="text-[var(--ai-panel-border)]"
                        strokeDasharray="3 4"
                      />
                      <text
                        x={PAD_LEFT - 10}
                        y={y + 4}
                        textAnchor="end"
                        className="fill-[var(--ai-muted)] text-xs "
                      >
                        {score}
                      </text>
                    </g>
                  );
                })}

                {/* X-Axis Week Labels */}
                {Array.from({ length: weeksRange }, (_, idx) => {
                  const x = toX(idx);
                  return (
                    <text
                      key={idx}
                      x={x}
                      y={SVG_HEIGHT - 10}
                      textAnchor="middle"
                      className="fill-[var(--ai-muted)] text-xs "
                    >
                      W{idx + 1}
                    </text>
                  );
                })}

                {/* Independent Series Line (Teal) */}
                {indCoords.length >= 2 && (
                  <path
                    d={indPath}
                    fill="none"
                    stroke="var(--ai-independent)"
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={indLength}
                    strokeDashoffset={isDrawn ? 0 : indLength}
                    style={{
                      transition: reducedMotion
                        ? "none"
                        : "stroke-dashoffset 1.2s cubic-bezier(0.22, 1, 0.36, 1)",
                    }}
                  />
                )}

                {/* AI-Assisted Series Line (Amber) */}
                {aiCoords.length >= 2 && (
                  <path
                    d={aiPath}
                    fill="none"
                    stroke="var(--ai-assisted)"
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={aiLength}
                    strokeDashoffset={isDrawn ? 0 : aiLength}
                    style={{
                      transition: reducedMotion
                        ? "none"
                        : "stroke-dashoffset 1.2s cubic-bezier(0.22, 1, 0.36, 1)",
                    }}
                  />
                )}

                {/* Interactive Keyboard-Accessible Points */}
                {[...indCoords, ...aiCoords].map(({ x, y, point }) => {
                  const isInd = point.mode === "independent";
                  const color = isInd ? "var(--ai-independent)" : "var(--ai-assisted)";
                  const isActive = activePoint?.id === point.id;
                  return (
                    <g
                      key={point.id}
                      tabIndex={0}
                      role="button"
                      aria-label={`${point.weekLabel} ${isInd ? "Independent" : "AI-Assisted"}: ${point.title}, score ${point.score} out of 5 on ${point.dateLabel}`}
                      onMouseEnter={() => setActivePoint(point)}
                      onMouseLeave={() => setActivePoint(null)}
                      onFocus={() => setActivePoint(point)}
                      onBlur={() => setActivePoint(null)}
                      className="cursor-pointer focus:outline-none"
                    >
                      <circle cx={x} cy={y} r={12} fill="transparent" />
                      <circle
                        cx={x}
                        cy={y}
                        r={isActive ? 6 : 4.5}
                        fill={color}
                        stroke="var(--ai-bg)"
                        strokeWidth={2}
                      />
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Active Point Tooltip */}
            {activePoint && (
              <div
                role="status"
                className="ai-glass-panel rounded-[var(--ai-radius-row)] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Tag variant={activePoint.mode === "independent" ? "independent" : "ai_assisted"}>
                    {activePoint.mode === "independent" ? "Independent" : "AI-Assisted"}
                  </Tag>
                  <span className="font-bold text-[var(--ai-text)]">{activePoint.title}</span>
                </div>
                <span className="text-[var(--ai-muted)] tabular-nums">
                  {activePoint.weekLabel} • {activePoint.dateLabel} •{" "}
                  <strong className="text-[var(--ai-text)]">{activePoint.score} / 5</strong>
                </span>
              </div>
            )}

            {/* One-Sentence Data Summary */}
            <p className="text-xs font-medium text-[var(--ai-muted)]">{summaryText}</p>
          </div>
        )}
      </div>

      {/* Visually Hidden Data Table for Screen Readers */}
      <table className="sr-only">
        <caption>Capability timeline weekly evidence</caption>
        <thead>
          <tr>
            <th scope="col">Week</th>
            <th scope="col">Mode</th>
            <th scope="col">Activity</th>
            <th scope="col">Date</th>
            <th scope="col">Score</th>
          </tr>
        </thead>
        <tbody>
          {allPoints.map((pt) => (
            <tr key={pt.id}>
              <td>{pt.weekLabel}</td>
              <td>{pt.mode === "independent" ? "Independent" : "AI-Assisted"}</td>
              <td>{pt.title}</td>
              <td>{pt.dateLabel}</td>
              <td>{pt.score} / 5</td>
            </tr>
          ))}
        </tbody>
      </table>
    </GlassCard>
  );
}
