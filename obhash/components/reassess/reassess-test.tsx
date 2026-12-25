"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useIsFetching, useQueryClient } from "@tanstack/react-query";
import { Check, Flag } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { PAGE_TITLE_ID, PageHeader } from "@/components/app/ui-bits";
import { QuestionBeingWritten } from "@/components/app/test-being-prepared";
import { WebcamNote } from "@/components/app/webcam-check";
import { PAUSE_NOTE_ID, PauseNote } from "@/components/reassess/pause-note";
import { QuestionTitle, ReportQuestion, TimeWarning } from "@/components/app/test-a11y";
import { focusSoon } from "@/lib/focus-soon";
import { cn } from "@/lib/utils";
import { queryKeys } from "@/store/queries/keys";
import type { useTestSession } from "@/store/queries/test-session";

interface Props {
  test: ReturnType<typeof useTestSession>;
  skillName: (id: string) => string;
}

/** Shown instead of a test to someone who is not signed in: tests are kept on the server per learner. */
export function SignInToTest({ eyebrow }: { eyebrow?: string }) {
  return (
    <div role="status">
      <PageHeader eyebrow={eyebrow} title="Sign in to take the test" intro="Your test runs on our server so your answers, clock and score are kept safe and follow you to any device. Sign in to start or continue it." />
      <Link href="/sign-in" className={buttonVariants({ size: "lg" })}>Sign in</Link>
    </div>
  );
}

/** For a learner with an old baseline, when we could not find out if a test is open or has to be taken again. Any guess could hide a running test. */
export function TestCheckFailed({ eyebrow }: { eyebrow?: string }) {
  const client = useQueryClient();
  const trying = useIsFetching({ queryKey: queryKeys.openTest }) > 0;
  // When the check works after "Try again", this page is replaced: focus goes to the title of the new one.
  const retried = useRef(false);
  useEffect(() => () => { if (retried.current) focusSoon(PAGE_TITLE_ID); }, []);
  const retry = () => { retried.current = true; for (const queryKey of [queryKeys.openTest, ["test-results"]]) void client.invalidateQueries({ queryKey }); };
  return (
    <>
      <PageHeader eyebrow={eyebrow} title="Baseline test" />
      <p role="alert" className="text-sm">We couldn&rsquo;t check if you have a test open. Check your connection. <button type="button" onClick={retry} aria-disabled={trying} className="text-primary underline underline-offset-2">{trying ? "Trying…" : "Try again"}</button></p>
    </>
  );
}

