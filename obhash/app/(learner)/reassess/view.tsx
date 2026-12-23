"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { PageHeader, Stat } from "@/components/app/ui-bits";
import { EXTEND_MINUTES } from "@/lib/assessment/plan";
import { MissingContent } from "@/components/app/test-being-prepared";
import { ReassessTest, SignInToTest } from "@/components/reassess/reassess-test";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useHydrated, useLearnerStore } from "@/store/client/learner-store";
import { useAssessment, usePathProgress, useRole, useSkills, useTestSession } from "@/store/queries";

export default function ReassessPage() {
  const router = useRouter();
  const hydrated = useHydrated();
  const { targetRoleId, baseline, setBaseline, setReassessment, signedIn } = useLearnerStore();
  const role = useRole(targetRoleId ?? "");
  const { path, loading: pathLoading, done, left } = usePathProgress(targetRoleId ?? "");
  const assessment = useAssessment(targetRoleId ?? "", "B");
  const skills = useSkills();
  const [started, setStarted] = useState(false);
  const test = useTestSession({
    roleId: targetRoleId, form: "B", enabled: started && signedIn,
    onResult: (result) => { setReassessment(result); router.push("/uplift"); },
  });

  const skillName = useMemo(() => {
    const m = new Map((skills.data ?? []).map((s) => [s.id, s.name]));
    return (id: string) => m.get(id) ?? id;
  }, [skills.data]);

  if (!hydrated) return null;
  if (!signedIn || test.blocked?.status === 401) return <SignInToTest eyebrow="Re-assessment" />;
  // The server only starts form B once a baseline is saved for this role (403 otherwise).
  const notYet = assessment.isError ? assessment.error.message : test.blocked?.status === 403 ? test.blocked.message : null;
  if (baseline && targetRoleId && notYet) {
    return (
      <div>
        <PageHeader eyebrow="Re-assessment" title="The re-assessment isn't available yet" intro={notYet} />
        {path && !path.hasBaseline
          ? <button type="button" className={buttonVariants()} onClick={() => { setBaseline(null); router.push("/assessment/check"); }}>Take the baseline again</button>
          : <Link href="/path" className={buttonVariants()}>Go to your learning path</Link>}
      </div>
    );
  }
  if (targetRoleId && baseline && ((!assessment.isLoading && !assessment.data) || test.blocked?.status === 404)) return <MissingContent roleId={targetRoleId} loading={false} what="the test" />;
  if (!baseline || !targetRoleId) {
    return (
      <div>
        <PageHeader eyebrow="Re-assessment" title="Take the baseline first" intro="The re-assessment compares your result with your baseline, so you need a baseline score before you start." />
        <Link href="/assessment/check" className={buttonVariants()}>Go to the baseline assessment</Link>
      </div>
    );
  }
  if (!assessment.data) {
    return <p className="text-sm text-muted-foreground">Loading the test…</p>;
  }

  // Form B is written after form A. It is almost always done long before a learner gets here, but never start a test with nothing written.
  if (!started && assessment.data.status === "generating" && assessment.data.written.B === 0) {
    return (
      <div role="status">
        <PageHeader eyebrow={`${role.data?.title ?? "Role"} · parallel form B`} title="Your re-assessment is being written" intro={`${assessment.data.written.B} of ${assessment.data.expected.B} questions are ready. This page updates by itself.`} />
      </div>
    );
  }

  if (started) {
    return (
      <div>
        <PageHeader eyebrow={`${role.data?.title ?? "Role"} · parallel form B`} title="Re-assessment" />
        {test.blocked && <p role="alert" className="mb-3 border border-destructive p-3 text-sm text-destructive">{test.blocked.message}</p>}
        {test.phase === "starting" || !test.session
          ? <p className="text-sm text-muted-foreground">Loading the test…</p>
          : <ReassessTest test={test} skillName={skillName} />}
      </div>
    );
  }

  // The server checks this too when the test starts.
  if (path && !path.unlocked) {
    return (
      <div>
        <PageHeader eyebrow="Re-assessment" title="The re-assessment isn't open yet" intro={
          !path.hasBaseline ? "Your baseline result is not saved to your account, so there is nothing to compare with. Take the baseline again."
            : left > 0 ? `Finish ${left} more ${left === 1 ? "lesson" : "lessons"} on your learning path to open it. You have done ${done.length} of ${path.needed}.`
              : "Some of your lessons are still being written. The re-assessment opens after that."
        } />
        {path.hasBaseline
          ? <Link href="/path" className={buttonVariants()}>Go to your learning path</Link>
          : <button type="button" className={buttonVariants()} onClick={() => { setBaseline(null); router.push("/assessment/check"); }}>Take the baseline again</button>}
      </div>
    );
  }
  if (pathLoading) return <p role="status" className="text-sm text-muted-foreground">Loading the test…</p>;

  const rows = Object.entries(baseline.bySkill);
  return (
    <div>
      <PageHeader
        eyebrow={`${role.data?.title ?? "Role"} · parallel form B`}
        title="Re-assessment"
        intro="Parallel form: different items, same skills and difficulty. The coach is locked while you take it."
      />
      <div role="status" className="mb-4 border border-primary/40 bg-primary/5 p-3 text-sm">
        <strong>AI off.</strong> The coach and all AI help are locked until you submit. Your uplift is computed only from AI-free work.
      </div>
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Stat label="Baseline score" value={`${baseline.scorePct}%`} note="Form A, AI-free" />
        <Stat label="Path progress" value={path?.modules.length ? `${done.length} of ${path.modules.length}` : "–"} note={path?.modules.length ? "lessons done" : "no lessons for this role"} />
        <Stat label="This test" value={`${assessment.data.durationMinutes} min`} note={`${assessment.data.expected.B} items, same skills, new questions`} />
      </div>
      <h2 className="mb-2 font-heading text-lg font-semibold">What this test covers</h2>
      <div className="mb-6 border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Skill</TableHead>
              <TableHead>Baseline</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map(([id, pct]) => (
              <TableRow key={id}>
                <TableCell>{skillName(id)}</TableCell>
                <TableCell>{pct}%</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <button type="button" onClick={() => setStarted(true)} className={buttonVariants({ size: "lg" })}>
        Start re-assessment
      </button>
      <p className="mt-2 text-xs text-muted-foreground">Timer starts when you click. When {EXTEND_MINUTES} minutes are left you can add {EXTEND_MINUTES} more, as often as you need. Tab switches and pastes are counted and shown on your report.</p>
    </div>
  );
}
