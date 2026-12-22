"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MicIcon, SquareIcon } from "lucide-react";
import { DemoBadge, PageHeader } from "@/components/app/ui-bits";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { InterviewModes } from "@/components/app/interview-modes";
import { useLearnerStore } from "@/store/client/learner-store";
import { useInterview } from "@/store/queries";
import { MissingContent } from "@/components/app/test-being-prepared";
import { ShortcutHint, useScrollToLatest } from "@/components/app/compose";

interface Recognition {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void; stop: () => void;
}
type RecognitionCtor = new () => Recognition;

const LANGUAGES = [
  { label: "English", code: "en-US" },
  { label: "বাংলা", code: "bn-BD" },
  { label: "Hindi", code: "hi-IN" },
  { label: "Urdu", code: "ur-PK" },
];

interface Sent { question: string; answer: string; feedback: string; clarity: number; evidence: number; wpm: number }

export default function VoiceInterviewPage() {
  const { targetRoleId } = useLearnerStore();
  const interview = useInterview(targetRoleId ?? "");
  const [idx, setIdx] = useState(0);
  const [lang, setLang] = useState("en-US");
  const [supported, setSupported] = useState(true);
  const [listening, setListening] = useState(false);
  const [level, setLevel] = useState(0);
  const [transcript, setTranscript] = useState("");
  const [note, setNote] = useState("");
  const [sent, setSent] = useState<Sent[]>([]);
  const feedbackRef = useScrollToLatest<HTMLElement>(sent.filter(Boolean).length);
  const rec = useRef<Recognition | null>(null);
  const startedAt = useRef(0);

  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser capability check, runs once after mount
    setSupported(Boolean(w.SpeechRecognition ?? w.webkitSpeechRecognition));
    return () => rec.current?.stop();
  }, []);

  // Simulated input level while recording: the Web Speech API gives no audio level.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset the meter when recording stops
    if (!listening) { setLevel(0); return; }
    const t = setInterval(() => setLevel(20 + Math.round(Math.random() * 70)), 180);
    return () => clearInterval(t);
  }, [listening]);

  const questions = interview.data?.questions ?? [];
  const feedbacks = interview.data?.feedback ?? [];
  const done = questions.length > 0 && idx >= questions.length;
  const current = sent[idx];

  function start() {
    const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) return;
    setNote("");
    const r = new Ctor();
    r.lang = lang; r.continuous = true; r.interimResults = true;
    const base = transcript ? transcript.trim() + " " : "";
    r.onresult = (e) => {
      let text = "";
      for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript + " ";
      setTranscript(base + text.trim());
    };
    r.onerror = () => { setNote("The microphone could not be used. Type your answer instead."); setListening(false); };
    r.onend = () => setListening(false);
    rec.current = r;
    startedAt.current = Date.now();
    r.start();
    setListening(true);
  }
  function stop() { rec.current?.stop(); setListening(false); }

  function send() {
    const answer = transcript.trim();
    if (!answer) return;
    const words = answer.split(/\s+/).length;
    const seconds = Math.max(10, (Date.now() - startedAt.current) / 1000);
    const hasNumber = /\d/.test(answer);
    setSent((s) => {
      const next = [...s];
      next[idx] = {
        question: questions[idx], answer, feedback: feedbacks[idx] ?? "Good start.",
        clarity: Math.min(5, 2 + Math.floor(words / 15)), evidence: hasNumber ? 4 : Math.min(3, 1 + Math.floor(words / 30)),
        wpm: startedAt.current ? Math.min(180, Math.round((words / seconds) * 60)) : 0,
      };
      return next;
    });
  }
  function nextQuestion() { setIdx((i) => i + 1); setTranscript(""); setNote(""); startedAt.current = 0; }

  if (!interview.data) return <MissingContent roleId={targetRoleId} loading={interview.isLoading} what="the interview" />;

  return (
    <div className="w-full">
      <PageHeader
        eyebrow="Mock interview"
        title="Voice mock interview"
        intro="Answer out loud or type. Practice only: it is not part of your AI-free score."
        actions={<InterviewModes active="voice" />}
      />

      {!supported && (
        <div role="status" className="mb-4 border border-dashed p-3 text-sm">
          <p>This browser has no speech recognition, so answers are typed. The text interview works on any connection.</p>
        </div>
      )}

      <div aria-live="polite" aria-atomic="true">{interview.isLoading && <p className="text-sm text-muted-foreground">Loading questions</p>}</div>

      {done ? (
        <section className="border bg-card p-5" aria-live="polite">
          <h2 className="font-heading text-xl font-semibold">Interview finished</h2>
          <p className="mt-1 text-sm text-muted-foreground">You answered {sent.filter(Boolean).length} of {questions.length} questions.</p>
          <ul className="mt-4 divide-y border">
            {sent.map((s, i) => s && (
              <li key={i} className="p-3 text-sm">
                <p className="font-medium">{s.question}</p>
                <p className="mt-1 text-muted-foreground">{s.feedback}</p>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={() => { setIdx(0); setSent([]); setTranscript(""); }}>Practice again</Button>
            <Button variant="outline" nativeButton={false} render={<Link href="/path" />}>Back to learning path</Button>
          </div>
        </section>
      ) : questions.length > 0 && (
        <div className="grid gap-4">
          <section className="border bg-card p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Question {idx + 1} of {questions.length}</p>
              <DemoBadge>Demo, scripted questions</DemoBadge>
            </div>
            <h2 className="mt-2 font-heading text-lg font-semibold">{questions[idx]}</h2>

            <div className="mt-4 flex flex-wrap items-end gap-3">
              <div className="grid gap-1.5">
                <Label htmlFor="vi-lang">Language</Label>
                <select
                  id="vi-lang" value={lang} onChange={(e) => setLang(e.target.value)} disabled={listening}
                  className="h-9 border border-input bg-background px-2 text-sm focus-visible:outline-2 focus-visible:outline-ring"
                >
                  {LANGUAGES.map((l) => <option key={l.code} value={l.code} lang={l.code === "bn-BD" ? "bn" : undefined}>{l.label}</option>)}
                </select>
              </div>
              {supported && (
                listening
                  ? <Button variant="destructive" onClick={stop}><SquareIcon /> Stop</Button>
                  : <Button onClick={start} disabled={Boolean(current)}><MicIcon /> Record answer</Button>
              )}
              <div className="flex min-w-32 flex-1 items-center gap-2 text-xs text-muted-foreground" aria-live="polite">
                <div className="h-2 flex-1 bg-muted" role="meter" aria-label="Input level" aria-valuemin={0} aria-valuemax={100} aria-valuenow={level}>
                  <div className="h-full bg-primary transition-all" style={{ width: `${level}%` }} />
                </div>
                <span>{listening ? "Listening" : "Not recording"}</span>
              </div>
            </div>
            {note && <p role="alert" className="mt-2 text-sm text-destructive">{note}</p>}

            <div className="mt-4 grid gap-1.5">
              <Label htmlFor="vi-answer">Your answer {supported ? "(edit the transcript before sending)" : "(type it here)"}</Label>
              <Textarea
                id="vi-answer" lang={lang} rows={5} value={current ? current.answer : transcript} disabled={Boolean(current)}
                onChange={(e) => setTranscript(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && !listening) { e.preventDefault(); send(); } }} aria-keyshortcuts="Control+Enter Meta+Enter" placeholder="Your words appear here"
              />
            </div>
            {!current && (
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <Button onClick={send} disabled={!transcript.trim() || listening}>Send answer</Button>
                <ShortcutHint />
              </div>
            )}
          </section>

          {current && (
            <section ref={feedbackRef} className="scroll-mb-6 border bg-card p-5" aria-live="polite">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-heading font-semibold">Mentor feedback, answer {idx + 1}</h3>
                <DemoBadge>Demo, from the script</DemoBadge>
              </div>
              <p className="mt-2 text-sm">{current.feedback}</p>
              <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
                <div className="border p-2"><dt className="text-xs text-muted-foreground">Clarity</dt><dd className="font-medium">{current.clarity} / 5</dd></div>
                <div className="border p-2"><dt className="text-xs text-muted-foreground">Evidence</dt><dd className="font-medium">{current.evidence} / 5</dd></div>
                <div className="border p-2"><dt className="text-xs text-muted-foreground">Pace</dt><dd className="font-medium">{current.wpm ? `${current.wpm} wpm` : "Typed"}</dd></div>
              </dl>
              <div className="mt-4">
                <Button onClick={nextQuestion}>{idx + 1 >= questions.length ? "Finish" : "Next question"}</Button>
              </div>
            </section>
          )}
        </div>
      )}
      <p className="mt-4 text-xs text-muted-foreground">Weak connection? Use the text interview instead. Speech is handled by your browser.</p>
    </div>
  );
}
