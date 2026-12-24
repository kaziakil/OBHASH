"use client";

import Link from "next/link";
import { Stat } from "@/components/app/ui-bits";
import { Button, buttonVariants } from "@/components/ui/button";
import { pointsMet } from "@/lib/interview/score";
import type { InterviewRun } from "@/store/queries";

/** The end of an interview, for all three modes. It scores only the answers that are marked. */
export function InterviewSummary({ run, headingRef, onAgain, children }: {
  run: InterviewRun; headingRef: React.RefObject<HTMLHeadingElement | null>; onAgain: () => void;
  /** Extra results of one mode, such as speaking pace */
  children?: React.ReactNode;
}) {
  const total = run.items.length;
  const points = run.items.reduce((sum, i) => sum + (i.turn ? pointsMet(i.turn.met) : 0), 0);
  const possible = run.items.reduce((sum, i) => sum + (i.turn?.met.length ?? 0), 0);
  const waiting = total - run.marked;
  return (
    <section className="mt-6 space-y-4 border bg-card p-5" aria-labelledby="sum-h">
      <h2 ref={headingRef} tabIndex={-1} id="sum-h" className="font-heading text-xl font-semibold outline-none">Interview summary</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <Stat label={waiting ? "Score so far" : "Interview score"} value={run.percent === null ? "No score yet" : `${run.percent}%`}
          note={possible ? `${points} of ${possible} points covered` : "Get feedback on an answer to see a score"} />
        <Stat label="Answers marked" value={`${run.marked} of ${total}`} note={waiting ? "Only marked answers are scored" : "All answers are marked"} />
      </div>
      {waiting > 0 && <p className="text-sm">Feedback is waiting for {waiting} {waiting === 1 ? "answer" : "answers"}. We will try again a few times while this page is open. You can also press “Get feedback” under {waiting === 1 ? "it" : "each one"}. Get it before you leave, because {waiting === 1 ? "the answer is" : "the answers are"} only in this open page.</p>}
      {children}
      <p className="text-xs text-muted-foreground">Practice only. It does not count toward your AI-free score.</p>
      <div className="flex flex-wrap gap-2">
        <Link href="/path" className={buttonVariants()}>Back to my path</Link>
        <Button variant="outline" onClick={onAgain}>All my interviews</Button>
      </div>
    </section>
  );
}
