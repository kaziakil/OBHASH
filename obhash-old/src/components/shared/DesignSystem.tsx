import React from "react";

export function ProvenanceBadge({
  mode,
}: {
  mode: "independent" | "ai_assisted" | "simulated" | "live";
}) {
  const styles = {
    independent:
      "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-200 dark:border-emerald-900",
    ai_assisted:
      "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-900",
    simulated:
      "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-900",
    live:
      "bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/40 dark:text-teal-200 dark:border-teal-900",
  }[mode];

  const labels = {
    independent: "Independent",
    ai_assisted: "AI-Assisted",
    simulated: "Simulated Rubric",
    live: "Live AI",
  }[mode];

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${styles}`}
    >
      {labels}
    </span>
  );
}

export function SectionCard({
  children,
  className = "",
  interactive = false,
}: {
  children: React.ReactNode;
  className?: string;
  interactive?: boolean;
}) {
  return (
    <section
      className={`rounded-2xl border border-[#E6E2D8] dark:border-[#302F2A] bg-white dark:bg-[#1B1B18] p-6 ${
        interactive ? "motion-card-hover" : ""
      } ${className}`}
    >
      {children}
    </section>
  );
}
