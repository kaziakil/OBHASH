import React from "react";
import { GlassCard, Tag, Button } from "@/components/ui";

interface NextBestActionCardProps {
  title: string;
  reason: string;
  actionUrl: string;
  ctaLabel?: string;
}

export function NextBestActionCard({
  title,
  reason,
  actionUrl,
  ctaLabel = "Start now →",
}: NextBestActionCardProps) {
  return (
    <GlassCard padding="md" className="relative overflow-hidden border-[var(--ai-accent)]/40">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full blur-[64px] opacity-25"
        style={{ backgroundColor: "#7C6CFF" }}
      />
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <Tag variant="accent">Next best action</Tag>
          <h2 className="text-lg font-bold text-[var(--ai-text)] tracking-tight">
            {title}
          </h2>
          <p className="text-xs sm:text-sm text-[var(--ai-muted)] leading-relaxed">
            {reason}
          </p>
        </div>
        <Button href={actionUrl} variant="primary" size="md" className="shrink-0 self-start sm:self-auto">
          {ctaLabel}
        </Button>
      </div>
    </GlassCard>
  );
}
