"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader, Stat } from "@/components/app/ui-bits";
import { useNextStep, usePhases, useReadiness } from "@/lib/use-readiness";
import { planWeeks } from "@/lib/path/next-step";
import { readiness } from "@/lib/scoring";
import { cn } from "@/lib/utils";
import { useHydrated, useLearnerStore } from "@/store/client/learner-store";
import { Roadmap } from "@/components/app/roadmap";
import { useLessonProgress, usePathProgress, useSkills } from "@/store/queries";
import { latestReflections } from "./reflections";

export default function DashboardPage() {
  const hydrated = useHydrated();
  const { profile, targetRoleId, baseline, reassessment, confirmedSkills } = useLearnerStore();
  const next = useNextStep();
  const r = useReadiness();
  const states = usePhases();
  // After the re-assessment the newer score counts, as on the uplift report.
  // The older one is shown beside it only when both were scored in the same way.
  const comparable = (baseline?.scoringVersion ?? 1) === (reassessment?.scoringVersion ?? 1);
  const retest = r.score !== null && reassessment ? readiness(r.cv, reassessment.scorePct) : null;
  const { path, loading: pathLoading, done, minutes } = usePathProgress(targetRoleId ?? "");
  const save = useLessonProgress();
  const skills = useSkills();
  const skillNames = Object.fromEntries((skills.data ?? []).map((s) => [s.id, s.name]));
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  // The next step depends on the path: without this it named the wrong step for a moment.
  const stepLoading = pathLoading && !!targetRoleId && !!baseline;

  if (!hydrated) return null;

  const modules = path?.modules ?? [];
  const goal = profile?.weeklyHours ?? 5;
  const weeks = modules.length ? Math.max(...modules.map((m) => Number(m.week.split("-").pop()))) : 0;
  // Real study time of each lesson, spread evenly over the weeks of its block
  const hours = Array.from({ length: weeks }, () => 0);
  for (const m of modules) {
    if (!m.seconds) continue;
    const [a, b = a] = m.week.split("-").map(Number); // "1" or "2-3"
    for (let w = a; w <= b; w++) hours[w - 1] += m.seconds / 3600 / (b - a + 1);
  }
  const maxH = Math.max(goal * 1.2, ...hours, 1);
  const recent = latestReflections(modules, Object.keys(drafts));
  // The number of lessons still grows, so no total is named yet.
  const writing = !!path?.skills.some((s) => s.state === "writing" || s.state === "tomorrow");
  const total = minutes / 60;

  // A role without a path (null) goes from the baseline to the re-assessment.
  const learned = path === null || !!path?.unlocked;
  const phases = ["1 · Know your level", "2 · Learn and practise", "3 · Prove it and apply"].map((title, i) => ({ title, state: states[i] }));

  return (
    <div>
      <div className="grid items-start gap-x-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)] lg:grid-rows-[auto_1fr]">
        <div className="lg:col-start-1 lg:row-start-1">
          <PageHeader
            eyebrow={r.role ? `Target role · ${r.role.title}` : "No target role yet"}
            title={`Welcome${profile?.name ? `, ${profile.name.split(" ")[0]}` : ""}`}
            actions={!targetRoleId && <Link href="/roles" className={buttonVariants({ variant: "outline" })}>Pick a target role</Link>}
          />
        </div>
        {/* Right column: key details, kept in view while the roadmap scrolls. First on small screens. */}
        <aside className="mb-6 flex flex-col gap-4 lg:sticky lg:top-6 lg:col-start-2 lg:row-start-2 lg:mb-0" aria-label="Your progress">
              <section className="border border-primary/40 bg-primary/5 p-5" aria-label="Next step">
                <p className="text-xs font-medium uppercase tracking-wide text-primary">Next step</p>
                {stepLoading ? <p className="mt-1 text-sm text-muted-foreground">Loading your next step…</p> : <>
                  <p className="mt-1 font-heading text-xl font-semibold">{next.label}</p>
                  <p className="text-sm text-muted-foreground">{next.hint}</p>
                  <Link href={next.href} className={`${buttonVariants()} mt-3`}>Continue<ArrowRight aria-hidden /></Link>
                </>}
              </section>

              <div className="grid grid-cols-2 gap-3">
                <Stat label="Readiness" value={retest ?? r.score ?? "Not yet"} note={r.score === null ? (r.role && !r.role.hasTest ? "Choose a close role first" : "Take the baseline test") : retest === null ? "From your baseline test" : comparable ? `It was ${r.score} at your baseline test` : "From your re-assessment"} />
                <Stat label="Lessons done" value={writing ? done.length : modules.length ? `${done.length} / ${modules.length}` : "–"} note={writing ? "More lessons are being written" : undefined} />
                <Stat label="Time spent" value={minutes < 60 ? `${Math.round(minutes)} min` : `${total.toFixed(1)} h`} />
                <Stat label="Weeks in plan" value={!writing && weeks ? planWeeks(modules, reassessment?.bySkill) : "–"} />
              </div>
        </aside>
        <div className="min-w-0 space-y-6 lg:col-start-1 lg:row-start-2">
          <div className="grid gap-4 xl:grid-cols-2">
                <section className="border bg-card p-4" aria-labelledby="wk">
                  <h2 id="wk" className="font-heading text-base font-semibold">Hours per week</h2>
                  <p className="text-xs text-muted-foreground">Goal line at {goal} h</p>
                  {weeks === 0 ? (
                    <p className="mt-4 text-sm text-muted-foreground">Your weekly chart appears once you have a path.</p>
                  ) : (
                    <div className="relative mt-4 flex h-28 items-end gap-2 border-b" role="img" aria-label={`Hours per week: ${hours.map((h, i) => `week ${i + 1}, ${h.toFixed(1)}`).join("; ")}. Goal ${goal} hours.`}>
                      <div className="absolute inset-x-0 border-t-2 border-dashed border-foreground" style={{ bottom: `${(goal / maxH) * 100}%` }} aria-hidden />
                      {hours.map((h, i) => (
                        <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                          <span className="text-[10px] text-muted-foreground">{h ? h.toFixed(1) : "–"}</span>
                          <div className="w-full bg-primary" style={{ height: `${(h / maxH) * 100}%` }} />
                        </div>
                      ))}
                    </div>
                  )}
                  {weeks > 0 && total === 0 && <p className="mt-2 text-xs text-muted-foreground">No study time yet. Your bars fill in while you read lessons.</p>}
                  <div className="mt-1 flex gap-2 text-center text-xs text-muted-foreground" aria-hidden>
                    {hours.map((_, i) => <span key={i} className="flex-1">W{i + 1}</span>)}
                  </div>
                </section>

                <section className="border bg-card p-4" aria-labelledby="jr">
                  <h2 id="jr" className="font-heading text-base font-semibold">Your journey</h2>
                  <ol className="mt-3 space-y-2">
                    {phases.map((p) => (
                      <li key={p.title} className={cn("flex items-center justify-between gap-2 border p-3 text-sm", p.state === "now" && "border-primary bg-primary/5", p.state === "later" && "text-muted-foreground")}>
                        <span>{p.title}</span>
                        <span className="flex items-center gap-1 text-xs font-medium">{p.state === "done" && <Check className="size-3.5" aria-hidden />}{p.state === "done" ? "Done" : p.state === "now" ? "Now" : "Later"}</span>
                      </li>
                    ))}
                  </ol>
                </section>
          </div>
              <section aria-labelledby="rm">
                <h2 id="rm" className="font-heading text-base font-semibold">Your roadmap</h2>
                <p className="mb-3 text-xs text-muted-foreground">Filled: done · Outlined: now · Dashed: next. Click a box to open it.</p>
                {modules.length === 0 ? (
                  <p className="border bg-card p-4 text-sm text-muted-foreground">
                    {pathLoading && baseline ? "Loading your roadmap…"
                      : path?.hasBaseline ? <>Your <Link href="/path" className="text-primary underline underline-offset-4">learning path</Link> has no lessons to show yet.</>
                      : baseline && path === null ? "We have no lessons for this role yet, so there is no roadmap."
                      : baseline && !path ? <>We couldn&rsquo;t load your roadmap. Open your <Link href="/path" className="text-primary underline underline-offset-4">learning path</Link> to try again.</>
                      : targetRoleId ? "Take the baseline test to see your roadmap." : "Pick a target role and take the baseline test to see your roadmap."}
                  </p>
                ) : (
                  <div className="border bg-card p-4 md:p-6">
                    <Roadmap modules={modules} skillNames={skillNames} hasBaseline={!!baseline} unlocked={learned} hasReassessment={!!reassessment} hasCv={confirmedSkills.length > 0} />
                  </div>
                )}
              </section>
              <section className="mt-6" aria-labelledby="rf">
                <h2 id="rf" className="font-heading text-base font-semibold">Your latest reflections</h2>
                <p className="mb-3 text-sm text-muted-foreground">Two or three sentences on what you learned in each lesson.</p>
                {recent.length === 0 ? (
                  <p className="border bg-card p-4 text-sm text-muted-foreground">Finish a lesson on your <Link href="/path" className="text-primary underline underline-offset-4">learning path</Link> and write a short reflection here.</p>
                ) : (
                  <div className="grid gap-3 xl:grid-cols-2">
                    {recent.map((m) => {
                      const saved = m.reflection;
                      const val = drafts[m.id] ?? saved;
                      return (
                        <div key={m.id} className="border bg-card p-4">
                          <label htmlFor={`rf-${m.id}`} className="text-sm font-medium">{m.title}</label>
                          <Textarea id={`rf-${m.id}`} rows={3} maxLength={1000} className="mt-2" value={val} onChange={(e) => setDrafts((d) => ({ ...d, [m.id]: e.target.value }))} placeholder="What did you learn, in your own words?" />
                          <Button size="sm" variant="outline" className="mt-2" disabled={val.trim() === saved || save.isPending} focusableWhenDisabled onClick={() => save.mutate({ lessonId: m.id, reflection: val.trim() })}>
                            {saved && val.trim() === saved ? "Saved" : "Save reflection"}
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                )}
                {save.isError && <p role="alert" className="mt-2 text-sm text-destructive">{save.error.message}</p>}
              </section>
        </div>
      </div>
    </div>
  );
}
