"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { AssistantMarkdown } from "@/components/app/assistant-markdown";
import { sendOnCtrlEnter, ShortcutHint, useScrollToLatest } from "@/components/app/compose";
import { itemMotion, motion, Presence } from "@/components/app/motion";
import { PageHeader } from "@/components/app/ui-bits";
import { CoachSide } from "@/components/coach/coach-side";
import { LessonText } from "@/components/path/lesson-text";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MAX_MESSAGES, MAX_TEXT, TRY_WORDS, type Ask } from "@/lib/coach/level";
import { textOf, type CoachMessage } from "@/lib/coach/message";
import { cn, langOf } from "@/lib/utils";
import type { AssistLevel, CoachTask } from "@/store/types";

const levelName: Record<AssistLevel, string> = { question: "Question", hint: "Hint", explain: "Explanation" };

/** Our own errors arrive as JSON. Anything else is a lost connection or a reply that stopped halfway. */
function errorText(message: string, partial: boolean): string {
  try {
    const { error } = JSON.parse(message) as { error?: unknown };
    if (typeof error === "string") return error;
  } catch { /* not one of ours */ }
  return partial ? "The reply stopped early." : "We couldn't reach the coach. Check your connection.";
}

const transport = (lessonId: string) => new DefaultChatTransport<CoachMessage>({
  api: "/api/coach",
  // Only the last few messages. The server decides the level and counts the tries itself.
  prepareSendMessagesRequest: ({ messages }) => {
    const info = messages.findLast((m) => m.role === "user")?.metadata;
    return { body: {
      lessonId, ask: info?.kind === "ask" ? info.ask : "answer",
      messages: messages.map((m) => ({ role: m.role, text: textOf(m).slice(0, MAX_TEXT) })).filter((m) => m.text.trim()).slice(-MAX_MESSAGES),
    } };
  },
});

