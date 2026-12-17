"use client";

import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { DemoBadge, PageHeader, Stat } from "@/components/app/ui-bits";
import { cn } from "@/lib/utils";
import { useHydrated, useLearnerStore } from "@/store/client/learner-store";
import { MissingContent } from "@/components/app/test-being-prepared";
import { usePath, useSkills } from "@/store/queries";
import type { PathModule } from "@/store/types";

const UNLOCK_AT = 8;

export default function PathPage() {
  const hydrated = useHydrated();
  const { targetRoleId, completedModuleIds, toggleModule, loadDemoProgress } = useLearnerStore();
  const path = usePath(targetRoleId ?? "");
  const skills = useSkills();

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
  if (!path.data) return <MissingContent roleId={targetRoleId} loading={path.isLoading} what="your path" />;

  const modules = path.data.modules;
  const done = modules.filter((m) => completedModuleIds.includes(m.id)).length;
  const skillName = (id: string) => skills.data?.find((s) => s.id === id)?.name ?? id;
  const weeksEnd = Math.max(...modules.map((m) => Number(m.week.split("-").pop())));

  const groups: { key: string; week: string; skillId: string; items: PathModule[] }[] = [];
  for (const m of modules) {
    const key = `${m.week}|${m.gapSkillId}`;
    const g = groups.find((x) => x.key === key);
    if (g) g.items.push(m); else groups.push({ key, week: m.week, skillId: m.gapSkillId, items: [m] });
  }
  const remaining = Math.max(0, UNLOCK_AT - done);

  return (
    <div>
      <PageHeader
        eyebrow="Built from your top gaps"
        title="Your learning path"
        actions={
          <>
            <Button variant="ghost" onClick={loadDemoProgress}>Load demo progress <DemoBadge /></Button>
            {remaining === 0 ? (
              <Link href="/reassess" className={buttonVariants()}>Take the re-assessment</Link>
            ) : (
              <Button disabled>Take the re-assessment</Button>
            )}
          </>
        }
      />
      {remaining > 0 && <p className="-mt-3 mb-4 text-sm text-muted-foreground">Finish {remaining} more {remaining === 1 ? "module" : "modules"} to unlock the re-assessment ({UNLOCK_AT} of {modules.length} needed).</p>}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Plan" value={`${weeksEnd} weeks`} />
        <Stat label="Per week" value={`${path.data.weeklyHours} hours`} />
        <Stat label="Modules" value={`${done} of ${modules.length}`} note="done" />
        <Stat label="Cost" value="All free" />
      </div>

      <div className="mt-6 space-y-6">
        {groups.map((g) => {
          const gd = g.items.filter((m) => completedModuleIds.includes(m.id)).length;
          return (
            <section key={g.key} aria-label={`Weeks ${g.week}, ${skillName(g.skillId)}`} className="border bg-card">
              <header className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/40 px-4 py-3">
                <h2 className="font-heading text-base font-semibold">Weeks {g.week} · {skillName(g.skillId)}</h2>
                <span className="text-xs text-muted-foreground">{gd} of {g.items.length} done</span>
              </header>
              <ul>
                {g.items.map((m) => {
                  const isDone = completedModuleIds.includes(m.id);
                  const practice = m.kind === "Practice task";
                  return (
                    <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 last:border-b-0">
                      <div className="min-w-0 flex-1 basis-60">
                        <p className={cn("text-sm font-medium transition-colors duration-300", isDone && "text-muted-foreground line-through")}>{m.title}</p>
                        <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <span>{m.kind} · {m.minutes} min</span><span>{m.source}</span>
                          {m.free && <Badge variant="secondary">Free</Badge>}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {practice ? (
                          <Link href={`/coach?module=${m.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>Practice with coach</Link>
                        ) : (
                          <a href={m.url} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline", size: "sm" })}>
                            Open<ExternalLink aria-hidden /><span className="sr-only"> (opens in a new tab)</span>
                          </a>
                        )}
                        <Button size="sm" variant={isDone ? "secondary" : "default"} aria-pressed={isDone} onClick={() => toggleModule(m.id, m.minutes)}>
                          {isDone ? "Done" : "Mark done"}<span className="sr-only">: {m.title}</span>
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
      <p className="mt-4 text-xs text-muted-foreground">Each link is checked before it is shown.</p>
    </div>
  );
}
