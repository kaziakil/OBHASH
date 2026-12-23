"use client";

import { itemMotion, motion, Presence } from "@/components/app/motion";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { sendOnCtrlEnter, ShortcutHint, useFocusOnChange, useScrollToLatest } from "@/components/app/compose";
import { DemoBadge, PageHeader, Stat } from "@/components/app/ui-bits";
import { Button, buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { InterviewModes } from "@/components/app/interview-modes";
import { useLearnerStore } from "@/store/client/learner-store";
import { MissingContent } from "@/components/app/test-being-prepared";
import { useInterview } from "@/store/queries";

interface Rubric { relevance: number; structure: number; evidence: number }
interface Turn { answer: string; rubric: Rubric }

const clamp = (n: number) => Math.max(1, Math.min(5, Math.round(n)));

// Simple word-count rubric for the demo. Stage 2 scores against a stored rubric with an LLM.
function scoreAnswer(text: string): Rubric {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const sentences = text.split(/[.!?]+/).filter((s) => s.trim()).length;
  const connectors = (text.match(/\b(first|then|because|so|finally|next|therefore|result)\b/gi) ?? []).length;
  const numbers = (text.match(/\d+/g) ?? []).length;
  const examples = (text.match(/\b(for example|for instance|such as|when i)\b/gi) ?? []).length;
  return {
    relevance: clamp(words.length / 10),
    structure: clamp(1 + Math.min(2, sentences - 1) + Math.min(2, connectors)),
    evidence: clamp(1 + Math.min(2, numbers) + Math.min(2, examples * 2)),
  };
}
const turnTotal = (r: Rubric) => Math.round((r.relevance + r.structure + r.evidence) / 3);

export default function InterviewPage() {
  const { targetRoleId } = useLearnerStore();
  const script = useInterview(targetRoleId ?? "");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const input = useRef<HTMLTextAreaElement>(null);
  const bottom = useScrollToLatest<HTMLDivElement>(turns.length, input);
  /** How many answers have had their feedback read out. Trails turns, because moving focus to the next answer box cuts speech off. */
  const [spoken, setSpoken] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setSpoken(turns.length), 800);
    return () => clearTimeout(t);
  }, [turns.length]);

  // The answer box is gone after the last answer, and the button is gone after "Try again".
  const finished = turns.length > 0 && turns.length >= (script.data?.questions.length ?? Infinity);
  const summary = useFocusOnChange<HTMLHeadingElement>(String(finished));

  if (!script.data) return <MissingContent roleId={targetRoleId} loading={script.isLoading} what="the interview" />;
  const { questions, feedback } = script.data;
  const done = finished;
  const last = turns.at(-1);

  const submit = () => {
    if (!draft.trim()) return;
    setTurns((t) => [...t, { answer: draft, rubric: scoreAnswer(draft) }]);
    setDraft("");
  };

  const total = turns.reduce((n, t) => n + turnTotal(t.rubric), 0);
  const comm = turns.length
    ? Math.round((turns.reduce((n, t) => n + t.rubric.relevance + t.rubric.structure, 0) / (turns.length * 10)) * 100)
    : 0;

  return (
    <div className="w-full">
      <PageHeader
        eyebrow="Mock interview"
        title="Text mock interview"
        intro="Practice only. It does not count toward your AI-free score."
        actions={<div className="flex flex-wrap items-center gap-2"><InterviewModes active="text" /><DemoBadge>Demo: scripted agents</DemoBadge></div>}
      />

      {/* Reads out only what is new after an answer: the feedback and the next question. */}
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {last && spoken === turns.length && (
          <p key={turns.length}>
            Mentor: {feedback[turns.length - 1]} Relevance {last.rubric.relevance} of 5, structure {last.rubric.structure} of 5, evidence {last.rubric.evidence} of 5.{" "}
            {done ? `Interview finished. Rubric score ${total} of ${questions.length * 5}.` : `Next question: ${questions[turns.length]}`}
          </p>
        )}
      </div>
      <ol className="space-y-4">
        <Presence>
        {turns.map((t, i) => (
          <motion.li key={i} {...itemMotion} className="space-y-2">
            <Bubble who="Recruiter">{questions[i]}</Bubble>
            <Bubble who="You" align="right">{t.answer}</Bubble>
            <Bubble who="Mentor">
              <p>{feedback[i]}</p>
              <p className="mt-2 flex flex-wrap gap-1.5">
                {(["relevance", "structure", "evidence"] as const).map((k) => (
                  <span key={k} className="border bg-background px-2 py-0.5 text-xs capitalize">{k} {t.rubric[k]}/5</span>
                ))}
              </p>
            </Bubble>
          </motion.li>
        ))}
        </Presence>
        {!done && (
          <li><Bubble who="Recruiter">{questions[turns.length]}</Bubble></li>
        )}
      </ol>

      {!done ? (
        <div ref={bottom} className="mt-4 scroll-mb-6">
          <label htmlFor="answer" className="text-sm font-medium">Your answer (question {turns.length + 1} of {questions.length})</label>
          <Textarea ref={input} id="answer" rows={5} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={sendOnCtrlEnter(submit)} aria-keyshortcuts="Control+Enter Meta+Enter" className="mt-1" placeholder="Answer as you would in the interview. Aim for 3 to 5 sentences." />
          <div className="mt-2 flex flex-wrap items-center gap-3"><Button onClick={submit} disabled={!draft.trim()}>Send answer</Button><ShortcutHint /></div>
        </div>
      ) : (
        <section ref={bottom as React.RefObject<HTMLElement | null>} className="mt-6 space-y-4 border bg-card p-5" aria-labelledby="sum-h">
          <h2 ref={summary} tabIndex={-1} id="sum-h" className="font-heading text-xl font-semibold outline-none">Interview summary</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Stat label="Rubric score" value={`${total} / ${questions.length * 5}`} note="average of relevance, structure and evidence per answer" />
            <Stat label="Communication sub-score" value={`${comm}%`} note="relevance and structure, practice only" />
          </div>
          <p className="text-xs text-muted-foreground">Practice only: this does not count toward your AI-free score.</p>
          <div className="flex flex-wrap gap-2">
            <Link href="/path" className={buttonVariants()}>Back to my path</Link>
            <Link href="/dashboard" className={buttonVariants({ variant: "outline" })}>Dashboard</Link>
            <Button variant="ghost" onClick={() => { setTurns([]); setDraft(""); requestAnimationFrame(() => input.current?.focus()); }}>Try again</Button>
          </div>
        </section>
      )}
    </div>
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
