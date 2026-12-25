"use client";

import Link from "next/link";
import { Check, Lock } from "lucide-react";
import { motion, MotionConfig } from "motion/react";
import { cn } from "@/lib/utils";
import type { PathModule } from "@/store/types";

type State = "done" | "now" | "later";

export interface RoadmapProps {
  modules: PathModule[];
  skillNames: Record<string, string>;
  hasBaseline: boolean;
  /** The re-assessment is open */
  unlocked: boolean;
  hasReassessment: boolean;
  /** The learner has confirmed at least one skill (CV step done) */
  hasCv: boolean;
}

const box: Record<State, string> = {
  done: "border-primary bg-primary text-primary-foreground",
  now: "border-primary bg-[color-mix(in_oklab,var(--primary)_10%,var(--card))] text-foreground ring-2 ring-primary/30",
  later: "border-dashed bg-card text-muted-foreground",
};

function Node({ state, href, open, children, className }: { state: State; href: string; /** Can be started already, so it never shows a lock */ open?: boolean; children: React.ReactNode; className?: string }) {
  return (
    <Link href={href} className={cn("flex items-center gap-2 border px-3 py-2 text-sm font-medium transition-colors hover:border-primary", box[state], className)}>
      {state === "done" ? <Check className="size-4 shrink-0" aria-hidden /> : state === "later" && !open ? <Lock className="size-3.5 shrink-0 opacity-60" aria-hidden /> : <span className={cn("size-2 shrink-0", state === "later" ? "border border-muted-foreground" : "bg-primary")} aria-hidden />}
      <span className="min-w-0">{children}</span>
      <span className="sr-only">{state === "done" ? "Done" : state === "now" ? "In progress" : "Not started"}</span>
    </Link>
  );
}

function Milestone({ state, href, label, sub }: { state: State; href: string; label: string; sub: string }) {
  return (
    <div className="relative z-10 flex justify-center">
      <Node state={state} href={href} className="w-full max-w-72 justify-center text-center">
        <span className="block">{label}</span>
        <span className={cn("block text-xs font-normal", state === "done" ? "text-primary-foreground/90" : "text-muted-foreground")}>{sub}</span>
      </Node>
    </div>
  );
}

function Reveal({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.div className={className} initial={{ y: 24 }} whileInView={{ y: 0 }} viewport={{ once: true, margin: "0px 0px -10% 0px" }} transition={{ duration: 0.45, ease: "easeOut" }}>
      {children}
    </motion.div>
  );
}

export function Roadmap({ modules, skillNames, hasBaseline, unlocked, hasReassessment, hasCv }: RoadmapProps) {
  // Group modules by the gap skill they close, in path order
  const groups: { skillId: string; items: PathModule[] }[] = [];
  for (const m of modules) {
    const g = groups.find((x) => x.skillId === m.gapSkillId);
    if (g) g.items.push(m);
    else groups.push({ skillId: m.gapSkillId, items: [m] });
  }
  const groupState = (items: PathModule[]): State => {
    const n = items.filter((m) => !!m.doneAt).length;
    return n === items.length ? "done" : n > 0 || hasBaseline ? "now" : "later";
  };
  // The first unfinished group is "now", later ones stay locked
  const firstOpen = groups.findIndex((g) => groupState(g.items) !== "done");

  return (
    <div className="relative" role="group" aria-label="Your roadmap">
      <div className="absolute inset-y-0 left-4 w-px bg-border 2xl:left-1/2" aria-hidden />
      <MotionConfig reducedMotion="user"><div className="space-y-8">
        <Reveal><Milestone state={hasCv ? "done" : "now"} href="/cv" label="Start: your CV and target role" sub={hasCv ? "Skills confirmed" : "Add your CV to begin"} /></Reveal>
        <Reveal><Milestone state={hasBaseline ? "done" : hasCv ? "now" : "later"} href="/assessment/check" label="Baseline test" sub="AI-free, before you learn" /></Reveal>

        {groups.map((g, i) => {
          const st: State = groupState(g.items) === "done" ? "done" : !hasBaseline || i > firstOpen ? "later" : "now";
          const left = i % 2 === 0;
          return (
            <Reveal key={g.skillId} className="relative grid grid-cols-[2rem_1fr] gap-x-3 2xl:grid-cols-[1fr_12rem_1fr] 2xl:gap-x-6">
              {/* First in the code too, so Tab reaches the skill before its lessons. */}
              <div className="relative z-10 col-start-2 2xl:row-start-1">
                <Node state={st} href="/path" open={hasBaseline} className="justify-center">
                  {skillNames[g.skillId] ?? g.skillId}
                </Node>
              </div>
              <div className={cn("col-start-2 space-y-2", left ? "2xl:col-start-1 2xl:row-start-1 2xl:text-right" : "2xl:col-start-3 2xl:row-start-1")}>
                {g.items.map((m) => {
                  const ms: State = !!m.doneAt ? "done" : st === "later" ? "later" : "now";
                  return (
                    <Link key={m.id} href="/path" className={cn("block border px-3 py-1.5 text-xs transition-colors hover:border-primary", ms === "done" ? "border-primary/50 bg-[color-mix(in_oklab,var(--primary)_10%,var(--card))] text-foreground" : ms === "now" ? "bg-card" : "border-dashed bg-card text-muted-foreground")}>
                      {ms === "done" && <Check className="mr-1 inline size-3 text-primary" aria-hidden />}
                      {m.title}
                      {/* Grey on the green tint is below 4.5:1, so finished modules use a darker tone. */}
                      <span className={cn("ml-1", ms === "done" ? "text-foreground/80" : "text-muted-foreground")}>· {m.minutes} min</span>
                      {ms === "done" && <span className="sr-only">, done</span>}
                    </Link>
                  );
                })}
              </div>
            </Reveal>
          );
        })}

        <Reveal><Milestone state={hasReassessment ? "done" : unlocked && hasBaseline ? "now" : "later"} href="/reassess" label="Re-assessment" sub="Same skills, new questions, no AI" /></Reveal>
        <Reveal><Milestone state={hasReassessment ? "done" : "later"} href="/uplift" label="Uplift report" sub="Your test scores, before and after" /></Reveal>
      </div></MotionConfig>
    </div>
  );
}
