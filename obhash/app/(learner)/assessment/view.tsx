"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Clock, Flag, ShieldOff } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { PAGE_TITLE_ID, PageHeader } from "@/components/app/ui-bits";
import { QuestionTitle, ReportQuestion, TimeWarning } from "@/components/app/test-a11y";
import { MissingContent, QuestionBeingWritten } from "@/components/app/test-being-prepared";
import { BeingMarked, TestSafeReply } from "@/components/app/being-marked";
import { WebcamNote } from "@/components/app/webcam-check";
import { PAUSE_NOTE_ID, PauseNote } from "@/components/reassess/pause-note";
import { SignInToTest, TestCheckFailed } from "@/components/reassess/reassess-test";
import { focusSoon } from "@/lib/focus-soon";
import { cn } from "@/lib/utils";
import { useHydrated, useLearnerStore } from "@/store/client/learner-store";
import { useNoteWaiting, useOpenTest, useRole, useSkills, useTestSession, useWaitingTests } from "@/store/queries";

const typeLabel = { mcq: "Multiple choice", short: "Short answer", practical: "Practical task" } as const;

/** The page is kept in the background after leaving it. A test that is over must not still be on it when the learner comes back. */
export default function AssessmentPage() {
  // Counts up only for the visit that asks, so one visit never starts over twice.
  const [visit, startOver] = useReducer((n: number, from: number) => (n === from ? n + 1 : n), 0);
  return <Assessment key={visit} visit={visit} startOver={startOver} />;
}

