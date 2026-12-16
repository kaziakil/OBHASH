"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/components/shared/MotionPrimitives";

export interface ProgressBarProps {
  value: number;
  max?: number;
  variant?: "accent" | "independent" | "ai_assisted";
  label?: string;
  animateOnView?: boolean;
  className?: string;
}

const FILL_CLASSES = {
  accent: "bg-[var(--ai-accent)]",
  independent: "bg-[var(--ai-independent)]",
  ai_assisted: "bg-[var(--ai-assisted)]",
};

export function ProgressBar({
  value,
  max = 100,
  variant = "accent",
  label,
  animateOnView = true,
  className = "",
}: ProgressBarProps) {
  const safeMax = max > 0 ? max : 100;
  const percent = Math.max(0, Math.min(100, Math.round((value / safeMax) * 100)));
  const reducedMotion = usePrefersReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (reducedMotion) return;

    if (!animateOnView || typeof IntersectionObserver === "undefined") {
      const id = requestAnimationFrame(() => setActive(true));
      return () => cancelAnimationFrame(id);
    }

    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActive(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [animateOnView, reducedMotion]);

  const displayPercent = reducedMotion || active ? percent : 0;

  return (
    <div
      ref={ref}
      role="progressbar"
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={`h-2 w-full overflow-hidden rounded-[var(--ai-radius-pill)] bg-[var(--ai-panel)] border border-[var(--ai-panel-border)] ${className}`.trim()}
    >
      <div
        className={`h-full rounded-[var(--ai-radius-pill)] transition-[width] ${
          animateOnView ? "duration-[1400ms]" : "duration-700"
        } ease-[cubic-bezier(0.2,0.8,0.2,1)] ${FILL_CLASSES[variant]}`}
        style={{ width: `${displayPercent}%` }}
      />
    </div>
  );
}
