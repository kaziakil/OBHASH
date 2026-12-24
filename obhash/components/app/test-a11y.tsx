"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { EXTEND_MINUTES } from "@/lib/assessment/plan";
import { useReportQuestion } from "@/store/queries";

/** The question text. Takes focus when the learner moves to another question, so a screen reader reads out its number and text. */
export function QuestionTitle({ id, number, total, moves, questionId, className, children }: { id: string; number: number; total: number; moves: number; questionId: string; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (moves > 0) ref.current?.focus();
  }, [moves, questionId]);
  return <h2 ref={ref} tabIndex={-1} className={className}><span className="sr-only">{`Question ${number} of ${total}. `}</span><span id={id}>{children}</span></h2>;
}

/**
 * Reports a question without leaving it: no dialog, the button keeps the focus, and the answer and clock are not touched.
 * It never says if the report was right, because that could help in the test. Give it the question's id as its key.
 */
export function ReportQuestion({ sessionId, n, reported }: { sessionId: string; n: number; reported?: boolean }) {
  const report = useReportQuestion();
  const done = reported || report.isSuccess;
  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
      <button
        type="button"
        aria-disabled={done || report.isPending}
        onClick={() => { if (!done && !report.isPending) report.mutate({ sessionId, n }); }}
        className="underline underline-offset-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-disabled:no-underline"
      >
        {done ? "Question reported" : "Report this question"}
      </button>
      <span aria-live="polite">{done ? "Thank you. We will check it. Go on with your test." : report.isError ? "We couldn't send this. Try again." : ""}</span>
    </div>
  );
}

/**
 * Warns at 5 minutes and 1 minute left and lets the learner add 5 more minutes, as often as they need (WCAG 2.2.1).
 * Once shown it stays, so keyboard focus is never lost after adding time. The message uses aria-live because Orca skips new text in role="status". The clock itself is not read out every second.
 */
export function TimeWarning({ remainingMs, extend, disabled }: { remainingMs: number; extend: () => Promise<number | null>; disabled: boolean }) {
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const low = remainingMs > 0 && remainingMs <= EXTEND_MINUTES * 60_000;
  if (low && !shown) setShown(true);

  const left = remainingMs <= 60_000 ? "Less than 1 minute left." : `Less than ${EXTEND_MINUTES} minutes left.`;
  const add = async () => {
    if (!low || busy) return;
    setBusy(true);
    const ms = await extend();
    setBusy(false);
    setNote(ms === null ? "" : `${EXTEND_MINUTES} minutes added. You have about ${Math.round(ms / 60_000)} minutes left.`);
  };

  return (
    <>
      <div aria-live="polite" aria-atomic="true" className="sr-only">{(low || note) && <p>{low ? `${left} You can add ${EXTEND_MINUTES} more minutes with the button after the question.` : note}</p>}</div>
      {shown && (
        <div data-time-warning className="sticky bottom-2 z-20 mt-4 flex flex-wrap items-center justify-between gap-2 border border-primary/40 bg-card p-3 text-sm shadow-lg">
          <p>{low ? <><strong>{left}</strong> Need longer?</> : note || "You can add time again near the end."}</p>
          <Button size="sm" onClick={() => void add()} disabled={disabled} aria-disabled={!low || busy} className="aria-disabled:opacity-60">Add {EXTEND_MINUTES} minutes</Button>
        </div>
      )}
    </>
  );
}
