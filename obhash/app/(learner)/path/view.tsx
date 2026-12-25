"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { LessonCard } from "@/components/path/lesson-card";
import { NotOnPath, weeksOf, WritingStatus } from "@/components/path/path-status";
import { Button, buttonVariants } from "@/components/ui/button";
import { focusMain } from "@/components/app/compose";
import { PAGE_TITLE_ID, PageHeader, Stat } from "@/components/app/ui-bits";
import { focusSoon } from "@/lib/focus-soon";
import { planWeeks } from "@/lib/path/next-step";
import { GAP_UNDER } from "@/lib/scoring";
import { useHydrated, useLearnerStore } from "@/store/client/learner-store";
import { usePath, useRole, useWaitingTests } from "@/store/queries";

export default function PathPage() {
  const hydrated = useHydrated();
  const router = useRouter();
  const { targetRoleId, baseline, reassessment, setBaseline, hadOldPath, dismissOldPath } = useLearnerStore();
  const role = useRole(targetRoleId ?? "");
  const { retake, A: checking, old, loading } = useWaitingTests(targetRoleId);
  const query = usePath(targetRoleId ?? "", true);

  if (!hydrated) return null;
  if (!targetRoleId) {
    return (
      <div className="mx-auto max-w-xl border bg-card p-6">
        <h1 className="font-heading text-2xl font-semibold">Pick a target role first</h1>
        <p className="mt-2 text-sm text-muted-foreground">Your learning path is built from the gaps for a role.</p>
        <Link href="/roles" className={`${buttonVariants()} mt-4`}>Choose a role</Link>
      </div>
    );
  }
  // With an old baseline, wait until we know if it has to be taken again, so that the re-assessment is not offered first.
  if (query.isPending || (old && loading && !reassessment)) return <div role="status"><p className="text-sm text-muted-foreground">Loading your path…</p></div>;
  if (query.data === undefined) {
    return (
      <>
        <PageHeader title="We can't open your path right now" />
        <p role="alert" className="mb-4 text-sm">{query.error?.message}</p>
        <Button onClick={() => { void query.refetch(); focusMain(); }} disabled={query.isFetching}>Try again</Button>
      </>
    );
  }
  const path = query.data;
  if (!path) {
    return (
      <>
        <PageHeader eyebrow={role.data?.title} title="No lessons for this role yet" intro={`Most skills for this role are ones where a wrong lesson could hurt someone. AI does not write those, so there is no learning path. ${retake ? "Your baseline was scored in an older way, so take it once more before the re-assessment." : "You can still see your gaps and take the re-assessment."}`} />
        <div className="flex flex-wrap gap-3">
          <Link href={baseline && !retake ? "/readiness" : "/assessment/check"} className={buttonVariants()}>{retake ? "Take the baseline again" : baseline ? "See my skill gaps" : "Take the baseline test"}</Link>
          <Link href={`/roles/${targetRoleId}`} className={buttonVariants({ variant: "outline" })}>See the skills for this role</Link>
        </div>
      </>
    );
  }
  if (!path.hasBaseline) {
    return (
      <>
        <PageHeader eyebrow={role.data?.title} title="Take the baseline test first" intro={baseline
          ? "Your result is only in this browser, not on your account. Take the test again and we'll build your path from it."
          : "We build your path from the skills you score low on, so we need your result first."} />
        <Button onClick={() => { if (baseline) setBaseline(null); router.push("/assessment/check"); }}>{baseline ? "Take the baseline again" : "Go to the baseline test"}</Button>
      </>
    );
  }

  const { modules, needed, unlocked } = path;
  const done = modules.filter((m) => m.doneAt).length;
  const left = Math.max(0, needed - done);
  const firstOpen = modules.find((m) => !m.doneAt)?.id;
  // Closed in the re-assessment: only its finished lessons are still here.
  const closed = (id: string) => (reassessment?.bySkill[id] ?? 0) >= GAP_UNDER;
  const noneLeft = !!reassessment && path.skills.every((s) => closed(s.id)) && !path.noLesson.length && !path.hidden.length;
  const weeks = planWeeks(modules, reassessment?.bySkill);
  const noGaps = !path.skills.length && !path.noLesson.length && !path.hidden.length;
  const waiting = path.skills.some((s) => s.state === "writing" || s.state === "tomorrow");

  return (
    <div>
      <PageHeader
        eyebrow={[reassessment ? "The gaps you still have" : "Built from your top gaps", role.data?.title].filter(Boolean).join(" · ")}
        title="Your learning path"
        intro={noneLeft && !noGaps ? "Your newest scores are 70 or more on every skill for this role, so there are no gaps left. Your finished lessons stay here."
          : noGaps ? "You scored 70 or more on every skill for this role, so there are no gaps to close." + (reassessment || retake ? "" : " The re-assessment is open when you are ready.")
          : modules.length ? "Open a lesson and read it. If it has a quick check, answer it at the end. Start at the top: the most urgent gap comes first." : undefined}
        actions={reassessment
          ? <Link href="/uplift" className={buttonVariants()}>See my uplift report</Link>
          : retake
          ? <Link href={checking ? "/readiness" : "/assessment/check"} className={buttonVariants()}>{checking ? "See my readiness report" : "Take the baseline again"}</Link>
          : unlocked
          ? <Link href="/reassess" className={buttonVariants()}>Take the re-assessment</Link>
          : <Button disabled>Take the re-assessment</Button>}
      />
      {retake && !reassessment && <p className="-mt-3 mb-4 text-sm text-muted-foreground">{checking ? "We are checking the written answers of your new baseline. The re-assessment opens after that." : "Your baseline was scored in an older way. Take it once more before the re-assessment. Your finished lessons stay."}</p>}
      {!unlocked && modules.length > 0 && (
        <p className="-mt-3 mb-4 text-sm text-muted-foreground">
          {left > 0 && !waiting && `Finish ${left} more ${left === 1 ? "lesson" : "lessons"} to open the re-assessment (${needed} of ${modules.length} needed).`}
          {waiting && "The re-assessment opens after all your lessons are written and you finish enough of them."}
        </p>
      )}
      {unlocked && !retake && !reassessment && done < modules.length && (
        <p className="-mt-3 mb-4 text-sm text-muted-foreground">The re-assessment is open. You can take it only once, so finish your other {modules.length - done === 1 ? "lesson" : `${modules.length - done} lessons`} first if you have time.</p>
      )}
      {hadOldPath && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border bg-card p-4 text-sm">
          <p>Your learning path is new. The old modules are gone, so this one starts from zero. Your test results are safe.</p>
          <Button size="sm" variant="outline" onClick={() => { dismissOldPath(); focusSoon(PAGE_TITLE_ID); }}>OK</Button>
        </div>
      )}
      <WritingStatus path={path} />

      {modules.length > 0 && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="Plan" value={`${weeks} ${weeks === 1 ? "week" : "weeks"}`} />
          <Stat label="Your study time" value={`${path.weeklyHours} h a week`} />
          <Stat label="Lessons" value={`${done} of ${modules.length}`} note="done" />
          <Stat label="Cost" value="All free" />
        </div>
      )}

      <div className="mt-6 space-y-6">
        {path.skills.map((s) => {
          const items = modules.filter((m) => m.gapSkillId === s.id);
          if (!items.length) return null;
          return (
            <section key={s.id} aria-labelledby={`skill-${s.id}`} className="border bg-card">
              <header className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/40 px-4 py-3">
                <h2 id={`skill-${s.id}`} className="font-heading text-base font-semibold">{closed(s.id) ? "Gap closed" : weeksOf(items)} · {s.name}</h2>
                <span className="text-xs text-muted-foreground">{items.filter((m) => m.doneAt).length} of {items.length} done</span>
              </header>
              <ul>{items.map((m) => <LessonCard key={m.id} lesson={m} startOpen={m.id === firstOpen} />)}</ul>
              {s.links.length > 0 && (
                <div className="border-t px-4 py-3 text-sm">
                  <h3 className="font-medium">More to read, free</h3>
                  <ul className="mt-1 space-y-1">
                    {s.links.map((l) => (
                      <li key={l.url}>
                        <a href={l.url} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">{l.title}<ExternalLink className="ml-1 inline size-3" aria-hidden /><span className="sr-only"> (opens in a new tab)</span></a>
                        <span className="text-muted-foreground"> · {l.source}{l.minutes ? ` · ${l.minutes} min` : ""}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          );
        })}
      </div>
      <NotOnPath path={path} />
      {path.linksCheckedAt && <p className="mt-4 text-xs text-muted-foreground">Links are checked every week. Last check: {new Date(path.linksCheckedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}.</p>}
    </div>
  );
}