function Assessment({ visit, startOver }: { visit: number; startOver: (visit: number) => void }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const { targetRoleId, confirmedSkills, baseline, setBaseline, signedIn } = useLearnerStore();
  const noSkills = !confirmedSkills.length && !baseline;
  const role = useRole(targetRoleId ?? "");
  const skills = useSkills();
  const waitingTest = useWaitingTests(targetRoleId);
  const noteWaiting = useNoteWaiting();
  const openTest = useOpenTest();
  // A saved baseline ends this page, except when it has to be taken again or that new test is already running (after a reload).
  const running = openTest.data?.form === "A" && openTest.data.roleId === targetRoleId;
  const mayTake = !baseline || waitingTest.retake || running;
  const [finished, setFinished] = useState(false);
  const over = useRef(false);
  const [safeReply, setSafeReply] = useState("");
  const [confirm, setConfirm] = useState(false);
  const t = useTestSession({
    roleId: targetRoleId, form: "A", enabled: hydrated && signedIn && !!targetRoleId && mayTake && !noSkills && !waitingTest.loading && !waitingTest.A,
    onResult: ({ reply, ...result }, timeUp) => {
      setFinished(true);
      over.current = true;
      if (result.waiting) noteWaiting(targetRoleId!, "A"); else if (result.saved) setBaseline(result); // not saved: an earlier baseline counts, and stays
      if (reply) setSafeReply(reply); else router.push(timeUp ? "/readiness?ended=time" : "/readiness");
    },
  });

  const refused = !!t.blocked;
  useEffect(() => { if (refused) over.current = true; }, [refused]);
  useEffect(() => () => { if (over.current) startOver(visit); }, [startOver, visit]);

  useEffect(() => {
    if (!hydrated) return;
    if (!targetRoleId) router.replace("/roles?from=test");
    else if (signedIn && noSkills) router.replace("/cv?from=test");
  }, [hydrated, signedIn, targetRoleId, noSkills, router]);

  if (!hydrated || !targetRoleId || (signedIn && noSkills)) return null;
  if (!signedIn || t.blocked?.status === 401) return <SignInToTest eyebrow="Baseline test" />;

  if (safeReply) return <TestSafeReply text={safeReply} onContinue={() => router.push("/readiness")} />;
  if (waitingTest.A && !finished) return <BeingMarked eyebrow="Baseline test" />;
  // Only an old baseline can have a new test running, so nobody else waits for these two answers.
  if (!mayTake && !finished && !t.session && waitingTest.old) {
    if ((openTest.isLoading && !openTest.errorUpdateCount) || waitingTest.loading) return <><PageHeader title="Baseline test" /><div role="status"><p className="text-sm text-muted-foreground">Loading the test…</p></div></>;
    if (openTest.data === undefined || !waitingTest.known) return <TestCheckFailed />;
  }
  if (!mayTake && !finished && !t.session) {
    return (
      <div className="mx-auto max-w-xl border bg-card p-6">
        <h1 className="font-heading text-2xl font-semibold">You already took this</h1>
        <p className="mt-2 text-sm text-muted-foreground">Your baseline is saved. The next test is the re-assessment, which uses new questions.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/readiness" className={buttonVariants()}>See my readiness report</Link>
          <Link href="/reassess" className={buttonVariants({ variant: "outline" })}>Go to the re-assessment</Link>
        </div>
      </div>
    );
  }
  // A role without questions must never start a test, even when this address is opened directly.
  if (t.blocked?.status === 404) return <MissingContent roleId={targetRoleId} loading={false} what="the test" />;
  if (t.blocked?.status === 409) return <><PageHeader title="Baseline test" intro={t.blocked.message} /><Link href="/assessment/check" className={buttonVariants()}>See your tests</Link></>;
  if (t.blocked?.status === 429) return <><PageHeader title="Baseline test" intro={t.blocked.message} /><Link href="/roles" className={buttonVariants()}>Choose a role</Link></>;
  if (t.blocked) return <><PageHeader title="Baseline test" /><p role="alert" className="text-sm text-destructive">{t.blocked.message} {(t.blocked.status === 0 || t.blocked.status >= 500) && <button type="button" onClick={() => { startOver(visit); focusSoon(PAGE_TITLE_ID); }} className="text-primary underline underline-offset-2">Try again</button>}</p></>;
  if (t.phase === "starting" || !t.session) return <><PageHeader title="Baseline test" /><div role="status"><p className="text-sm text-muted-foreground">Loading the test…</p></div></>;

  const { index, total, waiting, paused, question: q, remainingMs } = t;
  const skillName = (id: string) => skills.data?.find((s) => s.id === id)?.name ?? id;
  const unanswered = Array.from({ length: total }, (_, i) => i).filter((i) => !t.isAnswered(i)).length;
  const last = index >= total - 1;
  const flagged = t.flagged.length;
  const writing = t.session.status === "generating";
  const mm = String(Math.floor(remainingMs / 60000)).padStart(2, "0");
  const ss = String(Math.floor((remainingMs % 60000) / 1000)).padStart(2, "0");
  const low = remainingMs < 120_000;
  const scoring = t.phase === "submitting" || t.phase === "done";

  return (
    <div>
      <PageHeader
        eyebrow={`Baseline test · form A${role.data ? ` · ${role.data.title}` : ""}`}
        title="Baseline test"
        actions={
          <div className={cn("flex items-center gap-2 border px-3 py-2 font-heading text-xl font-semibold tabular-nums", low && "border-destructive text-destructive")} role="timer" aria-label={`Time left ${mm} minutes ${ss} seconds${paused ? ", paused" : ""}`}>
            <Clock className="size-4" aria-hidden />{mm}:{ss}{paused && <span className="text-xs font-medium text-muted-foreground">Paused</span>}
          </div>
        }
      />
      <div className="mb-4 flex items-start gap-3 border border-primary/40 bg-primary/5 p-3 text-sm">
        <ShieldOff className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
        <p><strong>AI is off for this test.</strong> This score shows what you can do on your own. The coach comes back as soon as you submit.</p>
      </div>
      <WebcamNote active={t.phase === "running"} />

      <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
        <section className="border bg-card p-4 sm:p-6" aria-labelledby={q && !waiting ? "qtitle" : undefined}>
          <PauseNote paused={t.paused} waiting={waiting} writing={t.unlocked} ready={t.ready} />
          {waiting || !q ? (
            <QuestionBeingWritten number={index + 1} waiting={waiting} failed={t.session?.status === "failed"} />
          ) : (<>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Question {index + 1} of {total} · {skillName(q.skillId)} · {typeLabel[q.type]} · {q.points} {q.points === 1 ? "point" : "points"}
          </p>
          <QuestionTitle id="qtitle" number={index + 1} total={total} moves={t.moves} questionId={q.id} className="mt-2 text-base font-medium leading-relaxed">{q.prompt}</QuestionTitle>

          {q.type === "mcq" && q.options ? (
            <fieldset className="mt-4 grid gap-2" aria-describedby={paused ? `qtitle ${PAUSE_NOTE_ID}` : "qtitle"}>
              <legend className="sr-only">Answer options</legend>
              {q.options.map((o, i) => (
                <label key={i} className={cn("flex items-start gap-3 border p-3 text-sm has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50", paused ? "cursor-not-allowed" : "cursor-pointer", t.answer === i && "border-primary bg-primary/5")}>
                  <input type="radio" name={`q-${index}`} checked={t.answer === i} aria-disabled={paused} onChange={() => t.setAnswer(i)} className="mt-1 accent-primary" />
                  <span>{o}</span>
                </label>
              ))}
            </fieldset>
          ) : (
            <div className="mt-4">
              <label htmlFor="ans" className="sr-only">Your answer</label>
              <Textarea id="ans" readOnly={paused} aria-describedby={paused ? `qtitle ${PAUSE_NOTE_ID}` : "qtitle"} key={index} rows={q.type === "practical" ? 10 : 5} value={String(t.answer ?? "")} onChange={(e) => t.setAnswer(e.target.value)} onPaste={t.onPaste} placeholder="Type your answer here" />
              {q.type !== "mcq" && <p className="mt-2 text-xs text-muted-foreground">AI checks what your answer covers after you submit. Length does not count. Leave out private details.</p>}
            </div>
          )}
          <ReportQuestion key={q.id} sessionId={t.session.sessionId} n={index} reported={q.reported} />
          </>)}

          <div className="mt-6 flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={() => void t.goTo(index - 1)} disabled={index === 0 || t.busy || scoring} focusableWhenDisabled={index > 0}>Previous</Button>
            {q && !waiting && (
              <Button variant="ghost" onClick={t.toggleFlag} aria-pressed={t.flagged.includes(index)}>
                <Flag aria-hidden />{t.flagged.includes(index) ? "Flagged for review" : "Flag for review"}
              </Button>
            )}
            {!last ? (
              <Button className="ml-auto" onClick={() => void t.next()} disabled={waiting || t.busy || scoring} focusableWhenDisabled>{!paused && String(t.answer ?? "").trim() === "" ? "Skip to next question" : "Next question"}</Button>
            ) : (
              <Button className="ml-auto" onClick={() => setConfirm(true)} disabled={waiting || scoring}>Submit test</Button>
            )}
          </div>
        </section>

        <aside className="space-y-4">
          <nav aria-label="Question navigator" className="border bg-card p-4">
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Questions</h2>
            <ol className="grid grid-cols-6 gap-1.5">
              {Array.from({ length: total }, (_, i) => (
                <li key={i}>
                  <button
                    type="button"
                    onClick={() => void t.goTo(i)}
                    disabled={i >= t.unlocked || t.busy || scoring}
                    aria-current={i === index ? "step" : undefined}
                    aria-label={`Question ${i + 1}${i >= t.unlocked ? ", not reached yet" : ""}${t.isAnswered(i) ? ", answered" : ""}${t.flagged.includes(i) ? ", flagged" : ""}`}
                    className={cn(
                      "relative flex size-9 w-full items-center justify-center border text-xs outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-40",
                      t.isAnswered(i) && "border-primary/40 bg-primary/10",
                      i === index && "border-primary bg-primary font-semibold text-primary-foreground",
                    )}
                  >
                    {i + 1}
                    {t.isAnswered(i) && <Check className={cn("absolute bottom-0.5 right-0.5 size-2.5", i !== index && "text-primary")} strokeWidth={3.5} aria-hidden />}
                    {t.flagged.includes(i) && <span className="absolute right-0.5 top-0.5 size-1.5 rounded-full bg-amber-700" aria-hidden />}
                  </button>
                </li>
              ))}
            </ol>
            {writing && <p className="mt-3 text-xs text-muted-foreground">Some questions are still being written.{!paused && " You can answer these meanwhile."}</p>}
            <p className="mt-3 text-xs text-muted-foreground">One question at a time: answer or skip to open the next. A tick means answered, a dot means flagged.</p>
          </nav>
          <Button className="w-full" variant="outline" onClick={() => setConfirm(true)} disabled={scoring || (paused && t.session.status !== "failed")}>Submit test</Button>
          {t.error && !confirm && <p role="alert" className="text-xs text-destructive">{t.error}</p>}
        </aside>
      </div>

      <TimeWarning remainingMs={remainingMs} extend={t.extend} disabled={scoring} />

      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit your test?</DialogTitle>
            <DialogDescription>
              {unanswered > 0 ? `You have ${unanswered} unanswered ${unanswered === 1 ? "question" : "questions"}, including any you haven't reached. They will score zero${paused ? ", except the ones that are not written yet" : ""}.` : "All questions are answered."}{flagged > 0 && ` You flagged ${flagged} ${flagged === 1 ? "question" : "questions"} for review.`} You cannot change answers after submitting.
            </DialogDescription>
          </DialogHeader>
          {t.error && <p role="alert" className="text-sm text-destructive">{t.error}</p>}
          <p role="status" className="sr-only">{scoring ? "Scoring your test" : ""}</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirm(false)}>Keep working</Button>
            <Button onClick={() => void t.submit()} disabled={scoring} focusableWhenDisabled>{scoring ? "Scoring…" : "Submit now"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
