"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { PAGE_TITLE_ID, PageHeader, Stat } from "@/components/app/ui-bits";
import { EXTEND_MINUTES, NO_BASELINE, OLD_BASELINE } from "@/lib/assessment/plan";
import { AiTestNote } from "@/components/app/ai-test-note";
import { BeingMarked, TestSafeReply } from "@/components/app/being-marked";
import { WebcamOptIn } from "@/components/app/webcam-check";
import { MissingContent } from "@/components/app/test-being-prepared";
import { ReassessTest, SignInToTest } from "@/components/reassess/reassess-test";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { focusSoon } from "@/lib/focus-soon";
import { bothTestsDone } from "@/lib/uplift/shared";
import { useHydrated, useLearnerStore } from "@/store/client/learner-store";
import { useAssessment, useNoteWaiting, useOpenTest, usePathProgress, useRole, useSkills, useTestSession, useWaitingTests } from "@/store/queries";
import { queryKeys } from "@/store/queries/keys";

/** The page is kept in the background after leaving it. A test that is over, or was refused, must not still be on it when the learner comes back. */
export default function ReassessPage() {
  // Counts up only for the visit that asks, so one visit never starts over twice.
  const [visit, startOver] = useReducer((n: number, from: number) => (n === from ? n + 1 : n), 0);
  return <Reassess key={visit} visit={visit} startOver={startOver} />;
}

