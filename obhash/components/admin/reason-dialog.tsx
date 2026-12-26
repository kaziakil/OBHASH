"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const MIN_REASON = 3;

/**
 * Asks for a reason before an admin action. The action button works only with a reason of 3 or more characters, and
 * once. With `confirmWord`, the admin must also type that word (used for delete).
 */
export function ReasonDialog({ open, onOpenChange, title, intro, action, destructive = false, confirmWord, onConfirm }: {
  open: boolean; onOpenChange: (open: boolean) => void; title: string; intro: string; action: string; destructive?: boolean;
  confirmWord?: string; onConfirm: (reason: string) => Promise<void>;
}) {
  const [reason, setReason] = useState("");
  const [word, setWord] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState("");
  const reasonId = useId(), wordId = useId(), noteId = useId();

  // A closed dialog starts again empty
  // Closing is refused while the request runs: Cancel, Escape and the backdrop all go through here
  const finish = (next: boolean) => {
    if (!next) { setReason(""); setWord(""); setFailed(""); }
    onOpenChange(next);
  };
  const close = (next: boolean) => { if (!next && busy) return; finish(next); };

  const ready = reason.trim().length >= MIN_REASON && (!confirmWord || word === confirmWord) && !busy;

  async function submit() {
    if (!ready) return;
    setBusy(true); setFailed("");
    let done = false;
    try {
      await onConfirm(reason.trim());
      done = true;
    } catch (e) {
      setFailed((e as Error).message || "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
    if (done) finish(false);
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="wrap-anywhere">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{intro}</DialogDescription>
        </DialogHeader>
        <form onSubmit={(e) => { e.preventDefault(); void submit(); }} className="grid gap-3">
          <div className="grid gap-1.5">
            <Label htmlFor={reasonId}>Reason</Label>
            <Textarea id={reasonId} value={reason} onChange={(e) => setReason(e.target.value)} rows={3} maxLength={300} aria-describedby={noteId} required />
            <p id={noteId} className="text-xs text-muted-foreground">Don&apos;t write names or private details here. The log is kept after the data is deleted.</p>
          </div>
          {confirmWord && (
            <div className="grid gap-1.5">
              <Label htmlFor={wordId}>Type {confirmWord} to confirm</Label>
              <Input id={wordId} value={word} onChange={(e) => setWord(e.target.value)} autoComplete="off" />
            </div>
          )}
          {failed && <p role="alert" className="text-sm text-destructive">{failed}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={busy} onClick={() => close(false)}>Cancel</Button>
            <Button type="submit" variant={destructive ? "destructive" : "default"} disabled={!ready} aria-disabled={!ready}>
              {busy ? "Saving…" : action}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
