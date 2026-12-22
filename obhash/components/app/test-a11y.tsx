"use client";

import { useEffect, useRef } from "react";

/** The question text. Takes focus when the learner moves to another question, so a screen reader reads it out. */
export function QuestionTitle({ id, moves, questionId, className, children }: { id: string; moves: number; questionId: string; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (moves > 0) ref.current?.focus();
  }, [moves, questionId]);
  return <h2 id={id} ref={ref} tabIndex={-1} className={className}>{children}</h2>;
}

/** Says when 5 minutes and 1 minute are left. The clock itself is not read out every second. */
export function TimeWarning({ remainingMs }: { remainingMs: number }) {
  const text = remainingMs <= 0 ? "" : remainingMs <= 60_000 ? "1 minute left." : remainingMs <= 300_000 ? "5 minutes left." : "";
  return <p role="status" className="sr-only">{text}</p>;
}
