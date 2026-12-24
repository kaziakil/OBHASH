"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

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
          {/* The button is still there while the dialog fades out, so the second click of a double click does nothing. */}
          <Button variant="destructive" onClick={() => { if (!open) return; onOpenChange(false); onConfirm(); }}>{action}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
