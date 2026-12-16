import React from "react";

export interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
  padding?: "sm" | "md" | "lg";
}

const PADDING_MAP = {
  sm: "p-4",
  md: "p-6",
  lg: "p-6 sm:p-8",
};

export function GlassCard({
  interactive = false,
  padding = "md",
  className = "",
  children,
  ...rest
}: GlassCardProps) {
  return (
    <div
      className={`ai-glass-panel rounded-[var(--ai-radius-card)] text-[var(--ai-text)] ${
        PADDING_MAP[padding]
      } ${interactive ? "motion-card-hover" : ""} ${className}`.trim()}
      {...rest}
    >
      {children}
    </div>
  );
}
