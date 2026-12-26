"use client";

import { Button } from "@/components/ui/button";

// The three states every admin screen has: waiting, nothing to show, and a failure with a way to try again.

export function Loading() {
  return <p role="status" className="text-sm text-muted-foreground">Loading…</p>;
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-muted-foreground">{children}</p>;
}

export function Failed({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const message = (error as Error)?.message || "Something went wrong. Try again.";
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 text-sm">
      <p>{message}</p>
      <Button variant="outline" onClick={onRetry}>Try again</Button>
    </div>
  );
}
