"use client";

import { useEffect, useRef, useState } from "react";
import { sendOnCtrlEnter, ShortcutHint, useFocusOnChange, useScrollToLatest } from "@/components/app/compose";
import { AnswerFeedback, feedbackAsText, SafeReply, SAFE_REPLY_ID } from "@/components/app/interview/feedback";
import { InterviewStart } from "@/components/app/interview/start";
import { InterviewSummary } from "@/components/app/interview/summary";
import { InterviewModes } from "@/components/app/interview-modes";
import { itemMotion, motion, Presence } from "@/components/app/motion";
import { PAGE_TITLE_ID, PageHeader } from "@/components/app/ui-bits";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { focusSoon } from "@/lib/focus-soon";
import { MAX_ANSWER } from "@/lib/interview/shared";
import { useLearnerStore } from "@/store/client/learner-store";
import { useInterviewRun, type InterviewRun } from "@/store/queries";

export default function InterviewPage() {
  const { targetRoleId } = useLearnerStore();
  const run = useInterviewRun(targetRoleId, "text");
  return (
    <div className="w-full">
      <PageHeader
        eyebrow="Mock interview"
        title="Text mock interview"
        intro="Practice only. It does not count toward your AI-free score."
        actions={<InterviewModes active="text" />}
      />
      {run.session
        ? <Conversation key={run.session.id} run={run} />
        : <InterviewStart run={run} roleId={targetRoleId} mode="text" />}
    </div>
  );
}

function Conversation({ run }: { run: InterviewRun }) {
  const { items, current, finished } = run;
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [safeReply, setSafeReply] = useState("");
  /** Read out after focus has moved to the next answer box, because moving focus cuts speech off */
  const [said, setSaid] = useState("");
  const input = useRef<HTMLTextAreaElement>(null);
  const answered = items.filter((i) => i.turn || i.given);
  const bottom = useScrollToLatest<HTMLDivElement>(answered.length, input);
  const summary = useFocusOnChange<HTMLHeadingElement>(String(finished));
  // The start button is gone, so focus moves to the first answer box.
  useEffect(() => { input.current?.focus(); }, []);

  async function submit() {
    const text = draft.trim();
    if (!current || !text || current.busy) return;
    setError(""); setSafeReply("");
    const next = items.find((i) => i.n !== current.n && !i.turn && !i.given);
    const r = await run.send(current.n, text);
    if (r.status === "failed") return setError(r.message);
    setDraft("");
    if (r.status === "concern") {
      setSafeReply(r.reply);
      return focusSoon(SAFE_REPLY_ID);
    }
    const result = r.status === "waiting" ? "Feedback is waiting. You can go on." : r.feedback ? feedbackAsText(r.feedback) : "This answer was already marked.";
    setTimeout(() => setSaid(`${result} ${next ? `Next question: ${next.prompt}` : "That was the last question."}`), 800);
  }

  return (
    <>
      {/* Reads out only what is new after an answer: the feedback and the next question. */}
      <div aria-live="polite" aria-atomic="true" className="sr-only"><p key={answered.length}>{said}</p></div>
      <ol className="space-y-4">
        <Presence>
          {answered.map((i) => (
            <motion.li key={i.n} {...itemMotion} className="space-y-2">
              <Bubble who="Recruiter">{i.prompt}</Bubble>
              <Bubble who="You" align="right">
                {i.given ? <p className="whitespace-pre-wrap break-words">{i.given.text}</p> : <p className="text-muted-foreground">You answered this before. We do not save answers.</p>}
              </Bubble>
              <Bubble who="Practice feedback"><AnswerFeedback item={i} onRetry={run.retry} /></Bubble>
            </motion.li>
          ))}
        </Presence>
        {current && <li id="question-now"><Bubble who="Recruiter">{current.prompt}</Bubble></li>}
      </ol>

      {safeReply && <div className="mt-4"><SafeReply text={safeReply} /></div>}

      {current ? (
        <div ref={bottom} className="mt-4 scroll-mb-6">
          <label htmlFor="answer" className="text-sm font-medium">Your answer (question {current.n + 1} of {items.length})</label>
          <Textarea ref={input} id="answer" rows={5} maxLength={MAX_ANSWER} value={draft} readOnly={current.busy} onChange={(e) => setDraft(e.target.value)} onKeyDown={sendOnCtrlEnter(submit)}
            aria-describedby="question-now answer-size" aria-keyshortcuts="Control+Enter Meta+Enter" className="mt-1" placeholder="Answer as you would in the interview. Aim for 3 to 5 sentences." />
          <p id="answer-size" className="mt-1 text-xs text-muted-foreground">{draft.length.toLocaleString("en")} of {MAX_ANSWER.toLocaleString("en")} characters</p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <Button onClick={submit} disabled={!draft.trim() || current.busy} focusableWhenDisabled>{current.busy ? "Checking your answer…" : "Send answer"}</Button>
            <ShortcutHint />
          </div>
          <p role="status" className="sr-only">{current.busy ? "Checking your answer" : ""}</p>
          {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
        </div>
      ) : (
        <div ref={bottom}><InterviewSummary run={run} headingRef={summary} onAgain={() => { run.leave(); focusSoon(PAGE_TITLE_ID); }} /></div>
      )}
    </>
  );
}

function Bubble({ who, align, children }: { who: string; align?: "right"; children: React.ReactNode }) {
  return (
    <div className={align === "right" ? "ml-8 sm:ml-16" : "mr-8 sm:mr-16"}>
      <div className="mb-0.5 text-xs font-medium text-muted-foreground">{who}</div>
      <div className={`border p-3 text-sm ${align === "right" ? "bg-primary/10" : "bg-card"}`}>{children}</div>
    </div>
  );
}
