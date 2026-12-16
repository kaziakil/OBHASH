import React from "react";
import { GlassCard } from "./GlassCard";

export function SkeletonBox({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`ai-shimmer rounded-[var(--ai-radius-row)] border border-[var(--ai-panel-border)] ${className}`.trim()}
    />
  );
}

export function SkeletonCard() {
  return (
    <GlassCard padding="md" className="space-y-3">
      <SkeletonBox className="h-3 w-24" />
      <SkeletonBox className="h-5 w-2/3" />
      <SkeletonBox className="h-3 w-full" />
      <SkeletonBox className="h-3 w-4/5" />
    </GlassCard>
  );
}

export function SkeletonPage() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6" aria-busy="true" aria-label="Loading content">
      <GlassCard padding="lg" className="space-y-3">
        <SkeletonBox className="h-3 w-32" />
        <SkeletonBox className="h-8 w-1/2" />
        <SkeletonBox className="h-4 w-3/4" />
      </GlassCard>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    </div>
  );
}
