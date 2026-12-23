"use client";

// Turns movement off, for every animation below it, for users who ask for reduced motion.
// No page-level slide here: it left a blank strip above full-height pages while they loaded.
import { MotionConfig } from "motion/react";

export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="flex flex-1 flex-col">{children}</div>
    </MotionConfig>
  );
}