export function ReassessTest({ test: t, skillName }: Props) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const { index, total, waiting, paused, question: q, remainingMs } = t;
  const answeredCount = Array.from({ length: total }, (_, i) => i).filter((i) => t.isAnswered(i)).length;
  const mm = String(Math.floor(remainingMs / 60000)).padStart(2, "0");
  const ss = String(Math.floor((remainingMs % 60000) / 1000)).padStart(2, "0");
  const scoring = t.phase === "submitting" || t.phase === "done";
  const blank = String(t.answer ?? "").trim() === "";

  return (
    <div className="space-y-4">
      <div role="status" className="border border-primary/40 bg-primary/5 p-3 text-sm">
        <strong>AI off.</strong> The coach and all AI help are locked until you submit. Your uplift is computed only from AI-free work.
      </div>
      <WebcamNote active={t.phase === "running"} />

      <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 border bg-card p-3">
        <div className="text-sm">
          Question {index + 1} of {total} · {answeredCount} answered
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground">Tab switches {t.counts.tabSwitches} · Pastes {t.counts.pastes}</span>
          <span
            className={cn("font-heading text-lg font-semibold tabular-nums", remainingMs < 120_000 && "text-destructive")}
            role="timer"
            aria-label={`Time left ${mm} minutes ${ss} seconds${paused ? ", paused" : ""}`}
          >
            {mm}:{ss}{paused && <span className="ml-1 text-xs font-medium text-muted-foreground">Paused</span>}
          </span>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-[1fr_200px]">
        <section className="border bg-card p-4 sm:p-6" aria-labelledby={q && !waiting ? "q-prompt" : undefined}>
          <PauseNote paused={t.paused} waiting={waiting} writing={t.unlocked} ready={t.ready} />
          {waiting || !q ? (
            <QuestionBeingWritten number={index + 1} waiting={waiting} failed={t.session?.status === "failed"} />
          ) : (<>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            {skillName(q.skillId)} · {q.type === "mcq" ? "Multiple choice" : q.type === "short" ? "Short answer" : "Practical"} · {q.points} {q.points === 1 ? "point" : "points"}
          </p>
          {/* +1: the first question takes focus too, because the start button it replaces is gone. */}
          <QuestionTitle id="q-prompt" number={index + 1} total={total} moves={t.moves + 1} questionId={q.id} className="mt-2 scroll-mt-20 font-heading text-lg font-semibold">{q.prompt}</QuestionTitle>
          {q.type === "mcq" ? (
            <fieldset className="mt-4 space-y-2" aria-describedby={paused ? `q-prompt ${PAUSE_NOTE_ID}` : "q-prompt"}>
              <legend className="sr-only">Choose one answer</legend>
              {q.options?.map((opt, i) => (
                <label key={i} className={cn("flex items-start gap-3 border p-3 text-sm has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50", paused ? "cursor-not-allowed" : "cursor-pointer", t.answer === i && "border-primary bg-primary/5")}>
                  <input
                    type="radio"
                    name={`q-${index}`}
                    className="mt-0.5 accent-[var(--primary)]"
                    checked={t.answer === i}
                    aria-disabled={paused}
                    onChange={() => t.setAnswer(i)}
                  />
                  <span>{opt}</span>
                </label>
              ))}
            </fieldset>
          ) : (
            <div className="mt-4">
              <label htmlFor={`ans-${index}`} className="sr-only">Your answer</label>
              <Textarea
                id={`ans-${index}`}
                readOnly={paused}
                aria-describedby={paused ? `q-prompt ${PAUSE_NOTE_ID}` : "q-prompt"}
                rows={q.type === "practical" ? 9 : 5}
                value={String(t.answer ?? "")}
                onChange={(e) => t.setAnswer(e.target.value)}
                onPaste={t.onPaste}
                placeholder="Type your answer here"
              />
              <p className="mt-2 text-xs text-muted-foreground">AI checks what your answer covers after you submit. Length does not count. Leave out private details.</p>
            </div>
          )}
          {t.session && <ReportQuestion key={q.id} sessionId={t.session.sessionId} n={index} reported={q.reported} />}
          </>)}
          <div className="mt-6 flex flex-wrap justify-between gap-2">
            <Button variant="outline" onClick={() => void t.goTo(index - 1)} disabled={index === 0 || t.busy || scoring} focusableWhenDisabled={index > 0}>Previous</Button>
            {q && !waiting && (
              <Button variant="ghost" onClick={t.toggleFlag} aria-pressed={t.flagged.includes(index)}>
                <Flag aria-hidden />{t.flagged.includes(index) ? "Flagged for review" : "Flag for review"}
              </Button>
            )}
            {index < total - 1 ? (
              <Button onClick={() => void t.next()} disabled={waiting || t.busy || scoring} focusableWhenDisabled>{blank && !paused ? "Skip" : "Next"}</Button>
            ) : (
              <Button onClick={() => setConfirmOpen(true)} disabled={waiting || scoring}>Review and submit</Button>
            )}
          </div>
        </section>

        <aside className="space-y-3">
          <nav aria-label="Question navigator" className="border bg-card p-3">
            <div className="grid grid-cols-7 gap-1.5 md:grid-cols-4">
              {Array.from({ length: total }, (_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => void t.goTo(i)}
                  disabled={i >= t.unlocked || t.busy || scoring}
                  aria-label={`Question ${i + 1}${i >= t.unlocked ? ", not reached yet" : ""}${t.isAnswered(i) ? ", answered" : ""}${t.flagged.includes(i) ? ", flagged" : ""}`}
                  aria-current={i === index ? "step" : undefined}
                  className={cn(
                    "relative h-8 border text-xs font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-40",
                    t.isAnswered(i) && "bg-primary/10",
                    i === index && "border-primary border-2",
                  )}
                >
                  {i + 1}
                  {t.isAnswered(i) && <Check className="absolute bottom-0.5 right-0.5 size-2.5 text-primary" strokeWidth={3.5} aria-hidden />}
                  {t.flagged.includes(i) && <span className="absolute right-0.5 top-0.5 size-1.5 rounded-full bg-amber-700" aria-hidden />}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">A tick means answered, a dot means flagged.</p>
          </nav>
          <Button variant="outline" className="w-full" onClick={() => setConfirmOpen(true)} disabled={scoring || (paused && t.session?.status !== "failed")}>Submit test</Button>
          {t.error && !confirmOpen && <p role="alert" className="text-xs text-destructive">{t.error}</p>}
        </aside>
      </div>

      <TimeWarning remainingMs={remainingMs} extend={t.extend} disabled={scoring} />

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit your re-assessment?</DialogTitle>
            <DialogDescription>
              You answered {answeredCount} of {total} questions. Unanswered ones score zero.{t.flagged.length > 0 && ` You flagged ${t.flagged.length} ${t.flagged.length === 1 ? "question" : "questions"} for review.`} You cannot change answers after submitting.
            </DialogDescription>
          </DialogHeader>
          {t.error && <p role="alert" className="text-sm text-destructive">{t.error}</p>}
          <p role="status" className="sr-only">{scoring ? "Scoring your test" : ""}</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>Keep working</Button>
            <Button onClick={() => void t.submit()} disabled={scoring} focusableWhenDisabled>{scoring ? "Scoring…" : "Submit"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
