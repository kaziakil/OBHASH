"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { DemoBadge } from "@/components/app/ui-bits";
import { cn } from "@/lib/utils";
import type { AssessmentAnswers, AssessmentResult, Question } from "@/store/types";

interface Props {
  questions: Question[];
  durationMinutes: number;
  skillName: (id: string) => string;
  /** Rejects when the test could not be scored, so the learner can submit again */
  onSubmit: (answers: AssessmentAnswers, integrity: AssessmentResult["integrity"]) => void | Promise<void>;
}

const SAMPLE_TEXT =
  "First I would check the data for duplicates and missing values, then confirm the definitions with the team, run the query or calculation step by step, compare the result with a second source, and write a short summary that states the number, the assumption behind it and what could change it.";

function isAnswered(q: Question, a: string | number | undefined) {
  return q.type === "mcq" ? typeof a === "number" : String(a ?? "").trim().length > 0;
}

export function ReassessTest({ questions, durationMinutes, skillName, onSubmit }: Props) {
  const [answers, setAnswers] = useState<AssessmentAnswers>({});
  const [index, setIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(durationMinutes * 60);
  const [tabSwitches, setTabSwitches] = useState(0);
  const [pastes, setPastes] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const submitted = useRef(false);
  const live = useRef({ answers, tabSwitches, pastes });
  useEffect(() => {
    live.current = { answers, tabSwitches, pastes };
  });

  const submit = useCallback(() => {
    if (submitted.current) return;
    submitted.current = true;
    const { answers: a, tabSwitches: t, pastes: p } = live.current;
    Promise.resolve(onSubmit(a, { tabSwitches: t, pastes: p, webcam: "not used" })).catch(() => { submitted.current = false; });
  }, [onSubmit]);

  useEffect(() => {
    const id = window.setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(id);
  }, []);
  useEffect(() => {
    if (secondsLeft === 0) submit();
  }, [secondsLeft, submit]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden") setTabSwitches((n) => n + 1);
    };
    const onPaste = () => setPastes((n) => n + 1);
    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("paste", onPaste);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("paste", onPaste);
    };
  }, []);

  const q = questions[index];
  const answeredCount = questions.filter((x) => isAnswered(x, answers[x.id])).length;
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  const fillDemo = () => {
    const filled: AssessmentAnswers = {};
    for (const x of questions) filled[x.id] = x.type === "mcq" ? (x.answerIndex ?? 0) : SAMPLE_TEXT;
    setAnswers(filled);
  };

  return (
    <div className="space-y-4">
      <div role="status" className="border border-primary/40 bg-primary/5 p-3 text-sm">
        <strong>AI off.</strong> The coach and all AI help are locked until you submit. Your uplift is computed only from AI-free work.
      </div>

      <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 border bg-card p-3">
        <div className="text-sm">
          Question {index + 1} of {questions.length} · {answeredCount} answered
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground">Tab switches {tabSwitches} · Pastes {pastes}</span>
          <span
            className={cn("font-heading text-lg font-semibold tabular-nums", secondsLeft < 120 && "text-destructive")}
            aria-label={`Time left ${mm} minutes ${ss} seconds`}
          >
            {mm}:{ss}
          </span>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-[1fr_200px]">
        <section className="border bg-card p-4 sm:p-6" aria-labelledby="q-prompt">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            {skillName(q.skillId)} · {q.type === "mcq" ? "Multiple choice" : q.type === "short" ? "Short answer" : "Practical"} · {q.points} pt
          </p>
          <h2 id="q-prompt" className="mt-2 font-heading text-lg font-semibold">{q.prompt}</h2>
          {q.type === "mcq" ? (
            <fieldset className="mt-4 space-y-2">
              <legend className="sr-only">Choose one answer</legend>
              {q.options?.map((opt, i) => (
                <label key={i} className={cn("flex cursor-pointer items-start gap-3 border p-3 text-sm has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50", answers[q.id] === i && "border-primary bg-primary/5")}>
                  <input
                    type="radio"
                    name={q.id}
                    className="mt-0.5 accent-[var(--primary)]"
                    checked={answers[q.id] === i}
                    onChange={() => setAnswers((a) => ({ ...a, [q.id]: i }))}
                  />
                  <span>{opt}</span>
                </label>
              ))}
            </fieldset>
          ) : (
            <div className="mt-4">
              <label htmlFor={`ans-${q.id}`} className="sr-only">Your answer</label>
              <Textarea
                id={`ans-${q.id}`}
                rows={q.type === "practical" ? 9 : 5}
                value={String(answers[q.id] ?? "")}
                onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}
                placeholder="Type your answer here"
              />
            </div>
          )}
          <div className="mt-6 flex flex-wrap justify-between gap-2">
            <Button variant="outline" onClick={() => setIndex((i) => Math.max(0, i - 1))} disabled={index === 0}>Previous</Button>
            {index < questions.length - 1 ? (
              <Button onClick={() => setIndex((i) => i + 1)}>Next</Button>
            ) : (
              <Button onClick={() => setConfirmOpen(true)}>Review and submit</Button>
            )}
          </div>
        </section>

        <aside className="space-y-3">
          <nav aria-label="Question navigator" className="border bg-card p-3">
            <div className="grid grid-cols-7 gap-1.5 md:grid-cols-4">
              {questions.map((x, i) => (
                <button
                  key={x.id}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={`Question ${i + 1}${isAnswered(x, answers[x.id]) ? ", answered" : ""}`}
                  aria-current={i === index ? "step" : undefined}
                  className={cn(
                    "h-8 border text-xs font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                    isAnswered(x, answers[x.id]) && "bg-primary/10",
                    i === index && "border-primary border-2",
                  )}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          </nav>
          <div className="border border-dashed p-3 text-xs text-muted-foreground">
            <DemoBadge />
            <p className="mt-2">For judges: fills every item so you can move fast.</p>
            <Button variant="outline" size="sm" className="mt-2" onClick={fillDemo}>Fill demo answers</Button>
          </div>
          <Button variant="outline" className="w-full" onClick={() => setConfirmOpen(true)}>Submit test</Button>
        </aside>
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit your re-assessment?</DialogTitle>
            <DialogDescription>
              You answered {answeredCount} of {questions.length} items. You cannot change answers after submitting.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>Keep working</Button>
            <Button onClick={submit}>Submit</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
