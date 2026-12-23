"use client";

import { itemMotion, motion, Presence } from "@/components/app/motion";
import { Suspense, useEffect, useRef, useState } from "react";
import { sendOnCtrlEnter, ShortcutHint, useScrollToLatest } from "@/components/app/compose";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { DemoBadge, PAGE_TITLE_ID, PageHeader } from "@/components/app/ui-bits";
import { cn } from "@/lib/utils";
import { useLearnerStore } from "@/store/client/learner-store";
import { MissingContent } from "@/components/app/test-being-prepared";
import { useCoachScripts, useOpenTest, usePath } from "@/store/queries";
import type { AssistLevel } from "@/store/types";

const levelName: Record<AssistLevel, string> = { question: "Level 1 · Question", hint: "Level 2 · Hint", explain: "Level 3 · Explanation" };
const meter = ["None", "Hint", "Explanation"];

type Msg = { from: "coach"; level: AssistLevel; text: string } | { from: "me"; text: string };

export default function CoachPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Loading the coach…</p>}>
      <CoachInner />
    </Suspense>
  );
}

function CoachInner() {
  const params = useSearchParams();
  const moduleId = params.get("module") ?? "m4";
  const test = useOpenTest();
  // The chat, the lock and another task replace each other while the learner is on the page. Lost focus goes to the new title.
  const view = test.isPending ? "" : test.data === undefined ? "error" : test.data ? "locked" : moduleId;
  const before = useRef("");
  useEffect(() => {
    if (before.current && view && before.current !== view && document.activeElement === document.body) document.getElementById(PAGE_TITLE_ID)?.focus();
    if (view) before.current = view;
  }, [view]);
  // Tests are taken alone, so the coach stays closed until we know that none is open.
  if (test.isPending) return <div role="status"><p className="text-sm text-muted-foreground">Loading the coach…</p></div>;
  // Only a first check that fails closes the page. A later one that fails keeps the last answer, so a chat and its draft stay.
  if (test.data === undefined) return (
    <>
      <PageHeader title="We can&rsquo;t open the coach yet" />
      <p role="alert" className="text-sm">We couldn&rsquo;t check if you have a test open. <button type="button" onClick={() => test.refetch()} className="text-primary underline underline-offset-2">Try again</button></p>
    </>
  );
  if (test.data) return <div role="status"><PageHeader title="The coach is locked" intro="You have a test open. The coach comes back when you submit it or the time runs out." /></div>;
  return <CoachChat key={moduleId} moduleId={moduleId} />;
}

function CoachChat({ moduleId }: { moduleId: string }) {
  const { targetRoleId, coachLevels, recordCoachLevel } = useLearnerStore();
  const scripts = useCoachScripts();
  const path = usePath(targetRoleId ?? "");
  const [chat, setChat] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [started, setStarted] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const composer = useScrollToLatest<HTMLDivElement>(chat.length, input);

  const steps = scripts.data?.[moduleId];
  const mod = path.data?.modules.find((m) => m.id === moduleId);
  const practice = path.data?.modules.filter((m) => m.kind === "Practice task") ?? [];
  const sources = path.data?.modules.filter((m) => m.id === moduleId || (mod && m.gapSkillId === mod.gapSkillId && m.kind !== "Practice task")) ?? [];

  const push = (level: AssistLevel, extra: Msg[] = []) => {
    const step = steps?.find((s) => s.level === level);
    if (!step) return;
    recordCoachLevel(moduleId, level);
    setChat((c) => [...c, ...extra, { from: "coach", level, text: step.text }]);
  };

  if (steps && !started) {
    setStarted(true);
    const q = steps.find((s) => s.level === "question");
    if (q) setChat([{ from: "coach", level: "question", text: q.text }]);
  }

  const send = () => {
    const t = draft.trim();
    if (!t) return;
    setDraft("");
    setChat((c) => [
      ...c,
      { from: "me", text: t },
      { from: "coach", level: "question", text: "Noted. Check your answer against the module, then say in one sentence why it works. Stuck? Ask for a hint." },
    ]);
  };

  if (!path.data) return <MissingContent roleId={targetRoleId} loading={path.isLoading} what="the coach" />;

  const used = coachLevels[moduleId];
  const meterIdx = used === "explain" ? 2 : used === "hint" ? 1 : 0;

  return (
    <div>
      <PageHeader eyebrow="Coach · guides first, explains last" title={mod?.title ?? "Coach"} intro="Replies are scripted for this demo." actions={<DemoBadge />} />
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Choose a practice task">
        {(practice.length ? practice.map((m) => m.id) : ["m4", "m7", "m12"]).map((id) => (
          <Link key={id} href={`/coach?module=${id}`} aria-current={id === moduleId ? "page" : undefined} className={cn("border px-3 py-1.5 text-sm hover:bg-muted", id === moduleId && "border-primary bg-primary/10 font-medium")}>
            {practice.find((m) => m.id === id)?.title ?? id}
          </Link>
        ))}
      </div>

      {scripts.isLoading ? null : !steps ? (
        <p className="border bg-card p-4 text-sm">The coach has no script for this module. Pick a practice task above.</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
          <section className="flex flex-col border bg-card" aria-label="Coach conversation">
            <ol className="flex flex-col gap-3 p-4" aria-live="polite">
              <Presence>
              {chat.map((m, i) => (
                <motion.li key={i} {...itemMotion} className={cn("max-w-[90%] border p-3 text-sm leading-relaxed sm:max-w-[80%]", m.from === "me" ? "self-end bg-muted" : "self-start bg-background")}>
                  {m.from === "coach" && <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-primary">{levelName[m.level]} <DemoBadge>Scripted</DemoBadge></p>}
                  {m.text}
                </motion.li>
              ))}
              </Presence>
            </ol>
            <div ref={composer} className="scroll-mb-6 border-t p-3">
              <label htmlFor="msg" className="sr-only">Message the coach</label>
              <Textarea ref={input} id="msg" rows={3} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={sendOnCtrlEnter(send)} aria-keyshortcuts="Control+Enter Meta+Enter" placeholder="Type your answer in your own words" />
              <div className="mt-2 flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => push("hint")}>Give me a hint</Button>
                <Button variant="outline" onClick={() => push("explain")}>Explain it</Button>
                <span className="ml-auto flex items-center gap-3"><span className="hidden sm:inline"><ShortcutHint /></span><Button onClick={send} disabled={!draft.trim()}>Send</Button></span>
              </div>
            </div>
          </section>

          <aside className="space-y-4">
            <section className="border bg-card p-4" aria-label="Assistance used">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Assistance used</h2>
              <ol className="mt-2 grid grid-cols-3 gap-1 text-center text-xs">
                {meter.map((l, i) => (
                  <li key={l} className={cn("border py-1.5", i <= meterIdx && (meterIdx > 0 || i === 0) ? "border-primary bg-primary/10 font-medium" : "text-muted-foreground")}>{l}</li>
                ))}
              </ol>
              <p className="mt-2 text-xs text-muted-foreground">We record this so you can see what you did on your own. It never changes your assessment score.</p>
            </section>
            <section className="border bg-card p-4" aria-label="Sources">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Sources the coach used</h2>
              <ul className="mt-2 space-y-1 text-sm">
                {sources.map((s) => <li key={s.id}>{s.title} <span className="text-muted-foreground">· {s.minutes} min</span></li>)}
              </ul>
            </section>
            <p className="border border-dashed p-3 text-xs text-muted-foreground">Not allowed during an assessment. The coach is switched off for every test.</p>
          </aside>
        </div>
      )}
    </div>
  );
}
