"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ClipboardPaste, EyeOff, Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { focusMain } from "@/components/app/compose";
import { PageHeader } from "@/components/app/ui-bits";
import { ChooseRoleAgain, TestBeingPrepared } from "@/components/app/test-being-prepared";
import { useHydrated, useLearnerStore } from "@/store/client/learner-store";
import { DURATION_MINUTES, EXTEND_MINUTES, FORM_SIZE } from "@/lib/assessment/plan";
import { AiTestNote } from "@/components/app/ai-test-note";
import { BeingMarked } from "@/components/app/being-marked";
import { WebcamOptIn } from "@/components/app/webcam-check";
import { TestCheckFailed } from "@/components/reassess/reassess-test";
import { useOpenTest, useRole, useWaitingTests } from "@/store/queries";

const signals = [
  { icon: Lock, label: "AI coach and hints", tag: "Locked" },
  { icon: EyeOff, label: "Leaving this tab or window", tag: "Counted" },
  { icon: ClipboardPaste, label: "Pasting text into answers", tag: "Counted" },
];

export default function IntegrityCheckPage() {
  const router = useRouter();
  const hydrated = useHydrated();
  const { targetRoleId, confirmedSkills, baseline, reassessment } = useLearnerStore();
  const role = useRole(targetRoleId ?? "");
  const openTest = useOpenTest();
  const waiting = useWaitingTests(targetRoleId);
  const resume = openTest.data?.form === "A" && openTest.data.roleId === targetRoleId;
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    if (!hydrated) return;
    if (!targetRoleId) router.replace("/roles?from=test");
    else if (!confirmedSkills.length) router.replace("/cv?from=test");
  }, [hydrated, targetRoleId, confirmedSkills.length, router]);

  // The page is kept in the background, so coming back with the back button must find a working start button.
  useEffect(() => () => setStarting(false), []);

  function start() {
    setStarting(true);
    router.push("/assessment");
  }

  if (!hydrated || !targetRoleId || !confirmedSkills.length) return null;
  // An old baseline may have to be taken again, or that new test may be running: wait, so that "Done" never shows first.
  if (role.isLoading || waiting.loading || (waiting.old && openTest.isLoading && !openTest.errorUpdateCount)) return <div role="status"><p className="text-sm text-muted-foreground">Loading…</p></div>;
  if (role.isError) return <p role="alert" className="text-sm">We couldn&rsquo;t load your role. <button type="button" onClick={() => { void role.refetch(); focusMain(); }} className="text-primary underline underline-offset-2">Try again</button></p>;
  if (role.data === null) return <ChooseRoleAgain />;
  if (waiting.A || waiting.B) return <BeingMarked eyebrow={role.data?.title} again={!waiting.B && !!baseline && !waiting.retake} />;
  if (waiting.old && !reassessment && !resume && !waiting.retake && (openTest.data === undefined || !waiting.known)) return <TestCheckFailed eyebrow={role.data?.title} />;
  // The menu always leads here, so show both tests once the first one is done.
  if (baseline && !resume && !waiting.retake) {
    return (
      <div className="w-full">
        <PageHeader eyebrow={role.data?.title} title="Your tests" intro="You take two tests for your role: one before you learn and one after." />
        <ol className="max-w-2xl divide-y border bg-card text-sm">
          <li className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0 flex-1 basis-60"><p className="font-medium">Baseline test</p><p className="text-muted-foreground">Done. Your score was {baseline.scorePct}%.</p></div>
            <Link href="/readiness" className={buttonVariants({ variant: "outline", size: "sm" })}>See my readiness report</Link>
          </li>
          <li className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0 flex-1 basis-60"><p className="font-medium">Re-assessment</p><p className="text-muted-foreground">{reassessment ? `Done. Your score was ${reassessment.scorePct}%.` : "New questions on the same skills. It opens when you have done enough lessons."}</p></div>
            <Link href={reassessment ? "/uplift" : "/reassess"} className={buttonVariants({ variant: "outline", size: "sm" })}>{reassessment ? "See my uplift report" : "Go to the re-assessment"}</Link>
          </li>
        </ol>
      </div>
    );
  }
  if (role.data && !role.data.hasTest) return <TestBeingPrepared roleId={targetRoleId} roleTitle={role.data.title} eyebrow={`Before your baseline · ${role.data.title}`} />;

  return (
    <div className="w-full">
      <PageHeader
        eyebrow={`Before your baseline${role.data ? ` · ${role.data.title}` : ""}`}
        title="Integrity check"
        intro="Your score is only worth something if it is clearly your own work. Here is exactly what we check during the test. Nothing here fails you on its own; it is shown next to your score."
      />
      {waiting.retake && !resume && <p className="mb-4 border border-primary/40 bg-primary/5 p-4 text-sm"><strong>Please take the baseline once more.</strong> Your first one ({baseline?.scorePct}%) was scored in an older way, so it can&rsquo;t be compared with your next test. Your finished lessons stay.</p>}
      <div role="status">{resume && <p className="mb-4 border border-primary bg-primary/5 p-4 text-sm">{openTest.data?.timeUp ? <><strong>The time for this test ran out while you were away.</strong> Your saved answers still count. The button below hands them in.</> : <><strong>Your test is still open and the clock may be running.</strong> Your answers so far are saved.</>}</p>}</div>
      <section aria-labelledby="rec" className="border bg-card">
        <h2 id="rec" className="border-b p-4 text-sm font-semibold">What we record</h2>
        <ul>
          {signals.map((s) => (
            <li key={s.label} className="flex items-center justify-between gap-3 border-b p-4 text-sm last:border-b-0">
              <span className="flex items-center gap-2"><s.icon className="size-4 text-muted-foreground" aria-hidden />{s.label}</span>
              <Badge variant="secondary">{s.tag}</Badge>
            </li>
          ))}
        </ul>
        <p className="p-4 pt-0 text-sm text-muted-foreground">
          Flags never fail you automatically.
        </p>
      </section>
      {!(resume && openTest.data?.timeUp) && <WebcamOptIn />}

      <p className="mt-6 text-sm">
        <strong>Time:</strong> the test has {FORM_SIZE.A} questions, takes about {DURATION_MINUTES} minutes, and the clock starts when you do. When {EXTEND_MINUTES} minutes are left you can add {EXTEND_MINUTES} more, as often as you need.
      </p>
      <AiTestNote />
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button size="lg" onClick={start} disabled={starting}>{resume ? (openTest.data?.timeUp ? "Hand in my answers" : "Continue your test") : "I understand, start the test"}</Button>
        <span className="text-sm text-muted-foreground">After the test you will see every signal we recorded.</span>
      </div>
    </div>
  );
}
