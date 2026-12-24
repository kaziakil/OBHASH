import type { PathModule } from "@/store/types";

const MAX_NOTES = 3;

/** Lessons to show under "Your latest reflections": those with a saved note, newest first, then the last finished lesson without one. */
export function latestReflections<T extends Pick<PathModule, "doneAt" | "reflection">>(modules: T[]): T[] {
  // A note has no date of its own, so the day its lesson was finished counts. Notes on unfinished lessons come last.
  const sorted = [...modules].sort((a, b) => (b.doneAt ?? "").localeCompare(a.doneAt ?? ""));
  return [...sorted.filter((m) => m.reflection).slice(0, MAX_NOTES), ...sorted.filter((m) => m.doneAt && !m.reflection).slice(0, 1)];
}
