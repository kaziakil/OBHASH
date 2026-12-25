"use client";

import Link from "next/link";
import { useMemo } from "react";
import { focusMain } from "@/components/app/compose";
import { PageHeader, Stat } from "@/components/app/ui-bits";
import { ShareResult } from "@/components/uplift/share-result";
import { BeingMarked } from "@/components/app/being-marked";
import { AiFreeBadge, fmtDate, SkillTable } from "@/components/uplift/bits";
import { Button, buttonVariants } from "@/components/ui/button";
import { readiness } from "@/lib/scoring";
import { bothTestsDone, SHARING_OPEN } from "@/lib/uplift/shared";
import { useNextStep } from "@/lib/use-readiness";
import { cn } from "@/lib/utils";
import { useHydrated, useLearnerStore } from "@/store/client/learner-store";
import { useLeftOut, useRole, useSkills, useUplift, useWaitingTests } from "@/store/queries";
import type { UpliftReport } from "@/store/types";

const DAY_MS = 86_400_000;
const startOfDay = (iso: string) => new Date(iso).setHours(0, 0, 0, 0);

export default function UpliftPage() {
  const hydrated = useHydrated();
  const targetRoleId = useLearnerStore((s) => s.targetRoleId);
  const report = useUplift(targetRoleId ?? "");

  if (!hydrated) return null;
  if (!targetRoleId || report.data === null) return <NoReport />;
  if (report.data) return <Report report={report.data} />;
  if (report.isError) {
    return (
      <div>
        <PageHeader title="Your uplift report" />
        <div role="alert" className="border border-destructive p-4 text-sm">
          <p>We couldn&apos;t load your report. Check your connection and try again.</p>
          <Button className="mt-3" onClick={() => { void report.refetch(); focusMain(); }} disabled={report.isFetching}>{report.isFetching ? "Trying…" : "Try again"}</Button>
        </div>
      </div>
    );
  }
  return <p role="status" className="text-sm text-muted-foreground">Loading your report…</p>;
}

/** What is still missing, with one button to the next step. Never shows sample numbers. */
function NoReport() {
  const { baseline, reassessment, targetRoleId } = useLearnerStore();
  const next = useNextStep();
  const waiting = useWaitingTests(targetRoleId);
  if (waiting.B || (waiting.A && reassessment)) return <BeingMarked eyebrow="Uplift report" again={!waiting.B} />;

  if (bothTestsDone(baseline, reassessment) && (baseline?.scoringVersion ?? 1) !== (reassessment?.scoringVersion ?? 1)) {
    return (
      <div>
        <PageHeader title="Your two tests can't be compared" intro="We changed how written answers are scored between your two tests, and we could not score your first test again. A before and after from two ways of scoring would not be fair, so we don't make one." />
        <Link href="/assessment/check" className={buttonVariants()}>See both scores</Link>
      </div>
    );
  }

  if (bothTestsDone(baseline, reassessment)) {
    return (
      <div>
        <PageHeader title="Your report isn't ready" intro="You took both tests, but there is no report on your account yet. This can happen with older tests." />
        <Link href="/contact" className={buttonVariants()}>Ask us about it</Link>
      </div>
    );
  }
  const step = next.href === "/uplift" ? { href: "/reassess", label: "Take the re-assessment" } : next;
  const tests = [
    { name: "Baseline test", done: !!baseline, note: "Shows where you start" },
    { name: "Re-assessment", done: false, note: "Same skills, new questions, after you learn" },
  ];
  return (
    <div>
      <PageHeader title="Your uplift report" intro="This page shows how your test score changed. You get it after you take two AI-free tests for your role." />
      <ol className="mb-4 max-w-xl divide-y border bg-card">
        {tests.map((t) => (
          <li key={t.name} className="flex items-center justify-between gap-3 p-4">
            <div><p className="font-medium">{t.name}</p><p className="text-sm text-muted-foreground">{t.note}</p></div>
            <span className={t.done ? "text-sm font-medium text-primary" : "text-sm text-muted-foreground"}>{t.done ? "Done" : "Not done"}</span>
          </li>
        ))}
      </ol>
      <Link href={step.href} className={buttonVariants()}>{step.label}</Link>
    </div>
  );
}

