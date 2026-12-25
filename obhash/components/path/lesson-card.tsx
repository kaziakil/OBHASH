"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { LessonCheck } from "@/components/path/lesson-check";
import { LessonText } from "@/components/path/lesson-text";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { focusSoon } from "@/lib/focus-soon";
import { useStudyTime } from "@/lib/use-study-time";
import type { CheckComing } from "@/lib/path/quiz";
import { cn } from "@/lib/utils";
import { useLessonProgress, useReportLesson } from "@/store/queries";
import type { PathModule } from "@/store/types";

/** One lesson: a row that opens to the full text, with the learner's own progress on it */
export function LessonCard({ lesson: m, startOpen }: { lesson: PathModule & CheckComing; startOpen: boolean }) {
  // Null until the learner opens or closes it, so finishing a lesson opens the next one.
  const [chosen, setChosen] = useState<boolean | null>(null);
  const open = chosen ?? startOpen;
  const [draft, setDraft] = useState<string | null>(null);
  const save = useLessonProgress();
  const report = useReportLesson();
  const id = useId();
  const title = useRef<HTMLButtonElement>(null);
  const isDone = !!m.doneAt;
  const text = draft ?? m.reflection;
  const unsaved = text.trim() !== m.reflection;
  useStudyTime(m.id, open);
  /** The quick check has to come before "done" */
  const needsCheck = !isDone && !m.passed && !!m.quiz;
  const goToCheck = () => {
    setChosen(true);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const h = document.querySelector<HTMLElement>(`[data-lesson-check="${m.id}"]`);
      h?.scrollIntoView({ block: "start" }); h?.focus({ preventScroll: true });
    }));
  };
  // This lesson closes and the next one opens, so go to its row: the next lesson starts right below it.
  const toNext = () => requestAnimationFrame(() => { title.current?.scrollIntoView({ block: "start" }); title.current?.focus({ preventScroll: true }); });
  /** Also saves a note that was typed but not saved yet, because the lesson closes. */
  const toggleDone = (fromEnd = false) => {
    setChosen(null);
    save.mutate({ lessonId: m.id, done: !isDone, ...(unsaved && { reflection: text.trim() }) }, { onSuccess: () => {
      setDraft(null);
      if (fromEnd) toNext();
    } });
  };

  return (
    <li className="border-b last:border-b-0">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <h3 className="min-w-0 flex-1 basis-60">
          <button ref={title} type="button" aria-expanded={open} aria-controls={id} onClick={() => setChosen(!open)} className="flex w-full scroll-mt-4 items-start gap-2 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
            <ChevronDown className={cn("mt-0.5 size-4 shrink-0 transition-transform", !open && "-rotate-90")} aria-hidden />
            <span className="min-w-0">
              <span className={cn("block text-sm font-medium", isDone && "text-muted-foreground line-through")}>{m.title}</span>
              <span className="mt-1 block text-xs text-muted-foreground">{m.kind} · {m.minutes} min</span>
            </span>
          </button>
        </h3>
        <Button size="sm" variant={isDone ? "secondary" : "default"} aria-pressed={needsCheck ? undefined : isDone} disabled={save.isPending} focusableWhenDisabled onClick={() => (needsCheck ? goToCheck() : toggleDone())}>
          {isDone ? "Done" : needsCheck ? "Quick check" : "Mark done"}<span className="sr-only">: {m.title}</span>
        </Button>
      </div>
      {save.isError && <p role="alert" className="px-4 pb-3 text-sm text-destructive">{save.error.message}</p>}

      <div id={id} hidden={!open} className="space-y-4 border-t bg-background px-4 py-4 sm:px-6">
        {!m.reviewed && <Badge variant="secondary">Written by AI, not reviewed yet</Badge>}
        <p className="max-w-prose text-sm text-muted-foreground">{m.why}</p>
        {m.body && <div className="max-w-prose space-y-3 text-sm leading-relaxed"><LessonText text={m.body} /></div>}
        {m.practice && (
          <>
            <section className="max-w-prose space-y-2">
              <h4 className="text-sm font-semibold">Your task</h4>
              <div className="space-y-3 text-sm leading-relaxed"><LessonText text={m.practice} /></div>
            </section>
            <section className="max-w-prose space-y-2">
              <h4 className="text-sm font-semibold">A good answer has</h4>
              <ul className="list-disc space-y-1 pl-5 text-sm">{m.checklist.map((c) => <li key={c}>{c}</li>)}</ul>
            </section>
            <Link href={`/coach?lesson=${m.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>Practice with coach<span className="sr-only">: {m.title}</span></Link>
          </>
        )}
        <div className="max-w-prose space-y-2">
          <Label htmlFor={`${id}-r`}>What did you learn? (optional)</Label>
          <Textarea id={`${id}-r`} rows={2} maxLength={1000} value={text} onChange={(e) => setDraft(e.target.value)} placeholder="Two or three sentences in your own words" />
          <Button size="sm" variant="outline" disabled={!unsaved || save.isPending} focusableWhenDisabled onClick={() => save.mutate({ lessonId: m.id, reflection: text.trim() }, { onSuccess: () => setDraft(null) })}>
            {m.reflection && !unsaved ? "Saved" : "Save"}<span className="sr-only"> your note on {m.title}</span>
          </Button>
          {/* Again at the end, so a reader does not have to scroll back up */}
          {!isDone && !needsCheck && <Button size="sm" className="ml-2" disabled={save.isPending} focusableWhenDisabled onClick={() => toggleDone(true)}>Mark done<span className="sr-only">: {m.title}</span></Button>}
        </div>
        {!isDone && !m.quiz && m.checkComing && <p className="max-w-prose text-xs text-muted-foreground">Its quick check is being written. You don&rsquo;t have to wait: you can mark this {m.kind === "Lesson" ? "lesson" : "task"} done without it.</p>}
        {needsCheck && <LessonCheck lesson={m} beforeSend={() => { if (unsaved) save.mutate({ lessonId: m.id, reflection: text.trim() }, { onSuccess: () => setDraft(null) }); }} onPassed={() => { setChosen(null); toNext(); }} />}
        <div className="border-t pt-3 text-xs text-muted-foreground" aria-live="polite">
          {m.reported ? <p id={`${id}-sent`} tabIndex={-1} className="outline-none">Thank you. You reported a problem with this lesson.</p> : (
            <p>Is something wrong or unclear here?{" "}
              <button type="button" aria-disabled={report.isPending} onClick={() => { if (!report.isPending) report.mutate(m.id, { onSuccess: () => focusSoon(`${id}-sent`) }); }} className="text-primary underline underline-offset-2">Report a problem<span className="sr-only"> with {m.title}</span></button>
            </p>
          )}
          {report.isError && <p role="alert" className="text-destructive">{report.error.message}</p>}
        </div>
      </div>
    </li>
  );
}
