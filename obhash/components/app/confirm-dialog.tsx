"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

/** Asks before something that can't be undone. */
export function ConfirmDialog({ open, onOpenChange, title, text, action, onConfirm }: {
  open: boolean; onOpenChange: (open: boolean) => void; title: string; text: string; action: string; onConfirm: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{text}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button variant="destructive" onClick={() => { onOpenChange(false); onConfirm(); }}>{action}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
