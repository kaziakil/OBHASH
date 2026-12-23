"use client";

// Page transition: Next.js gives the template a new key on every navigation,
// so each page rises in once. Reduced-motion users get no movement.
// No fade: a half-faded page has text below the 4.5:1 contrast of WCAG 1.4.3.
import { MotionConfig, motion } from "motion/react";

export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        className="flex flex-1 flex-col"
        initial={{ y: 8 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      >
        {children}
      </motion.div>
    </MotionConfig>
  );
}
