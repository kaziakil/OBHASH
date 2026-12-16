import React from "react";
import type { SemanticVariant } from "./Pill";

export interface TagProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: SemanticVariant;
}

const TAG_VARIANT_CLASSES: Record<SemanticVariant, string> = {
  neutral:
    "border-[var(--ai-panel-border)] text-[var(--ai-muted)]",
  accent:
    "border-[var(--ai-accent)]/45 text-[var(--ai-accent-text)]",
  independent:
    "border-[var(--ai-independent)]/50 text-[var(--ai-independent)]",
  ai_assisted:
    "border-[var(--ai-assisted)]/50 text-[var(--ai-assisted)]",
};

export function Tag({
  variant = "neutral",
  className = "",
  children,
  ...rest
}: TagProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--ai-radius-chip)] border bg-transparent text-[13px] font-medium ${TAG_VARIANT_CLASSES[variant]} ${className}`.trim()}
      {...rest}
    >
      {children}
    </span>
  );
}
