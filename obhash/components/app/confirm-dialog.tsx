"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

/** The dialog is gone before the second click of a double click, which would then press something on the page behind it */
function ignoreSecondClick() {
  const stop = (e: Event) => { e.preventDefault(); e.stopPropagation(); };
  const kinds = ["pointerdown", "mousedown", "click"];
  kinds.forEach((k) => document.addEventListener(k, stop, true));
  setTimeout(() => kinds.forEach((k) => document.removeEventListener(k, stop, true)), 400);
}

/** Asks before something that can't be undone. Inside another dialog, render it within that `Dialog`, so Escape closes only this one. */
export function ConfirmDialog({ open, onOpenChange, title, text, action, cancel = "Cancel", onConfirm }: {
  open: boolean; onOpenChange: (open: boolean) => void; title: string; text: string; action: string; cancel?: string; onConfirm: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="wrap-anywhere">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{text}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{cancel}</Button>
          {/* While the dialog fades out the button is still there: `open` makes sure that it works once. */}
          <Button variant="destructive" onClick={(e) => { if (!open) return; if (e.detail) ignoreSecondClick(); onOpenChange(false); onConfirm(); }}>{action}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
