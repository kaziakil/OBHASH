"use client";

// Shared motion for lists: items fade in when added, slide out when removed, and glide when the order changes.
// MotionConfig reducedMotion="user" (see app/template.tsx and the shell templates) turns movement off for those who ask.
import { AnimatePresence, MotionConfig, motion } from "motion/react";

export const itemMotion = {
  layout: true,
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, x: -24, transition: { duration: 0.18 } },
  transition: { duration: 0.26, ease: [0.22, 1, 0.36, 1] as const },
} as const;

export function Presence({ children }: { children: React.ReactNode }) {
  return <AnimatePresence initial={false} mode="popLayout">{children}</AnimatePresence>;
}

/** Fades and lifts page content in on every navigation inside a section (used by the section templates) */
export function PageFade({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        className="flex flex-1 flex-col"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      >
        {children}
      </motion.div>
    </MotionConfig>
  );
}

export { motion };
