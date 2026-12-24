import { GAP_UNDER } from "../scoring.ts";
import type { LearningPath, PathModule } from "@/store/types";

/** The next action once the re-assessment is done: lessons for the gaps that are left, then the report. No path, or one still loading, leads to the report. */
export function stepAfterRetest(path: LearningPath | null | undefined) {
  const open = path?.modules.filter((m) => !m.doneAt).length ?? 0;
  if (open) return { href: "/path", label: "Continue your learning path", hint: `${open} ${open === 1 ? "lesson" : "lessons"} left for the gaps you still have` };
  if (path?.skills.some((s) => s.state === "writing" || s.state === "tomorrow")) return { href: "/path", label: "Open your learning path", hint: "Lessons for the gaps you still have are being written" };
  return { href: "/uplift", label: "See your uplift report", hint: "Your test scores, before and after" };
}

/** Weeks the plan still takes. A gap that the newest scores close doesn't count: only its finished lessons are still on the path. */
export function planWeeks(modules: Pick<PathModule, "gapSkillId" | "week">[], retest: Record<string, number> | undefined) {
  return Math.max(1, ...modules.filter((m) => (retest?.[m.gapSkillId] ?? 0) < GAP_UNDER).map((m) => Number(m.week.split("-").pop())));
}
