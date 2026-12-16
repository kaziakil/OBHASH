"use client";

import Link from "next/link";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

const audiences = [
  { id: "learners", label: "For learners", head: "AI coaches you. Your score is earned without it.", body: "Upload your CV, pick a job, and see exactly what you are missing. Learn with free resources and a coach that makes you think. Then prove your progress on a test with AI switched off.", cta: "Check my readiness, free", href: "/sign-in" },
  { id: "institutions", label: "For institutions", head: "Show how much each cohort really improved.", body: "Run the same AI-free test before and after a term. Funders and students see skill-by-skill uplift, backed by integrity checks.", cta: "Start free to try the learner view", href: "/sign-in" },
  { id: "employers", label: "For employers", head: "Meet candidates whose skills were tested without AI help.", body: "Opted-in candidates share a verified score and work samples. Check any result with a public link.", cta: "Start free to try the learner view", href: "/sign-in" },
];

export function AudienceSwitcher() {
  const [id, setId] = useState("learners");
  const a = audiences.find((x) => x.id === id) ?? audiences[0];
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-primary">Job-readiness, proven</p>
      <h1 className="mt-3 font-heading text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">{a.head}</h1>
      <p className="mt-4 max-w-xl text-base text-muted-foreground sm:text-lg">{a.body}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href={a.href} className={cn(buttonVariants({ size: "lg" }), "h-11 px-5 text-base")}>{a.cta}</Link>
        <Link href="/verify/nadia-jda-1" className={cn(buttonVariants({ size: "lg", variant: "outline" }), "h-11 px-5 text-base")}>See a verified result</Link>
      </div>
      <div role="group" aria-label="Choose your audience" className="mt-6 flex flex-wrap gap-2">
        {audiences.map((x) => (
          <button key={x.id} type="button" aria-pressed={x.id === id} onClick={() => setId(x.id)}
            className={cn("border px-3 py-1.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50", x.id === id ? "border-primary bg-primary/10 font-medium text-primary" : "hover:bg-muted")}>
            {x.label}
          </button>
        ))}
      </div>
    </div>
  );
}
