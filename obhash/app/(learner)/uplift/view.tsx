"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { DemoBadge, PageHeader, Stat } from "@/components/app/ui-bits";
import { AiFreeBadge, fmtDate, SkillTable } from "@/components/uplift/bits";
import { Button, buttonVariants } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cvMatch, readiness } from "@/lib/scoring";
import { useLearnerStore } from "@/store/client/learner-store";
import { useDemoUplift, useRole, useRoleSkills, useSkills } from "@/store/queries";

const VERIFY_PATH = "/verify/nadia-jda-1";

export default function UpliftPage() {
  const { baseline, reassessment, targetRoleId, confirmedSkills, minutesSpent, settings, setSettings } = useLearnerStore();
  const demo = useDemoUplift();
  const skills = useSkills();
  const own = Boolean(baseline && reassessment && targetRoleId);
  const roleId = own ? targetRoleId! : demo.data?.roleId ?? "";
  const role = useRole(roleId);
  const roleSkills = useRoleSkills(own ? roleId : "");
  const [copied, setCopied] = useState(false);

  const skillName = useMemo(() => {
    const m = new Map((skills.data ?? []).map((s) => [s.id, s.name]));
    return (id: string) => m.get(id) ?? id;
  }, [skills.data]);

  const view = useMemo(() => {
    if (own && baseline && reassessment && roleSkills.data) {
      const cv = cvMatch(roleSkills.data, confirmedSkills);
      const days = (new Date(reassessment.takenAt).getTime() - new Date(baseline.takenAt).getTime()) / 86400000;
      return {
        before: { date: baseline.takenAt, score: readiness(cv, baseline.scorePct), skills: baseline.bySkill },
        after: { date: reassessment.takenAt, score: readiness(cv, reassessment.scorePct), skills: reassessment.bySkill },
        weeks: Math.max(1, Math.ceil(days / 7)),
        integrity: {
          tabSwitches: baseline.integrity.tabSwitches + reassessment.integrity.tabSwitches,
          pastes: baseline.integrity.pastes + reassessment.integrity.pastes,
          webcam: reassessment.integrity.webcam,
        },
      };
    }
    if (!own && demo.data) {
      const d = demo.data;
      return { before: d.before, after: d.after, weeks: d.weeksToReady, integrity: d.integrity };
    }
    return null;
  }, [own, baseline, reassessment, roleSkills.data, confirmedSkills, demo.data]);

  if (!view) return <p className="text-sm text-muted-foreground">Loading your report…</p>;

  const ids = Object.keys(view.before.skills);
  const gapIds = ids.filter((id) => view.before.skills[id] < 70);
  const closed = gapIds.filter((id) => (view.after.skills[id] ?? 0) >= 70).length;
  const delta = view.after.score - view.before.score;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${VERIFY_PATH}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`${role.data?.title ?? "Role"} · ${fmtDate(view.before.date)} to ${fmtDate(view.after.date)}`}
        title="Your uplift report"
        actions={<Button variant="outline" onClick={() => window.print()} className="print:hidden">Print or save as PDF</Button>}
      />

      {!own && (
        <div className="flex flex-wrap items-center justify-between gap-3 border border-dashed p-3 text-sm">
          <p><DemoBadge>Sample report</DemoBadge> <span className="ml-2">This is a sample. Finish the path and the re-assessment to get your own.</span></p>
          <Link href={baseline ? "/reassess" : "/assessment/check"} className={buttonVariants({ size: "sm" })}>
            {baseline ? "Take the re-assessment" : "Take the baseline assessment"}
          </Link>
        </div>
      )}

      <section aria-label="Score change" className="border bg-card p-5">
        <div className="mb-3 flex flex-wrap gap-2">
          <AiFreeBadge>Baseline: AI-free</AiFreeBadge>
          <AiFreeBadge>Re-assessment: AI-free</AiFreeBadge>
        </div>
        <div className="flex flex-wrap items-end gap-4 sm:gap-8">
          <div><div className="text-xs uppercase tracking-wide text-muted-foreground">Before</div><div className="font-heading text-5xl font-semibold sm:text-6xl">{view.before.score}</div></div>
          <span aria-hidden className="pb-2 text-3xl text-muted-foreground">&rarr;</span>
          <div><div className="text-xs uppercase tracking-wide text-primary">After</div><div className="font-heading text-5xl font-semibold text-primary sm:text-6xl">{view.after.score}</div></div>
          <div className="pb-2 font-heading text-xl font-semibold">{delta >= 0 ? "+" : ""}{delta} points</div>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">Readiness = 0.4 x CV match + 0.6 x AI-free assessment. Computed only from AI-free assessments.</p>
      </section>

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Gaps closed" value={`${closed} of ${gapIds.length}`} note="skills moved from under 70 to 70 or more" />
        <Stat label="Time to ready" value={`${view.weeks} ${view.weeks === 1 ? "week" : "weeks"}`} note="between the two assessments" />
        <Stat label="Learning time" value={own ? `${Math.round(minutesSpent / 60)} h` : "24 h"} note={own ? "logged on your path" : "sample figure"} />
      </div>

      <section>
        <h2 className="mb-2 font-heading text-lg font-semibold">By skill</h2>
        <SkillTable before={view.before.skills} after={view.after.skills} skillName={skillName} />
        <p className="mt-2 text-xs text-muted-foreground">Baseline used form A, re-assessment used form B: different questions of the same difficulty, scored with the same rubric.</p>
      </section>

      <section className="border bg-card p-5">
        <h2 className="font-heading text-lg font-semibold">Integrity summary</h2>
        <dl className="mt-2 grid gap-2 text-sm sm:grid-cols-3">
          <div><dt className="text-muted-foreground">Tab switches</dt><dd className="font-medium">{view.integrity.tabSwitches}</dd></div>
          <div><dt className="text-muted-foreground">Pastes</dt><dd className="font-medium">{view.integrity.pastes}</dd></div>
          <div><dt className="text-muted-foreground">Webcam</dt><dd className="font-medium capitalize">{view.integrity.webcam}</dd></div>
        </dl>
      </section>

      <section className="border bg-card p-5 print:hidden" aria-labelledby="share-h">
        <h2 id="share-h" className="font-heading text-lg font-semibold">Share</h2>
        <div className="mt-2 flex items-start justify-between gap-4">
          <div>
            <label htmlFor="share-toggle" className="text-sm font-medium">Make my verification page public</label>
            <p className="text-xs text-muted-foreground">Anyone with the link can see scores, dates and that both tests were AI-free. You can turn this off at any time.</p>
          </div>
          <Switch id="share-toggle" checked={settings.publicVerification} onCheckedChange={(v) => setSettings({ publicVerification: v })} />
        </div>
        {settings.publicVerification && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <code className="min-w-0 flex-1 break-all border bg-muted px-2 py-1.5 text-xs">{VERIFY_PATH}</code>
            <Button variant="outline" size="sm" onClick={copy}>{copied ? "Copied" : "Copy link"}</Button>
            <Link href={VERIFY_PATH} className={buttonVariants({ variant: "outline", size: "sm" })}>Open</Link>
          </div>
        )}
      </section>

      <div className="grid gap-3 sm:grid-cols-2 print:hidden">
        <div className="border bg-card p-4"><h2 className="font-medium">Practice for interviews</h2><p className="mt-1 text-sm text-muted-foreground">Rehearse five role questions with feedback.</p><Link href="/interview" className={buttonVariants({ variant: "outline", size: "sm", className: "mt-3" })}>Start a mock interview</Link></div>
        <div className="border bg-card p-4"><h2 className="font-medium">Keep closing gaps</h2><p className="mt-1 text-sm text-muted-foreground">Extend your path with the skills still under 70.</p><Link href="/path" className={buttonVariants({ variant: "outline", size: "sm", className: "mt-3" })}>Open your path</Link></div>
      </div>
    </div>
  );
}
