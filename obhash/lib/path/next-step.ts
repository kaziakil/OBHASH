import type { LearningPath } from "@/store/types";

/** The next action once the re-assessment is done: lessons for the gaps that are left, then the report. No path, or one still loading, leads to the report. */
export function stepAfterRetest(path: LearningPath | null | undefined) {
  const open = path?.modules.filter((m) => !m.doneAt).length ?? 0;
  if (open) return { href: "/path", label: "Continue your learning path", hint: `${open} ${open === 1 ? "lesson" : "lessons"} left for the gaps you still have` };
  if (path?.skills.some((s) => s.state === "writing" || s.state === "tomorrow")) return { href: "/path", label: "Open your learning path", hint: "Lessons for the gaps you still have are being written" };
  return { href: "/uplift", label: "See your uplift report", hint: "Your test scores, before and after" };
}