function Report({ report }: { report: UpliftReport }) {
  const { roleId, before, after, cvMatchPct } = report;
  const role = useRole(roleId);
  const leftOut = useLeftOut(roleId);
  const skills = useSkills();
  const skillName = useMemo(() => {
    const m = new Map((skills.data ?? []).map((s) => [s.id, s.name]));
    return (id: string) => m.get(id) ?? id;
  }, [skills.data]);

  const gaps = Object.keys(before.bySkill).filter((id) => before.bySkill[id] < 70 && after.bySkill[id] !== undefined);
  const closed = gaps.filter((id) => after.bySkill[id] >= 70).length;
  // Counted by calendar day, so it agrees with the two dates in the header.
  const days = Math.round((startOfDay(after.takenAt) - startOfDay(before.takenAt)) / DAY_MS);
  const change = after.scorePct - before.scorePct;
  const ready = { before: readiness(cvMatchPct, before.scorePct), after: readiness(cvMatchPct, after.scorePct) };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`${role.data?.title ?? "Your role"} · ${fmtDate(before.takenAt, true)} to ${fmtDate(after.takenAt, true)}`}
        title="Your uplift report"
        actions={<Button variant="outline" onClick={() => window.print()} className="print:hidden">Print or save as PDF</Button>}
      />

      <section aria-labelledby="score-h" className="border bg-card p-5">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <h2 id="score-h" className="font-heading text-lg font-semibold">Test score</h2>
          <AiFreeBadge>OBHASH AI was off in both tests</AiFreeBadge>
        </div>
        <div className="flex flex-wrap items-end gap-4 sm:gap-8">
          <div><div className="text-xs uppercase tracking-wide text-muted-foreground">Before</div><div className="font-heading text-5xl font-semibold sm:text-6xl">{before.scorePct}%</div></div>
          <span aria-hidden className="pb-2 text-3xl text-muted-foreground">&rarr;</span>
          <div><div className={cn("text-xs uppercase tracking-wide", change > 0 ? "text-primary" : "text-muted-foreground")}>After</div><div className={cn("font-heading text-5xl font-semibold sm:text-6xl", change > 0 && "text-primary")}>{after.scorePct}%</div></div>
          <div className="pb-2 font-heading text-xl font-semibold">{change === 0 ? "No change" : `${change > 0 ? "+" : ""}${change} ${Math.abs(change) === 1 ? "point" : "points"}`}</div>
        </div>
        {change < 0 && <p className="mt-3 text-sm">Your score was lower this time. The table below shows which skills went down, so you know what to practise again.</p>}
        <p className="mt-3 text-xs text-muted-foreground">{report.scoringVersion > 1
            ? "For written answers, AI finds which points of a fixed list you covered, and our code works out the score. Both tests were scored in this same way. If your first test is older, we scored it again, so its score can differ from the one you saw then."
            : "In these older tests, written answers were scored by length, not by quality."}</p>
      </section>

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Readiness" value={<>{ready.before} <span aria-hidden>&rarr;</span><span className="sr-only">to</span> {ready.after}</>} note={`60% test score, 40% skill match (${cvMatchPct}%). The match counts skills you confirmed yourself.`} />
        <Stat label="Gaps closed" value={`${closed} of ${gaps.length}`} note="skills that went from under 70 to 70 or more" />
        <Stat label="Days between tests" value={days} />
      </div>

      <section>
        <h2 className="mb-2 font-heading text-lg font-semibold">By skill</h2>
        <SkillTable before={before.bySkill} after={after.bySkill} skillName={skillName} />
        <p className="mt-2 text-xs text-muted-foreground">The two tests ask different questions about the same role and use the same scoring rules.</p>
      </section>

      <section className="border bg-card p-5" aria-labelledby="integrity-h">
        <h2 id="integrity-h" className="font-heading text-lg font-semibold">During the tests</h2>
        <dl className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
          <div><dt className="text-muted-foreground">Times you left the test window</dt><dd className="font-medium">Before: {before.integrity.tabSwitches}. After: {after.integrity.tabSwitches}.</dd></div>
          <div><dt className="text-muted-foreground">Pastes</dt><dd className="font-medium">Before: {before.integrity.pastes}. After: {after.integrity.pastes}.</dd></div>
        </dl>
        <p className="mt-2 text-xs text-muted-foreground">These counts do not change your score.</p>
        {leftOut.A + leftOut.B > 0 && (
          <p className="mt-3 text-sm">
            Some written answers were not scored. Before: {leftOut.A}. After: {leftOut.B}. They count neither for you nor against you.
          </p>
        )}
      </section>

      {/* A result that is already shared can always be stopped. */}
      {(SHARING_OPEN || report.sharing.publicId) && role.data && skills.data && <ShareResult report={report} roleTitle={role.data.title} skills={skills.data} />}

      <p className="text-sm text-muted-foreground">This report is saved to your account and does not change when you edit your CV or skills.</p>

      <div className="grid gap-3 sm:grid-cols-2 print:hidden">
        <div className="border bg-card p-4"><h2 className="font-medium">Practice for interviews</h2><p className="mt-1 text-sm text-muted-foreground">Rehearse interview questions for your role.</p><Link href="/interview" className={buttonVariants({ variant: "outline", size: "sm", className: "mt-3" })}>Start a mock interview</Link></div>
        <div className="border bg-card p-4"><h2 className="font-medium">Keep closing gaps</h2><p className="mt-1 text-sm text-muted-foreground">Your path has lessons for the gaps you still have.</p><Link href="/path" className={buttonVariants({ variant: "outline", size: "sm", className: "mt-3" })}>Open your path</Link></div>
      </div>
    </div>
  );
}
