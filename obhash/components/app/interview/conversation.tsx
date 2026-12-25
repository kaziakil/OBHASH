"use client";

// The questions, answers and feedback of one interview, and the box to answer in. Shared by the text, voice and video interviews.
import { useEffect, useRef, useState } from "react";
import { sendOnCtrlEnter, ShortcutHint, useFocusOnChange, useScrollToLatest } from "@/components/app/compose";
import { deliveryAsText, DeliveryFacts, DeliverySummary } from "@/components/app/interview/delivery";
import { AnswerFeedback, feedbackAsText, SafeReply, SAFE_REPLY_ID } from "@/components/app/interview/feedback";
import { DeleteSaved } from "@/components/app/interview/saved-answers";
import { InterviewSummary } from "@/components/app/interview/summary";
import { itemMotion, motion, Presence } from "@/components/app/motion";
import { PAGE_TITLE_ID } from "@/components/app/ui-bits";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { focusSoon } from "@/lib/focus-soon";
import { langOf } from "@/lib/utils";
import { MAX_ANSWER } from "@/lib/interview/shared";
import type { InterviewRun } from "@/store/queries";
import type { InterviewDelivery } from "@/store/types";

export const ANSWER_ID = "answer";
const QUESTION_ID = "question-now";
/** The heading in summary.tsx */
const SUMMARY_ID = "sum-h";

/** The answer being written. The voice and video interviews fill it from speech. */
export interface AnswerDraft {
  text: string;
  setText: (text: string) => void;
  /** After it was sent: also forgets the recording */
  clear: () => void;
  /** Recording now, so it can't be edited or sent */
  locked?: boolean;
  /** How it was spoken. Undefined when typed */
  delivery?: InterviewDelivery;
}

export function InterviewConversation({ run, draft, placeholder, children, underAnswer, focusQuestion = false }: {
  run: InterviewRun; draft: AnswerDraft; placeholder: string;
  /** Controls between the question and the answer box, such as "Record answer" */
  children?: React.ReactNode;
  /** Extra content under a sent answer, such as its recording */
  underAnswer?: (n: number) => React.ReactNode;
  /** Move focus to each new question instead of the answer box, so a phone does not open its keyboard */
  focusQuestion?: boolean;
}) {
  const { items, current, finished } = run;
  const [error, setError] = useState("");
  const [safeReply, setSafeReply] = useState("");
  /** Read out after focus has moved to the next answer box, because moving focus cuts speech off */
  const [said, setSaid] = useState("");
  const input = useRef<HTMLTextAreaElement>(null);
  const answered = items.filter((i) => i.turn || i.given);
  const bottom = useScrollToLatest<HTMLDivElement>(answered.length, focusQuestion ? undefined : input);
  const summary = useFocusOnChange<HTMLHeadingElement>(String(finished));
  // Counted as it is sent. The box takes more than the limit, so a long text is never cut without a word.
  const size = draft.text.trim().length, tooLong = size > MAX_ANSWER;
  const blocked = !draft.text.trim() || tooLong || Boolean(draft.locked) || Boolean(current?.busy);
  // The start button is gone, so focus moves to the first question or answer box, or to the summary of a finished interview.
  const first = useRef(finished ? SUMMARY_ID : focusQuestion ? QUESTION_ID : ANSWER_ID);
  useEffect(() => focusSoon(first.current), []);

  async function submit() {
    if (!current || blocked) return;
    const { delivery } = draft;
    setError(""); setSafeReply("");
    const next = items.find((i) => i.n !== current.n && !i.turn && !i.given);
    const r = await run.send(current.n, draft.text.trim(), delivery);
    if (r.status === "failed") return setError(r.message);
    draft.clear();
    if (r.status === "concern") {
      setSafeReply(r.reply);
      return focusSoon(SAFE_REPLY_ID);
    }
    const result = r.status === "waiting" ? "Feedback is waiting. You can go on." : r.feedback ? feedbackAsText(r.feedback) : "This answer was already marked.";
    if (focusQuestion && next) focusSoon(QUESTION_ID);
    setTimeout(() => setSaid(`${result} ${delivery ? deliveryAsText(delivery) : ""} ${next ? `Next question: ${next.prompt}` : "That was the last question."}`), 800);
  }

  return (
    <>
      {/* Reads out only what is new after an answer: the feedback and the next question. */}
      <div aria-live="polite" aria-atomic="true" className="sr-only"><p key={answered.length}>{said}</p></div>
      <ol className="space-y-4">
        <Presence>
          {answered.map((i) => {
            const words = i.given?.text ?? i.turn?.answer;
            return (
            <motion.li key={i.n} {...itemMotion} className="space-y-2">
              <Bubble who="Recruiter">{i.prompt}</Bubble>
              <Bubble who="You" align="right">
                {words ? <p lang={langOf(words)} className="whitespace-pre-wrap break-words">{words}</p> : <p className="text-muted-foreground">You answered this before. The answer is not saved.</p>}
                <DeliveryFacts delivery={i.turn?.delivery ?? i.given?.delivery} />
                {underAnswer?.(i.n)}
              </Bubble>
              <Bubble who="Practice feedback"><AnswerFeedback item={i} onRetry={run.retry} /></Bubble>
            </motion.li>
            );
          })}
        </Presence>
        {current && <li id={QUESTION_ID} tabIndex={-1} className="outline-none"><Bubble who="Recruiter">{current.prompt}</Bubble></li>}
      </ol>

      {safeReply && <div className="mt-4"><SafeReply text={safeReply} /></div>}

      {current ? (
        <div ref={bottom} className="mt-4 scroll-mb-6">
          {children}
          <label htmlFor={ANSWER_ID} className="text-sm font-medium">Your answer (question {current.n + 1} of {items.length})</label>
          <Textarea ref={input} id={ANSWER_ID} rows={5} value={draft.text} readOnly={current.busy || draft.locked} onChange={(e) => draft.setText(e.target.value)} onKeyDown={sendOnCtrlEnter(submit)}
            aria-invalid={tooLong || undefined} aria-describedby={`${QUESTION_ID} answer-size`} aria-keyshortcuts="Control+Enter Meta+Enter" className="mt-1" placeholder={placeholder} />
          <p id="answer-size" className={`mt-1 text-xs ${tooLong ? "font-medium text-destructive" : "text-muted-foreground"}`}>{size.toLocaleString("en")} of {MAX_ANSWER.toLocaleString("en")} characters{tooLong && `, ${(size - MAX_ANSWER).toLocaleString("en")} too many`}</p>
          <p role="alert" className="text-sm text-destructive empty:hidden">{tooLong && !draft.locked ? "Your answer is too long. Make it shorter to send it." : ""}</p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <Button onClick={submit} disabled={blocked} focusableWhenDisabled>{current.busy ? "Checking your answer…" : "Send answer"}</Button>
            <ShortcutHint />
          </div>
          <p role="status" className="sr-only">{current.busy ? "Checking your answer" : ""}</p>
          {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
        </div>
      ) : (
        <div ref={bottom}><InterviewSummary run={run} headingRef={summary} onAgain={() => { run.leave(); focusSoon(PAGE_TITLE_ID); }}><DeliverySummary items={items} /></InterviewSummary></div>
      )}
      <DeleteSaved run={run} />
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
