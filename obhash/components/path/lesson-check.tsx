"use client";

import { useId, useState } from "react";
import { LessonInline } from "@/components/path/lesson-text";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useLessonCheck } from "@/store/queries";
import type { PathModule } from "@/store/types";

/** A few easy questions at the end of a lesson. With every answer right, the lesson is done. */
export function LessonCheck({ lesson, beforeSend, onPassed }: { lesson: PathModule; /** Saves a note that was typed but not saved yet */ beforeSend: () => void; onPassed: () => void }) {
  const quiz = lesson.quiz ?? [];
  const [chosen, setChosen] = useState<Record<number, number>>({});
  /** Which answers were right when they were last checked. A changed answer has no mark until the next check. */
  const [right, setRight] = useState<Record<number, boolean>>({});
  const check = useLessonCheck();
  const id = useId();
  const all = quiz.every((_, i) => chosen[i] !== undefined);
  const wrong = Object.values(right).filter((r) => !r).length;

  const send = () => {
    beforeSend();
    // Not mutate() with onSuccess: a passed check disappears at once, and then that would never run.
    check.mutateAsync({ lessonId: lesson.id, answers: quiz.map((_, i) => chosen[i]) }).then(
      (r) => { if (r.passed) onPassed(); else setRight(Object.fromEntries(r.right.map((ok, i) => [i, ok]))); },
      () => {}, // the error is shown below
    );
  };

  return (
    <section className="max-w-prose space-y-4 border bg-card p-4" aria-labelledby={`${id}-h`}>
      <div>
        <h4 id={`${id}-h`} tabIndex={-1} data-lesson-check={lesson.id} className="scroll-mt-4 text-sm font-semibold outline-none">Quick check</h4>
        <p className="text-xs text-muted-foreground">Answer {quiz.length === 1 ? "this question" : `these ${quiz.length} questions`} to finish the {lesson.kind === "Lesson" ? "lesson" : "task"}. You can try as often as you like. It does not change your test score. AI wrote these questions, so one can be wrong.</p>
      </div>
      {quiz.map((q, i) => (
        <fieldset key={q.prompt} className="space-y-2">
          <legend className="mb-2 text-sm font-medium"><LessonInline text={q.prompt} /></legend>
          {q.options.map((o, k) => (
            <label key={o} className={cn("flex cursor-pointer items-start gap-3 border bg-background p-3 text-sm has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50", chosen[i] === k && "border-primary bg-primary/5")}>
              <input type="radio" name={`${id}-${i}`} checked={chosen[i] === k} disabled={check.isPending} className="mt-1 accent-primary"
                onChange={() => { setChosen((c) => ({ ...c, [i]: k })); setRight((r) => Object.fromEntries(Object.entries(r).filter(([n]) => Number(n) !== i))); }} />
              <span className="min-w-0 break-words"><LessonInline text={o} /></span>
            </label>
          ))}
          {right[i] !== undefined && <p className={cn("text-xs font-medium", right[i] ? "text-primary" : "text-destructive")}>{right[i] ? "Right" : "Not right yet. Read that part again, then choose another answer."}</p>}
        </fieldset>
      ))}
      <div className="flex flex-wrap items-center gap-3">
        <Button size="sm" disabled={!all || check.isPending} focusableWhenDisabled onClick={send}>{check.isPending ? "Checking…" : "Check my answers"}</Button>
        <p role="status" className="text-xs text-muted-foreground">{!all ? "Choose an answer for every question." : wrong > 0 ? `${wrong} ${wrong === 1 ? "answer is" : "answers are"} not right yet.` : ""}</p>
      </div>
      {check.isError && <p role="alert" className="text-sm text-destructive">{check.error.message}</p>}
    </section>
  );
}
