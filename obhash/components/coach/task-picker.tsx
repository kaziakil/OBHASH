"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { focusMain } from "@/components/app/compose";
import { PageHeader } from "@/components/app/ui-bits";
import { useHydrated, useLearnerStore } from "@/store/client/learner-store";
import { usePath } from "@/store/queries";

/** The coach without a task: the learner's practice tasks, or what to do first. `missing`: the task in the address is gone. */
export function TaskPicker({ missing }: { missing?: boolean }) {
  const hydrated = useHydrated();
  const roleId = useLearnerStore((s) => s.targetRoleId);
  const query = usePath(roleId ?? "", true);

  if (!hydrated) return null;
  if (!roleId) return <First title="Pick a target role first" text="The coach helps you with practice tasks for the job you want." href="/roles" action="Choose a role" />;
  if (query.isPending) return <div role="status"><p className="text-sm text-muted-foreground">Loading your practice tasks…</p></div>;
  const path = query.data;
  if (path === undefined) {
    return (
      <>
        <PageHeader title="We can&rsquo;t load your practice tasks" />
        <p role="alert" className="mb-4 text-sm">{query.error?.message}</p>
        <Button onClick={() => { void query.refetch(); focusMain(); }} disabled={query.isFetching}>Try again</Button>
      </>
    );
  }
  if (!path) return <First title="No practice tasks for this role yet" text="The coach works with the tasks on a learning path, and this role has no path. You can practise with a mock interview instead." href="/interview" action="Go to the mock interview" />;
  if (!path.hasBaseline) return <First title="Take the baseline test first" text="It shows which skills to work on. Then you get lessons and practice tasks, and the coach helps you with the tasks." href="/assessment/check" action="Go to the baseline test" />;

  const tasks = path.modules.filter((m) => m.practice);
  const writing = path.skills.some((s) => s.state === "writing");
  if (!tasks.length) {
    return writing
      ? <div role="status"><First title="Your practice tasks are being written" text="This can take a few minutes. They appear here when they are ready." href="/path" action="See your learning path" /></div>
      : <First title="No practice tasks right now" text="The coach works with the practice tasks on your learning path. Your path shows what you can do next." href="/path" action="See your learning path" />;
  }
  return (
    <div>
      <PageHeader eyebrow="Coach" title="Choose a practice task" intro="The coach asks a question first, then gives a hint, then explains. You do the task yourself." />
      {missing && <p role="status" className="mb-4 border bg-card p-4 text-sm">That practice task is not available any more. Choose another one.</p>}
      <ul className="space-y-3">
        {tasks.map((t) => (
          <li key={t.id}>
            <Link href={`/coach?lesson=${t.id}`} className="flex items-center justify-between gap-3 border bg-card p-4 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50">
              <span className="min-w-0">
                <span className="block text-sm font-medium">{t.title}</span>
                <span className="mt-1 block text-xs text-muted-foreground">{path.skills.find((s) => s.id === t.gapSkillId)?.name} · {t.minutes} min{t.doneAt ? " · Done" : ""}</span>
              </span>
              <ArrowRight className="size-4 shrink-0" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
      {writing && <p role="status" className="mt-4 text-sm text-muted-foreground">More tasks are being written.</p>}
    </div>
  );
}

function First({ title, text, href, action }: { title: string; text: string; href: string; action: string }) {
  return (
    <div>
      <PageHeader eyebrow="Coach" title={title} intro={text} />
      <Link href={href} className={buttonVariants()}>{action}</Link>
    </div>
  );
}