function Reassess({ visit, startOver }: { visit: number; startOver: (visit: number) => void }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const client = useQueryClient();
  const { targetRoleId, baseline, setBaseline, reassessment, setReassessment, signedIn } = useLearnerStore();
  const role = useRole(targetRoleId ?? "");
  const { path, loading: pathLoading, done, left, writing } = usePathProgress(targetRoleId ?? "");
  const assessment = useAssessment(targetRoleId ?? "", "B");
  const skills = useSkills();
  const openTest = useOpenTest();
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const over = useRef(false);
  const [safeReply, setSafeReply] = useState("");
  const waitingTest = useWaitingTests(targetRoleId);
  const noteWaiting = useNoteWaiting();
  const test = useTestSession({
    roleId: targetRoleId, form: "B", enabled: started && signedIn,
    onResult: ({ reply, ...result }) => {
      setFinished(true);
      over.current = true;
      if (result.waiting) noteWaiting(targetRoleId!, "B"); else if (result.saved) setReassessment(result);
      void client.invalidateQueries({ queryKey: queryKeys.uplift(targetRoleId ?? "") });
      if (reply) setSafeReply(reply); else router.push("/uplift");
    },
  });

  const refused = !!test.blocked;
  useEffect(() => { if (refused) over.current = true; }, [refused]);
  useEffect(() => () => { if (over.current) startOver(visit); }, [startOver, visit]);

  const skillName = useMemo(() => {
    const m = new Map((skills.data ?? []).map((s) => [s.id, s.name]));
    return (id: string) => m.get(id) ?? id;
  }, [skills.data]);

  if (!hydrated) return null;
  if (!signedIn || test.blocked?.status === 401) return <SignInToTest eyebrow="Re-assessment" />;
  if (safeReply) return <TestSafeReply text={safeReply} onContinue={() => router.push("/uplift")} />;
  if (waitingTest.B && !finished) return <BeingMarked eyebrow="Re-assessment" />;
  if (waitingTest.A && (!baseline || waitingTest.retake)) return <BeingMarked eyebrow="Baseline test" />;
  // One re-test per role: the server answers 409 to a second one. While this page is leaving for the report, keep the test on screen.
  if ((bothTestsDone(baseline, reassessment) && !finished) || test.blocked?.status === 409) {
    return (
      <div>
        <PageHeader eyebrow="Re-assessment" title="You already took this" intro="You can take the re-assessment once for each role. Its questions stay the same, so a second try would not show what you learned." />
        <Link href="/uplift" className={buttonVariants()}>See your uplift report</Link>
      </div>
    );
  }
  // Wait for the answer, so that the start button never shows first to someone whose baseline is too old.
  if (waitingTest.old && !started && waitingTest.loading) return <p role="status" className="text-sm text-muted-foreground">Loading the test…</p>;
  // The server only starts form B once a baseline is saved for this role (403 otherwise).
  const notYet = assessment.isError ? assessment.error.message : test.blocked?.status === 403 ? test.blocked.message : null;
  // The baseline is only in this browser. Forget that copy when they go to retake it, or the test page says it is already done.
  if (baseline && targetRoleId && notYet === NO_BASELINE) {
    return (
      <div>
        <PageHeader eyebrow="Re-assessment" title="Take the baseline again" intro="Your baseline result is only in this browser, not in your account. Take the baseline once more, then you can start the re-assessment." />
        <Link href="/assessment/check" onClick={() => setBaseline(null)} className={buttonVariants()}>Go to the baseline test</Link>
      </div>
    );
  }
  if (baseline && targetRoleId && (waitingTest.retake || notYet === OLD_BASELINE)) {
    return (
      <div>
        <PageHeader eyebrow="Re-assessment" title="Take the baseline again" intro={OLD_BASELINE} />
        {/* Asked again: the refusal can be newer than the saved list, and the next page goes by that list. */}
        <Link href="/assessment/check" onClick={() => void client.invalidateQueries({ queryKey: ["test-results"] })} className={buttonVariants()}>Go to the baseline test</Link>
      </div>
    );
  }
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
  // Lessons come first, also while this test is still being written. The server checks this too when the test starts.
  if (targetRoleId && baseline && !started && path && !path.unlocked) {
    return (
      <div>
        <PageHeader eyebrow="Re-assessment" title="The re-assessment isn't open yet" intro={
          !path.hasBaseline ? "Your baseline result is not saved to your account, so there is nothing to compare with. Take the baseline again."
            : writing ? "Some of your lessons are still being written. The re-assessment opens after you finish enough of them."
            : left > 0 ? `Finish ${left} more ${left === 1 ? "lesson" : "lessons"} on your learning path to open it. You have done ${done.length} of ${path.needed}.`
              : "Some of your lessons are still being written. The re-assessment opens after that."
        } />
        {path.hasBaseline
          ? <Link href="/path" className={buttonVariants()}>Go to your learning path</Link>
          : <button type="button" className={buttonVariants()} onClick={() => { setBaseline(null); router.push("/assessment/check"); }}>Take the baseline again</button>}
      </div>
    );
  }
  if (targetRoleId && baseline && ((!assessment.isLoading && !assessment.data) || test.blocked?.status === 404)) return <MissingContent roleId={targetRoleId} loading={false} what="the test" />;
  if (!baseline || !targetRoleId) {
    return (
      <div>
        <PageHeader eyebrow="Re-assessment" title="Take the baseline test first" intro="The re-assessment compares your result with your baseline, so you need a baseline score before you start." />
        <Link href="/assessment/check" className={buttonVariants()}>Go to the baseline test</Link>
      </div>
    );
  }
  if (!assessment.data) {
    return <p role="status" className="text-sm text-muted-foreground">Loading the test…</p>;
  }

  // Form B is written after form A. It is almost always done long before a learner gets here, but never start a test with nothing written.
  if (!started && assessment.data.status === "generating" && assessment.data.written.B === 0) {
    return (
      <div role="status">
        <PageHeader eyebrow={role.data?.title ?? "Role"} title="Your re-assessment is being written" intro={`${assessment.data.written.B} of ${assessment.data.expected.B} questions are ready. This page updates by itself.`} />
      </div>
    );
  }

  if (started) {
    return (
      <div>
        <PageHeader eyebrow={role.data?.title ?? "Role"} title="Re-assessment" />
        {test.blocked ? <p role="alert" className="mb-3 border border-destructive p-3 text-sm text-destructive">{test.blocked.message} <button type="button" onClick={() => { startOver(visit); focusSoon(PAGE_TITLE_ID); }} className="underline underline-offset-2">Try again</button></p>
          : test.phase === "starting" || !test.session
          ? <p role="status" className="text-sm text-muted-foreground">Loading the test…</p>
          : <ReassessTest test={test} skillName={skillName} />}
      </div>
    );
  }

  if (pathLoading) return <p role="status" className="text-sm text-muted-foreground">Loading the test…</p>;

  const rows = Object.entries(baseline.bySkill);
  // After a reload the learner lands here with the clock still running, so say so.
  const resume = openTest.data?.form === "B" && openTest.data.roleId === targetRoleId;
  return (
    <div>
      <PageHeader
        eyebrow={role.data?.title ?? "Role"}
        title="Re-assessment"
        intro="New questions on the same skills as your baseline test. The coach is locked while you take it."
      />
      {resume && (
        <div role="status" className="mb-4 flex flex-wrap items-center justify-between gap-3 border border-primary bg-primary/5 p-4 text-sm">
          <p>{openTest.data?.timeUp ? <><strong>The time for this test ran out while you were away.</strong> Your saved answers still count. The button below hands them in.</> : <><strong>Your test is still open and the clock may be running.</strong> Your answers so far are saved.</>}</p>
          <button type="button" onClick={() => setStarted(true)} className={buttonVariants()}>{openTest.data?.timeUp ? "Hand in my answers" : "Continue your test"}</button>
        </div>
      )}
      <div role="status" className="mb-4 border border-primary/40 bg-primary/5 p-3 text-sm">
        <strong>AI off.</strong> The coach and all AI help are locked until you submit. Your uplift is computed only from AI-free work.
      </div>
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Stat label="Baseline score" value={`${baseline.scorePct}%`} note="Your first test, AI-free" />
        <Stat label="Path progress" value={path?.modules.length ? `${done.length} of ${path.modules.length}` : "–"} note={path?.modules.length ? "lessons done" : "no lessons for this role"} />
        <Stat label="This test" value={`${assessment.data.durationMinutes} min`} note={`${assessment.data.expected.B} new questions, same skills`} />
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
      {!(resume && openTest.data?.timeUp) && <WebcamOptIn />}
      <div className="mb-6"><AiTestNote /></div>
      <button type="button" onClick={() => setStarted(true)} className={buttonVariants({ size: "lg" })}>
        {resume ? (openTest.data?.timeUp ? "Hand in my answers" : "Continue your test") : "Start re-assessment"}
      </button>
      <p className="mt-2 text-xs text-muted-foreground">{resume ? "" : "Timer starts when you click. "}When {EXTEND_MINUTES} minutes are left you can add {EXTEND_MINUTES} more, as often as you need. You can take this test once. Tab switches and pastes are counted and shown on your report.</p>
    </div>
  );
}
