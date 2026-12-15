"use client";

import React from "react";
import { GlassCard, Button } from "@/components/ui";

export default function AppGroupError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="max-w-xl mx-auto px-4 py-16">
      <GlassCard padding="lg" className="space-y-4 text-center">
        <span className="text-xs font-bold uppercase tracking-widest text-[var(--ai-assisted)] block">
          Something went wrong
        </span>
        <h2 className="text-xl font-bold text-[var(--ai-text)]">
          We couldn&apos;t load this workspace view
        </h2>
        <p className="text-xs text-[var(--ai-muted)]">
          {error.message || "An unexpected error occurred."}
        </p>
        <div className="pt-2 flex justify-center gap-2">
          <Button variant="primary" size="sm" onClick={reset}>
            Try again
          </Button>
          <Button href="/today" variant="ghost" size="sm">
            Go to Today
          </Button>
        </div>
      </GlassCard>
    </div>
  );
}
