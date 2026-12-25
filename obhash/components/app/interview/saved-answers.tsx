"use client";

// Deletes the saved answers and feedback of an interview. Shared by all three modes.
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { focusSoon } from "@/lib/focus-soon";
import type { InterviewRun } from "@/store/queries";

const NOTE_ID = "saved-answers-note";

/** Shown while this interview has saved answers. The scores stay. */
export function DeleteSaved({ run }: { run: InterviewRun }) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const count = run.items.filter((i) => i.turn?.answer !== undefined).length;

  async function remove() {
    setBusy(true); setNote("");
    const problem = await run.deleteSaved();
    setBusy(false);
    if (!problem) setAsking(false);
    setNote(problem ?? "Your saved answers and feedback are deleted. Your scores stay.");
    focusSoon(NOTE_ID);
  }

  return (
    <div className="mt-4 text-sm">
      {count > 0 && (asking ? (
        <div className="flex flex-wrap items-center gap-2">
          <p>Delete the saved answers and feedback of this interview? You can&rsquo;t undo this. Your scores stay.</p>
          <Button size="sm" variant="destructive" disabled={busy} focusableWhenDisabled onClick={remove}>{busy ? "Deleting…" : "Delete"}</Button>
          <Button size="sm" variant="outline" disabled={busy} onClick={() => { setAsking(false); focusSoon("delete-saved"); }}>Keep</Button>
        </div>
      ) : (
        <Button id="delete-saved" size="sm" variant="outline" onClick={() => { setAsking(true); setNote(""); focusSoon(NOTE_ID); }}>Delete {count} saved {count === 1 ? "answer" : "answers"}</Button>
      ))}
      <p id={NOTE_ID} tabIndex={-1} role="status" className="mt-2 text-muted-foreground outline-none">{note}</p>
    </div>
  );
}
