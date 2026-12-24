"use client";

export const PAUSE_NOTE_ID = "test-pause-note";

/** Above an earlier question while a later one is being written: why the answer can't be changed, and when it can again. */
export function PauseNote({ paused, waiting, writing, ready }: { paused: boolean; /** The learner is at the question being written, which has its own message */ waiting: boolean; /** Its number */ writing: number; /** Position of the question that has just become ready */ ready: number | null }) {
  const text = paused && !waiting
    ? `The clock is paused while question ${writing} is being written. You can read your answers now. You can change them when the clock runs again.`
    : !paused && ready !== null ? `Question ${ready + 1} is ready. Your clock is running again, and you can change your answers.` : "";
  return (
    <div id={PAUSE_NOTE_ID} aria-live="polite" aria-atomic="true">
      {text && <p className="mb-4 border border-primary/40 bg-primary/5 p-3 text-sm">{text}</p>}
    </div>
  );
}
