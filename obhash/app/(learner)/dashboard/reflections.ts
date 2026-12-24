import type { PathModule } from "@/store/types";

const MAX_NOTES = 3;

/** Lessons to show under "Your latest reflections": those with a saved note, newest first, then the last finished lesson without one. Those in `edited` stay, so a note never disappears right after it is saved. */
export function latestReflections<T extends Pick<PathModule, "id" | "doneAt" | "reflection">>(modules: T[], edited: readonly string[] = []): T[] {
  // A note has no date of its own, so the day its lesson was finished counts. Notes on unfinished lessons come last.
  const sorted = [...modules].sort((a, b) => (b.doneAt ?? "").localeCompare(a.doneAt ?? ""));
  const show = [...sorted.filter((m) => m.reflection).slice(0, MAX_NOTES), ...sorted.filter((m) => m.doneAt && !m.reflection).slice(0, 1)];
  return [...show, ...sorted.filter((m) => edited.includes(m.id) && !show.includes(m))];
}
