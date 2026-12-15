import React from "react";
import Link from "next/link";
import type { AppSlug } from "@/core/types";

export type LearnerWorkflowState =
  | "not_started"
  | "in_progress"
  | "completed"
  | "needs_improvement"
  | "awaiting_feedback"
  | "evidence_demonstrated";

export function WorkflowStatePill({
  state,
  labelOverride,
}: {
  state: LearnerWorkflowState;
  labelOverride?: string;
}) {
  const config: Record<
    LearnerWorkflowState,
    { label: string; classes: string; dot: string }
  > = {
    not_started: {
      label: "Not Started",
      classes:
        "bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800/80 dark:text-zinc-300 dark:border-zinc-700",
      dot: "bg-zinc-400",
    },
    in_progress: {
      label: "In Progress",
      classes:
        "bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/50 dark:text-sky-200 dark:border-sky-800",
      dot: "bg-sky-600",
    },
    completed: {
      label: "Completed",
      classes:
        "bg-teal-50 text-teal-900 border-teal-200 dark:bg-teal-950/50 dark:text-teal-200 dark:border-teal-800",
      dot: "bg-teal-600",
    },
    needs_improvement: {
      label: "Needs Improvement",
      classes:
        "bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-800",
      dot: "bg-amber-600",
    },
    awaiting_feedback: {
      label: "Awaiting Feedback",
      classes:
        "bg-orange-50 text-orange-900 border-orange-200 dark:bg-orange-950/50 dark:text-orange-200 dark:border-orange-800",
      dot: "bg-orange-500",
    },
    evidence_demonstrated: {
      label: "Evidence Demonstrated",
      classes:
        "bg-emerald-50 text-emerald-900 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-800",
      dot: "bg-emerald-600",
    },
  };

  const c = config[state];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[13px] font-semibold ${c.classes}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${c.dot}`} aria-hidden="true" />
      <span>{labelOverride || c.label}</span>
    </span>
  );
}

export function AppEmblem({
  slug,
  className = "w-9 h-9",
}: {
  slug: AppSlug;
  className?: string;
}) {
  const palette: Record<AppSlug, string> = {
    "career-readiness":
      "bg-[#1B3B6F] text-white dark:bg-[#1E3A5F] dark:text-sky-100 border-[#1B3B6F]/20",
    "personal-development":
      "bg-[#9A3412] text-white dark:bg-[#7C2D12] dark:text-orange-100 border-[#9A3412]/20",
    "critical-thinking":
      "bg-[#27272A] text-white dark:bg-[#27272A] dark:text-zinc-100 border-zinc-700/20",
    "lifelong-learning":
      "bg-[#1B5E3A] text-white dark:bg-[#14532D] dark:text-emerald-100 border-[#1B5E3A]/20",
    "creative-development":
      "bg-[#B8532A] text-white dark:bg-[#9A3412] dark:text-amber-100 border-[#B8532A]/20",
  };

  return (
    <div
      className={`${className} rounded-xl border flex items-center justify-center shrink-0 shadow-xs ${palette[slug]}`}
      aria-hidden="true"
    >
      {slug === "career-readiness" && (
        <svg className="w-4.5 h-4.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 20h16M7 16v-4m5 4V8m5 8V4" />
        </svg>
      )}
      {slug === "personal-development" && (
        <svg className="w-4.5 h-4.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
          <circle cx="12" cy="12" r="8" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      )}
      {slug === "critical-thinking" && (
        <svg className="w-4.5 h-4.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v18M4 9l8-6 8 6M6 19h12" />
        </svg>
      )}
      {slug === "lifelong-learning" && (
        <svg className="w-4.5 h-4.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.5a5.5 5.5 0 1 1-4.8 8.2M12 6.5V3m0 3.5 3 2" />
        </svg>
      )}
      {slug === "creative-development" && (
        <svg className="w-4.5 h-4.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
          <rect x="4" y="4" width="7" height="7" rx="1.5" />
          <circle cx="16.5" cy="16.5" r="3.5" />
          <path strokeLinecap="round" d="M11 7.5h4.5A2.5 2.5 0 0 1 18 10v3" />
        </svg>
      )}
    </div>
  );
}

export function EmptyStatePanel({
  title,
  description,
  ctaLabel,
  ctaHref,
}: {
  title: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-[#D6D1C4] dark:border-[#3A3832] bg-[#FAF8F3] dark:bg-[#171714] p-10 text-center space-y-3">
      <div className="w-10 h-10 rounded-xl bg-[#E8F3F3] dark:bg-[#132A2B] text-[#0F5257] dark:text-teal-300 mx-auto flex items-center justify-center">
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14m-7-7h14" />
        </svg>
      </div>
      <h3 className="text-sm font-bold text-zinc-900 dark:text-white">{title}</h3>
      <p className="text-xs text-zinc-600 dark:text-zinc-400 max-w-md mx-auto leading-relaxed">
        {description}
      </p>
      <div className="pt-1">
        <Link
          href={ctaHref}
          className="inline-flex items-center px-4 py-2 rounded-xl bg-[#0F5257] hover:bg-[#0B3E42] dark:bg-teal-500 dark:text-zinc-950 text-white text-xs font-bold transition-colors"
        >
          {ctaLabel}
        </Link>
      </div>
    </div>
  );
}