/** One practice task with the coach. Nothing said here is kept: leaving the page clears it. */
export function CoachChat({ task, onFailed }: { task: CoachTask; onFailed: () => void }) {
  const [connection] = useState(() => transport(task.id));
  const { messages, sendMessage, regenerate, status, stop, error } = useChat<CoachMessage>({ id: `coach-${task.id}`, transport: connection, onError: onFailed });
  const [draft, setDraft] = useState("");
  const input = useRef<HTMLTextAreaElement>(null);
  const busy = status === "submitted" || status === "streaming";
  const composer = useScrollToLatest<HTMLDivElement>(messages.length + (busy ? 0 : 1), input);
  useEffect(() => () => { void stop(); }, [stop]);

  const newest = messages.findLast((m) => m.metadata?.kind === "coach")?.metadata;
  const usage = newest?.kind === "coach" ? newest.usage : task.usage;
  const canExplain = usage.tries > 0;
  const last = messages.at(-1);
  const partial = last?.role === "assistant" && !!textOf(last);

  const ask = (kind: Ask, text: string) => {
    if (busy || !text) return;
    if (kind === "answer") setDraft("");
    void sendMessage({ text, metadata: { kind: "ask", ask: kind } });
  };
  const send = () => ask("answer", draft.trim());

  return (
    <div>
      <PageHeader eyebrow="Coach · practice task" title={task.title} actions={<><Link href="/path" className={buttonVariants({ variant: "outline" })}>Back to my path</Link><Link href="/coach" className={buttonVariants({ variant: "outline" })}>Other tasks</Link></>} />
      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        <div className="min-w-0 space-y-4">
          <section className="border bg-card p-4" aria-labelledby="coach-task">
            <h2 id="coach-task" className="text-sm font-semibold">Your task</h2>
            <div className="mt-2 max-w-prose space-y-3 text-sm leading-relaxed"><LessonText text={task.practice} /></div>
          </section>

          <section className="flex flex-col border bg-card" aria-label="Coach conversation">
            <ol className="flex flex-col gap-3 p-4">
              <Bubble label={levelName.question}><LessonText text={task.question} /></Bubble>
              <Presence>
                {messages.map((m) => {
                  const text = textOf(m), info = m.metadata;
                  if (!text) return null;
                  if (m.role === "user") return <Bubble key={m.id} mine><p lang={langOf(text)} className="whitespace-pre-wrap break-words">{text}</p></Bubble>;
                  return (
                    <Bubble key={m.id} label={info?.kind === "coach" ? levelName[info.level] : undefined} prepared={info?.kind === "coach" && info.prepared}>
                      {info?.kind === "safe" ? <AssistantMarkdown text={text} /> : <LessonText text={text} />}
                    </Bubble>
                  );
                })}
              </Presence>
              {busy && !partial && <li className="text-sm text-muted-foreground">The coach is writing…</li>}
            </ol>
            {/* Read out once, when the reply is complete */}
            <p role="status" lang={busy ? undefined : langOf(last ? textOf(last) : "")} className="sr-only">{busy ? "The coach is writing." : !error && partial ? `Coach: ${textOf(last)}` : ""}</p>
            {!busy && !error && last?.metadata?.kind === "coach" && last.metadata.prepared && last.metadata.level === "question" && !!usage.left && (
              <p className="mx-4 mb-4 text-sm"><button type="button" onClick={() => void regenerate()} className="text-primary underline underline-offset-2">Send my answer to the AI again</button></p>
            )}
            {error && (
              <p role="alert" className="mx-4 mb-4 border border-destructive/40 p-3 text-sm">
                {errorText(error.message, partial)}{" "}
                <button type="button" onClick={() => void regenerate()} className="text-primary underline underline-offset-2">Try again</button>
              </p>
            )}

            <div ref={composer} className="scroll-mb-6 border-t p-3">
              <Label htmlFor="msg" className="mb-2">Your answer</Label>
              <Textarea ref={input} id="msg" rows={4} maxLength={MAX_TEXT} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={sendOnCtrlEnter(send)} aria-keyshortcuts="Control+Enter Meta+Enter" aria-describedby="msg-help" placeholder="Write in your own words. A first try is enough." />
              <div className="mt-2 flex flex-wrap gap-2">
                <Button variant="outline" disabled={busy} focusableWhenDisabled onClick={() => ask("hint", "Give me a hint.")}>Give me a hint</Button>
                <Button variant="outline" disabled={busy || !canExplain} focusableWhenDisabled={busy} aria-describedby={canExplain ? undefined : "msg-help"} onClick={() => ask("explain", "Explain it to me.")}>Explain it</Button>
                <span className="ml-auto flex items-center gap-3"><span className="hidden sm:inline"><ShortcutHint /></span><Button onClick={send} disabled={busy || !draft.trim()} focusableWhenDisabled={busy}>Send</Button></span>
              </div>
              <p id="msg-help" className="mt-2 text-xs text-muted-foreground">
                {canExplain ? "Leave out private details, such as phone numbers." : `Try an answer first: "Explain it" opens after an answer of ${TRY_WORDS} words or more. Leave out private details.`}
              </p>
            </div>
          </section>
          {canExplain && <p className="text-sm">Finished the task? <Link href="/path" className="text-primary underline underline-offset-2">Finish it on your learning path</Link>.</p>}
        </div>
        <CoachSide usage={usage} links={task.links} />
      </div>
    </div>
  );
}

function Bubble({ mine, label, prepared, children }: { mine?: boolean; label?: string; prepared?: boolean; children: React.ReactNode }) {
  return (
    <motion.li {...itemMotion} className={cn("max-w-[90%] space-y-2 border p-3 text-sm leading-relaxed sm:max-w-[80%]", mine ? "self-end bg-muted" : "self-start bg-background")}>
      <p className={mine || !label ? "sr-only" : "flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary"}>
        {mine ? "You:" : <><span className="sr-only">Coach: </span>{label}</>}
        {prepared && <Badge variant="secondary" className="normal-case tracking-normal">Prepared answer</Badge>}
      </p>
      {children}
    </motion.li>
  );
}
