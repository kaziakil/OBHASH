import React from "react";

export type SemanticVariant = "neutral" | "accent" | "independent" | "ai_assisted";

export interface PillProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: SemanticVariant;
}

const VARIANT_CLASSES: Record<SemanticVariant, string> = {
  neutral:
    "bg-[var(--ai-panel)] border-[var(--ai-panel-border)] text-[var(--ai-muted)]",
  accent:
    "bg-[var(--ai-accent-soft)] border-[var(--ai-accent)]/35 text-[var(--ai-accent-text)]",
  independent:
    "bg-[var(--ai-independent-soft)] border-[var(--ai-independent)]/40 text-[var(--ai-independent)]",
  ai_assisted:
    "bg-[var(--ai-assisted-soft)] border-[var(--ai-assisted)]/40 text-[var(--ai-assisted)]",
};

export function Pill({
  variant = "neutral",
  className = "",
  children,
  ...rest
}: PillProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-[var(--ai-radius-pill)] border text-[13px] font-medium ${VARIANT_CLASSES[variant]} ${className}`.trim()}
      {...rest}
    >
      {children}
    </span>
  );
}
