"use client";

import Link from "next/link";
import { Suspense, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { CoachChat } from "@/components/coach/coach-chat";
import { TaskPicker } from "@/components/coach/task-picker";
import { Button, buttonVariants } from "@/components/ui/button";
import { PAGE_TITLE_ID, PageHeader } from "@/components/app/ui-bits";
import { useStudyTime } from "@/lib/use-study-time";
import { useLearnerStore } from "@/store/client/learner-store";
import { useCoach, useOpenTest } from "@/store/queries";

export default function CoachPage() {
  return (
    <Suspense fallback={<Loading />}>
      <CoachInner />
    </Suspense>
  );
}

const Loading = () => <div role="status"><p className="text-sm text-muted-foreground">Loading the coach…</p></div>;

function CoachInner() {
  const lessonId = useSearchParams().get("lesson") ?? "";
  const test = useOpenTest();
  const locked = !!test.data && !test.data.timeUp;
  const roleId = useLearnerStore((s) => s.targetRoleId);
  // The chat, the lock and another task replace each other while the learner is on the page. Lost focus goes to the new title.
  const view = test.isPending ? "" : test.data === undefined ? "error" : locked ? "locked" : `task ${lessonId}`;
  const before = useRef("");
  useEffect(() => {
    if (before.current && view && before.current !== view && document.activeElement === document.body) document.getElementById(PAGE_TITLE_ID)?.focus();
    if (view) before.current = view;
  }, [view]);
  // Tests are taken alone, so the coach stays closed until we know that none is open.
  if (test.isPending) return <Loading />;
  if (test.data === undefined) return (
    <>
      <PageHeader title="We can&rsquo;t open the coach yet" />
      <p role="alert" className="text-sm">We couldn&rsquo;t check if you have a test open. <button type="button" onClick={() => test.refetch()} className="text-primary underline underline-offset-2">Try again</button></p>
    </>
  );
  if (test.data && locked) return (
    <div>
      <div role="status"><PageHeader title="The coach is locked" intro="You have a test open. The coach comes back when you submit it or the time runs out." /></div>
      {test.data.roleId === roleId && <Link href={test.data.form === "A" ? "/assessment" : "/reassess"} className={buttonVariants()}>Go back to your test</Link>}
    </div>
  );
  if (!lessonId) return <TaskPicker />;
  return <Task key={lessonId} lessonId={lessonId} onError={() => void test.refetch()} />;
}

function Task({ lessonId, onError }: { lessonId: string; onError: () => void }) {
  const task = useCoach(lessonId);
  useStudyTime(lessonId, !!task.data);
  if (task.isPending) return <Loading />;
  if (task.data === null) return <TaskPicker missing />;
  if (!task.data) return (
    <>
      <PageHeader title="We can&rsquo;t open this task right now" />
      <p role="alert" className="mb-4 text-sm">{task.error?.message}</p>
      <Button onClick={() => task.refetch()} disabled={task.isFetching}>Try again</Button>
    </>
  );
  // A failed reply can mean that a test was opened in another tab, so that is checked again.
  return <CoachChat task={task.data} onFailed={onError} />;
}
