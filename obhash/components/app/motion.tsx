"use client";

// Shared motion for lists: items rise in when added (no fade: half-faded text is below 4.5:1), slide out when removed, and glide when the order changes.
// MotionConfig reducedMotion="user" (see app/template.tsx and the shell templates) turns movement off for those who ask.
import { AnimatePresence, MotionConfig, motion } from "motion/react";

export const itemMotion = {
  layout: true,
  initial: { y: 10 },
  animate: { y: 0 },
  exit: { opacity: 0, x: -24, transition: { duration: 0.18 } },
  transition: { duration: 0.26, ease: [0.22, 1, 0.36, 1] as const },
} as const;

export function Presence({ children }: { children: React.ReactNode }) {
  return <AnimatePresence initial={false} mode="popLayout">{children}</AnimatePresence>;
}

/** Lifts page content in on every navigation inside a section (used by the section templates). No fade: a half-faded page has text below the 4.5:1 contrast of WCAG 1.4.3. */
export function PageRise({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        className="flex flex-1 flex-col"
        initial={{ y: 12 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      >
        {children}
      </motion.div>
    </MotionConfig>
  );
}

export { motion };
