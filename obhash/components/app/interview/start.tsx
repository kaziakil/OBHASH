"use client";

import Link from "next/link";
import { ChooseRoleAgain } from "@/components/app/test-being-prepared";
import { Button, buttonVariants } from "@/components/ui/button";
import { focusSoon } from "@/lib/focus-soon";
import { DAILY_INTERVIEWS, INTERVIEW_LENGTH } from "@/lib/interview/shared";
import { hasTest } from "@/lib/roles/shared";
import { useInterviews, usePath, useRole, type InterviewRun } from "@/store/queries";
import type { InterviewListItem, InterviewMode } from "@/store/types";

const MODE_PAGE: Record<InterviewMode, string> = { text: "/interview", voice: "/voice-interview", video: "/video-interview" };
const MODE_NAME: Record<InterviewMode, string> = { text: "Text", voice: "Voice", video: "Video" };
const when = (iso: string, time = false) => new Date(iso).toLocaleString("en", { day: "numeric", month: "short", ...(time ? { hour: "numeric", minute: "2-digit" } : { year: "numeric" }) });

/** The first screen of an interview, for all three modes: start, go on with an unfinished one, or see earlier scores. */
export function InterviewStart({ run, roleId, mode, children }: {
  run: InterviewRun; roleId: string | null; mode: InterviewMode;
  /** Extra notes of one mode, such as about the microphone */
  children?: React.ReactNode;
}) {
  const list = useInterviews();
  const role = useRole(roleId ?? "");
  if (roleId && role.data === null) return <ChooseRoleAgain />;
  if (!roleId || !hasTest(roleId)) {
    return (
      <section className="border bg-card p-5">
        <h2 className="font-heading text-lg font-semibold">Choose a role first</h2>
        <p className="mt-1 text-sm text-muted-foreground">We need a job title to choose your interview questions.</p>
        <Link href="/roles" className={buttonVariants({ className: "mt-4" })}>Choose a role</Link>
      </section>
    );
  }
  const earlier = list.data?.interviews ?? [];
  const open = earlier.find((i) => i.roleId === roleId && i.mode === mode && i.marked < i.total);
  const nextStartAt = list.data?.nextStartAt;
  const busy = run.opening !== null;

  return (
    <div className="space-y-6">
      <section className="border bg-card p-5" aria-labelledby="start-h">
        <h2 id="start-h" className="font-heading text-lg font-semibold">{role.data ? `Practice for ${role.data.title}` : "Practice interview"}</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          <li>You get {INTERVIEW_LENGTH} questions, one at a time.</li>
          <li>After each answer you see which points you covered, which you missed, and one tip.</li>
          <li>AI writes the questions for most roles and checks your answers. It can be wrong. Leave out names and private details.</li>
          <li>We save your answers as text, with the feedback and your scores, so that you can read them again. You can delete the answers and feedback at any time.</li>
          <li>You can start {DAILY_INTERVIEWS} interviews in 24 hours. Text, voice and video count together.</li>
          <li>You can leave at any time and continue later.</li>
        </ul>
        {children}

        {list.isPending ? <p role="status" className="mt-4 text-sm text-muted-foreground">Loading your interviews…</p> : (
          <>
            {open && <p className="mt-4 text-sm">You have an unfinished interview from {when(open.startedAt)}. {open.marked} of {open.total} answers are marked.</p>}
            <div className="mt-4 flex flex-wrap gap-2">
              {open && <Button disabled={busy} focusableWhenDisabled onClick={() => run.resume(open.id)}>{run.opening === "resume" ? "Opening…" : "Continue interview"}</Button>}
              {!nextStartAt && (
                <Button variant={open ? "outline" : "default"} disabled={busy} focusableWhenDisabled onClick={() => run.start()}>
                  {run.opening === "start" ? "Getting your questions…" : open ? "Start a new interview" : "Start interview"}
                </Button>
              )}
            </div>
            {nextStartAt && (
              <p className="mt-3 text-sm">You can start {DAILY_INTERVIEWS} interviews in 24 hours, and you have used all of them. You can start the next one after {when(nextStartAt, true)}.<PathMeanwhile roleId={roleId} /></p>
            )}
          </>
        )}
        <p role="status" className="mt-3 text-sm text-muted-foreground empty:hidden">
          {run.opening === "start" ? "Writing questions for this role if it has none yet. This can take up to a minute." : ""}
        </p>
        {run.openError && <p role="alert" className="mt-3 text-sm text-destructive">{run.openError}</p>}
      </section>

      <section aria-labelledby="earlier-h">
        <h2 id="earlier-h" tabIndex={-1} className="outline-none font-heading text-lg font-semibold">Earlier interviews</h2>
        {list.isError ? (
          <div role="alert" className="mt-2 text-sm">
            <p>We couldn&rsquo;t load your earlier interviews.</p>
            <Button size="sm" variant="outline" className="mt-2" onClick={() => { void list.refetch(); focusSoon("earlier-h"); }}>Try again</Button>
          </div>
        ) : earlier.length ? (
          <ul className="mt-2 divide-y border">{earlier.map((i) => (
            <Earlier key={i.id} item={i} elsewhere={i.roleId === roleId && i.mode !== mode} onOpen={i !== open && i.roleId === roleId && (i.mode === mode || i.marked === i.total) ? () => run.resume(i.id) : undefined} busy={busy} />
          ))}</ul>
        ) : !list.isPending && <p className="mt-2 text-sm text-muted-foreground">None yet. Your scores will be listed here.</p>}
      </section>
    </div>
  );
}

/** What to do until the next interview. Nothing while it loads, or when the role has no learning path. */
function PathMeanwhile({ roleId }: { roleId: string }) {
  const { data: path } = usePath(roleId);
  if (!path) return null;
  return path.hasBaseline
    ? <> Until then, your <Link href="/path" className="underline underline-offset-4">learning path</Link> is open.</>
    : <> Your learning path opens after the <Link href="/assessment/check" className="underline underline-offset-4">baseline test</Link>.</>;
}

/** `elsewhere`: it is for this role, and its own page can continue it. `onOpen`: it can be opened here, to go on or to read its points */
function Earlier({ item, elsewhere, onOpen, busy }: { item: InterviewListItem; elsewhere: boolean; onOpen?: () => void; busy: boolean }) {
  const done = item.marked === item.total;
  const name = `${MODE_NAME[item.mode].toLowerCase()} interview from ${when(item.startedAt, true)}`;
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 bg-card p-3 text-sm">
      <span className="min-w-0">
        <span className="font-medium">{item.roleTitle}</span>
        <span className="block text-xs text-muted-foreground">{MODE_NAME[item.mode]}, {when(item.startedAt, true)}</span>
      </span>
      <span>
        {item.scorePct === null ? `${item.marked} of ${item.total} answers marked` : `${item.scorePct}%`}
        {onOpen && <Button size="sm" variant="outline" className="ml-3" disabled={busy} focusableWhenDisabled onClick={onOpen}>{done ? "See points" : "Continue"}<span className="sr-only"> of the {name}</span></Button>}
        {elsewhere && !done && <Link href={MODE_PAGE[item.mode]} className="ml-3 underline underline-offset-4">Continue in {MODE_NAME[item.mode].toLowerCase()}</Link>}
      </span>
    </li>
  );
}
