import Link from "next/link";
import type { LearningPath, PathModule } from "@/store/types";

// Many skill names hold commas themselves, so a comma can't separate them.
const list = (names: string[]) => names.join("; ");

/** Where lesson writing stands. Shown until every skill on the path has lessons. */
export function WritingStatus({ path }: { path: LearningPath }) {
  const of = (state: string) => path.skills.filter((s) => s.state === state);
  const ready = of("ready").length, writing = of("writing"), failed = of("failed"), tomorrow = of("tomorrow");
  const allDone = path.modules.length > 0 && path.modules.every((m) => m.doneAt);
  if (ready === path.skills.length) return null;
  return (
    <div role="status" className="mb-4 space-y-1 border border-primary/40 bg-primary/5 p-4 text-sm">
      {writing.length > 0 && (
        <>
          <p className="font-medium">Writing your lessons, {ready} of {path.skills.length} skills ready</p>
          <p>{allDone ? "You have done every lesson that is ready." : ready > 0 ? "You can start the first one now." : "Nobody has needed these skills here before, so AI is writing the lessons now."} This page updates by itself. You can also leave and come back later.</p>
        </>
      )}
      {failed.length > 0 && <p>We couldn&rsquo;t write lessons for {list(failed.map((s) => s.name))} yet. We&rsquo;ll try again when you open this page later. {ready > 0 ? "You don't need them for the re-assessment." : ""}</p>}
      {tomorrow.length > 0 && <p>We write lessons for two new roles a day. Open this page again tomorrow for {list(tomorrow.map((s) => s.name))}.</p>}
      {ready === 0 && <p>Until then, look at <Link href="/readiness" className="text-primary underline underline-offset-2">your skill gaps</Link>.</p>}
    </div>
  );
}

/** Gaps this path does not cover */
export function NotOnPath({ path }: { path: LearningPath }) {
  if (!path.noLesson.length && !path.hidden.length && !path.later.length) return null;
  return (
    <section aria-labelledby="not-on-path" className="mt-6 border bg-card p-4 text-sm">
      <h2 id="not-on-path" className="font-heading text-base font-semibold">Gaps not on this path</h2>
      {path.noLesson.length > 0 && <p className="mt-2"><strong className="font-medium">No lessons here:</strong> {list(path.noLesson)}. A wrong lesson on these could hurt someone, so AI does not write them. Learn them from a qualified teacher or on a course.</p>}
      {path.hidden.length > 0 && <p className="mt-2"><strong className="font-medium">Being checked:</strong> {list(path.hidden)}. Learners reported a problem, so a person has to look at these lessons first.</p>}
      {path.later.length > 0 && <p className="mt-2"><strong className="font-medium">After this path:</strong> {list(path.later)}.</p>}
    </section>
  );
}

/** "Week 1" or "Weeks 1-3" for a group of lessons */
export function weeksOf(items: PathModule[]): string {
  const n = items.flatMap((m) => m.week.split("-").map(Number));
  const from = Math.min(...n), to = Math.max(...n);
  return from === to ? `Week ${from}` : `Weeks ${from}-${to}`;
}
