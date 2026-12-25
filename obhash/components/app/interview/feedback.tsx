"use client";

// Feedback on one interview answer. Shared by the text, voice and video interviews.
import { useState } from "react";
import { CheckIcon, CircleIcon } from "lucide-react";
import { AssistantMarkdown } from "@/components/app/assistant-markdown";
import { Button } from "@/components/ui/button";
import { focusSoon } from "@/lib/focus-soon";
import { pointsMet } from "@/lib/interview/score";
import type { InterviewItem, SendResult } from "@/store/queries/interview";
import type { InterviewFeedback } from "@/store/types";

export const feedbackId = (n: number) => `interview-feedback-${n}`;

/** The feedback as one text, for a screen reader announcement */
export function feedbackAsText(f: InterviewFeedback): string {
  const list = (met: boolean) => f.points.filter((p) => p.met === met).map((p) => p.text).join(". ");
  return [`Practice feedback: ${f.score} of ${f.points.length} points covered.`, list(true) && `Covered: ${list(true)}.`, list(false) && `Missing: ${list(false)}.`, `Tip: ${f.tip}`].filter(Boolean).join(" ");
}

/** Points covered and missed, with the learner's own words and one tip. Shows a "Get feedback" button while it waits. */
export function AnswerFeedback({ item, onRetry }: { item: InterviewItem; onRetry: (n: number) => Promise<SendResult> }) {
  const { n, turn, given } = item;
  if (!turn) return <WaitingFeedback item={item} onRetry={onRetry} />;
  const quotes = given?.feedback?.points.map((p) => p.quote) ?? turn.quotes, tip = given?.feedback?.tip ?? turn.tip;
  return (
    <div id={feedbackId(n)} tabIndex={-1} className="outline-none">
      <p className="font-medium">{pointsMet(turn.met)} of {turn.points.length} points covered</p>
      <ul className="mt-2 space-y-1.5">
        {turn.points.map((text, i) => (
          <li key={text} className="flex gap-2">
            {turn.met[i] ? <CheckIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" /> : <CircleIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />}
            <span className="min-w-0">
              <span className="sr-only">{turn.met[i] ? "Covered: " : "Missing: "}</span>{text}
              {quotes?.[i] && <span className="block text-muted-foreground">You said: “{quotes[i]}”</span>}
            </span>
          </li>
        ))}
      </ul>
      {tip && <p className="mt-3"><strong className="font-medium">Tip:</strong> {tip}</p>}
    </div>
  );
}

function WaitingFeedback({ item: { n, given, busy }, onRetry }: { item: InterviewItem; onRetry: (n: number) => Promise<SendResult> }) {
  const [tried, setTried] = useState(false);
  async function retry() {
    setTried(true);
    // The button goes away when the feedback arrives, so focus moves to the feedback.
    if ((await onRetry(n)).status === "marked") focusSoon(feedbackId(n));
  }
  return (
    <div>
      <p className="font-medium">Feedback is waiting</p>
      <p className="mt-1 text-muted-foreground">The AI could not check this answer yet. We will try again a few times while this page is open. You can go on, or press “Get feedback” to try now. Your answer is only in this open page. If you reload or leave, you will need to answer again.</p>
      <Button size="sm" variant="outline" className="mt-2" disabled={busy} focusableWhenDisabled onClick={retry}>{busy ? "Checking your answer…" : "Get feedback"}</Button>
      <p role="status" className="mt-2 text-muted-foreground empty:hidden">{tried && !busy ? given?.error : ""}</p>
    </div>
  );
}

export const SAFE_REPLY_ID = "interview-safe-reply";

/** The fixed reply to an answer about something serious. Move focus here (SAFE_REPLY_ID) when it appears. */
export function SafeReply({ text }: { text: string }) {
  return (
    <section id={SAFE_REPLY_ID} tabIndex={-1} aria-label="Message for you" className="border border-primary bg-card p-4 text-sm outline-none">
      <AssistantMarkdown text={text} />
      <p className="mt-3 text-muted-foreground">This answer was not scored, saved or sent to an AI company.</p>
    </section>
  );
}
