"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { CameraIcon, CameraOffIcon, CircleIcon, RotateCcwIcon, SquareIcon, Check } from "lucide-react";
import { DemoBadge, PageHeader } from "@/components/app/ui-bits";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ShortcutHint, useFocusOnChange, useScrollToLatest } from "@/components/app/compose";
import { InterviewModes } from "@/components/app/interview-modes";
import { cn } from "@/lib/utils";
import { useLearnerStore } from "@/store/client/learner-store";
import { MissingContent } from "@/components/app/test-being-prepared";
import { useInterview } from "@/store/queries";

interface Recognition {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void; stop: () => void;
}
type RecognitionCtor = new () => Recognition;

const MAX_SECONDS = 120;
const FILLERS = /\b(um+|uh+|erm|like|you know|basically|actually)\b/gi;

interface Answer {
  question: string; transcript: string; feedback: string; videoUrl: string | null;
  seconds: number; wpm: number; fillers: number; clarity: number; evidence: number;
}

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

function score(text: string, seconds: number) {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const sentences = text.split(/[.!?]+/).filter((x) => x.trim()).length;
  return {
    wpm: seconds >= 5 ? Math.min(220, Math.round((words / seconds) * 60)) : 0,
    fillers: (text.match(FILLERS) ?? []).length,
    clarity: Math.max(1, Math.min(5, 1 + Math.floor(words / 12) + (sentences >= 2 ? 1 : 0))),
    evidence: Math.max(1, Math.min(5, 1 + ((text.match(/\d+/g) ?? []).length ? 2 : 0) + (/\b(for example|when i|result)\b/i.test(text) ? 2 : 0))),
  };
}

export default function VideoInterviewPage() {
  const { targetRoleId } = useLearnerStore();
  const interview = useInterview(targetRoleId ?? "");
  const questions = interview.data?.questions ?? [];
  const feedbacks = interview.data?.feedback ?? [];

  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [camOn, setCamOn] = useState(false);
  const [camError, setCamError] = useState("");
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [level, setLevel] = useState(0);
  const [transcript, setTranscript] = useState("");
  const [take, setTake] = useState<{ url: string; seconds: number } | null>(null);
  const [speech, setSpeech] = useState(false);

  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const rec = useRef<Recognition | null>(null);
  const audio = useRef<{ ctx: AudioContext; raf: number } | null>(null);
  const startedAt = useRef(0);
  const urls = useRef<string[]>([]);
  const input = useRef<HTMLTextAreaElement>(null);
  const answered = answers.filter(Boolean).length;
  const bottom = useScrollToLatest<HTMLDivElement>(answered);

  const current = answers[idx];
  // Each step replaces the last one, so focus moves to the heading of the new step.
  const heading = useFocusOnChange<HTMLHeadingElement>(`${idx}-${Boolean(current)}`);
  const done = questions.length > 0 && idx >= questions.length;
  // Read out by screen readers. Changes only at key moments; the visible clock is not read out every second.
  const recordingStatus = recording
    ? elapsed >= MAX_SECONDS - 15 ? "15 seconds left." : `Recording started. It stops by itself after ${MAX_SECONDS / 60} minutes.`
    : take && !current ? "Recording stopped." : "";

  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser capability check, once after mount
    setSpeech(Boolean(w.SpeechRecognition ?? w.webkitSpeechRecognition));
  }, []);

  const stopCamera = useCallback(() => {
    rec.current?.stop();
    if (recorder.current?.state === "recording") recorder.current.stop();
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    if (audio.current) { cancelAnimationFrame(audio.current.raf); audio.current.ctx.close(); audio.current = null; }
    setCamOn(false); setRecording(false); setLevel(0);
  }, []);

  // Release the camera and every local recording when leaving the page.
  useEffect(() => () => { stopCamera(); urls.current.forEach((u) => URL.revokeObjectURL(u)); }, [stopCamera]);

  // Recording timer with a hard stop at MAX_SECONDS.
  useEffect(() => {
    if (!recording) return;
    const t = setInterval(() => {
      const s = (Date.now() - startedAt.current) / 1000;
      setElapsed(s);
      if (s >= MAX_SECONDS) stopRecording();
    }, 250);
    return () => clearInterval(t);
  }, [recording]);

  async function startCamera() {
    setCamError("");
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720, facingMode: "user" }, audio: true });
      stream.current = s;
      if (video.current) { video.current.srcObject = s; video.current.muted = true; await video.current.play().catch(() => {}); }
      // Real microphone level from the audio track.
      const ctx = new AudioContext();
      const an = ctx.createAnalyser(); an.fftSize = 256;
      ctx.createMediaStreamSource(s).connect(an);
      const buf = new Uint8Array(an.frequencyBinCount);
      const tick = () => {
        an.getByteFrequencyData(buf);
        setLevel(Math.min(100, Math.round((buf.reduce((a, b) => a + b, 0) / buf.length) * 1.6)));
        if (audio.current) audio.current.raf = requestAnimationFrame(tick);
      };
      audio.current = { ctx, raf: requestAnimationFrame(tick) };
      setCamOn(true);
    } catch {
      setCamError("The camera or microphone could not be opened. Allow access in the browser, or type your answer below.");
    }
  }

  function startRecording() {
    if (!stream.current) return;
    setTake(null); setTranscript(""); chunks.current = [];
    const r = new MediaRecorder(stream.current);
    r.ondataavailable = (e) => { if (e.data.size) chunks.current.push(e.data); };
    r.onstop = () => {
      const url = URL.createObjectURL(new Blob(chunks.current, { type: r.mimeType || "video/webm" }));
      urls.current.push(url);
      setTake({ url, seconds: (Date.now() - startedAt.current) / 1000 });
    };
    recorder.current = r;
    startedAt.current = Date.now();
    setElapsed(0);
    r.start();

    const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (Ctor) {
      const sr = new Ctor();
      sr.lang = "en-US"; sr.continuous = true; sr.interimResults = true;
      sr.onresult = (e) => {
        let text = "";
        for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript + " ";
        setTranscript(text.trim());
      };
      sr.onerror = () => {};
      sr.onend = () => {};
      rec.current = sr;
      sr.start();
    }
    setRecording(true);
  }

  function stopRecording() {
    rec.current?.stop();
    if (recorder.current?.state === "recording") recorder.current.stop();
    setRecording(false);
    requestAnimationFrame(() => input.current?.focus({ preventScroll: true }));
  }

  function send() {
    const text = transcript.trim();
    if (!text || recording) return;
    const seconds = take?.seconds ?? 0;
    setAnswers((a) => {
      const next = [...a];
      next[idx] = { question: questions[idx], transcript: text, feedback: feedbacks[idx] ?? "Good start.", videoUrl: take?.url ?? null, seconds, ...score(text, seconds) };
      return next;
    });
  }

  function nextQuestion() { setIdx((i) => i + 1); setTranscript(""); setTake(null); setElapsed(0); }
  function restart() { setIdx(0); setAnswers([]); setTranscript(""); setTake(null); }

  const avg = (k: "clarity" | "evidence" | "wpm" | "fillers") => {
    const list = answers.filter(Boolean);
    return list.length ? Math.round(list.reduce((n, a) => n + a[k], 0) / list.length) : 0;
  };

  if (!interview.data) return <MissingContent roleId={targetRoleId} loading={interview.isLoading} what="the interview" />;

  return (
    <div className="w-full">
      <PageHeader
        eyebrow="Mock interview"
        title="Video mock interview"
        intro="Answer on camera, then watch yourself back. Practice only: it is not part of your AI-free score."
        actions={<InterviewModes active="video" />}
      />

      <div aria-live="polite" aria-atomic="true">{interview.isLoading && <p className="text-sm text-muted-foreground">Loading questions…</p>}</div>

      {done ? (
        <section ref={bottom as React.RefObject<HTMLDivElement | null>} className="border bg-card p-5" aria-labelledby="vsum">
          <h2 ref={heading} tabIndex={-1} id="vsum" className="font-heading text-xl font-semibold outline-none">Interview finished</h2>
          <p className="mt-1 text-sm text-muted-foreground">You answered {answered} of {questions.length} questions. Recordings stay in this tab and are gone when you leave.</p>
          <dl className="mt-4 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
            <div className="border p-3"><dt className="text-xs text-muted-foreground">Clarity</dt><dd className="text-lg font-semibold">{avg("clarity")} / 5</dd></div>
            <div className="border p-3"><dt className="text-xs text-muted-foreground">Evidence</dt><dd className="text-lg font-semibold">{avg("evidence")} / 5</dd></div>
            <div className="border p-3"><dt className="text-xs text-muted-foreground">Average pace</dt><dd className="text-lg font-semibold">{avg("wpm") ? `${avg("wpm")} wpm` : "—"}</dd></div>
            <div className="border p-3"><dt className="text-xs text-muted-foreground">Filler words per answer</dt><dd className="text-lg font-semibold">{avg("fillers")}</dd></div>
          </dl>
          <ul className="mt-4 divide-y border">
            {answers.map((a, i) => a && (
              <li key={i} className="grid gap-3 p-3 text-sm sm:grid-cols-[200px_1fr]">
                {a.videoUrl ? <video src={a.videoUrl} aria-label={`Your recorded answer to question ${i + 1}`} controls playsInline className="aspect-video w-full bg-black" /> : <div className="grid aspect-video place-items-center bg-muted text-xs text-muted-foreground">Typed answer</div>}
                <div><p className="font-medium">{a.question}</p><p className="mt-1 text-muted-foreground">{a.feedback}</p></div>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={restart}><RotateCcwIcon /> Practice again</Button>
            <Button variant="outline" nativeButton={false} render={<Link href="/path" />}>Back to learning path</Button>
          </div>
        </section>
      ) : questions.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
          <section className="border bg-card p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Question {idx + 1} of {questions.length}</p>
              <DemoBadge>Demo, scripted questions</DemoBadge>
            </div>
            <h2 ref={current ? undefined : heading} tabIndex={-1} className="mt-2 font-heading text-lg font-semibold outline-none sm:text-xl">{questions[idx]}</h2>

            <div aria-live="polite" aria-atomic="true" className="sr-only"><p>{recordingStatus}</p></div>
            <div className="relative mt-4 aspect-video w-full overflow-hidden bg-neutral-900">
              <video ref={video} playsInline muted className={cn("size-full -scale-x-100 object-cover", !camOn && "hidden")} aria-label="Your camera preview" />
              {!camOn && (
                <div className="absolute inset-0 grid place-items-center p-4 text-center text-sm text-neutral-300">
                  <div>
                    <CameraOffIcon className="mx-auto size-8 opacity-60" aria-hidden />
                    <p className="mt-2">Camera is off</p>
                    <Button className="mt-3" onClick={startCamera}><CameraIcon /> Turn on camera</Button>
                  </div>
                </div>
              )}
              {recording && (
                <div className="absolute left-3 top-3 flex items-center gap-2 bg-black/60 px-2 py-1 text-xs font-medium text-white">
                  <span className="size-2 animate-pulse rounded-full bg-red-500" aria-hidden /> REC {fmt(elapsed)} / {fmt(MAX_SECONDS)}
                </div>
              )}
              {camOn && (
                <div className="absolute inset-x-3 bottom-3 h-1.5 bg-black/70" role="meter" aria-label="Microphone level" aria-valuemin={0} aria-valuemax={100} aria-valuenow={level}>
                  <div className="h-full bg-green-500 transition-[width] duration-100" style={{ width: `${level}%` }} />
                </div>
              )}
            </div>
            {camError && <p role="alert" className="mt-2 text-sm text-destructive">{camError}</p>}

            <div className="mt-3 flex flex-wrap items-center gap-2">
              {camOn && !current && (recording
                ? <Button variant="destructive" onClick={stopRecording}><SquareIcon /> Stop recording</Button>
                : <Button onClick={startRecording}><CircleIcon className="fill-current text-red-500" /> {take ? "Record again" : "Start recording"}</Button>)}
              {camOn && <Button variant="outline" onClick={stopCamera} disabled={recording}><CameraOffIcon /> Turn off camera</Button>}
            </div>

            {take && !current && (
              <div className="mt-4">
                <p className="mb-1.5 text-sm font-medium">Your take ({fmt(take.seconds)})</p>
                <video src={take.url} aria-label={`Your recorded answer to question ${idx + 1}`} controls playsInline className="aspect-video w-full bg-black" />
              </div>
            )}

            {!current && (
              <div ref={bottom} className="mt-4 grid scroll-mb-6 gap-1.5">
                <Label htmlFor="vid-answer">Your answer {speech ? "(transcript, edit before sending)" : "(type what you said)"}</Label>
                <Textarea
                  ref={input} id="vid-answer" rows={4} value={transcript} onChange={(e) => setTranscript(e.target.value)} disabled={recording}
                  onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send(); } }}
                  aria-keyshortcuts="Control+Enter Meta+Enter" placeholder={recording ? "Listening…" : "Record an answer, or type it here"}
                />
                <div className="mt-1 flex flex-wrap items-center gap-3">
                  <Button onClick={send} disabled={!transcript.trim() || recording}>Get feedback</Button>
                  <ShortcutHint />
                </div>
              </div>
            )}

            {current && (
              <div ref={bottom} className="mt-4 scroll-mb-6 border bg-background p-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 ref={heading} tabIndex={-1} className="font-heading font-semibold outline-none">Mentor feedback, answer {idx + 1}</h3>
                  <DemoBadge>Demo, from the script</DemoBadge>
                </div>
                <p className="mt-2 text-sm">{current.feedback}</p>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
                  <div className="border p-2"><dt className="text-xs text-muted-foreground">Clarity</dt><dd className="font-medium">{current.clarity} / 5</dd></div>
                  <div className="border p-2"><dt className="text-xs text-muted-foreground">Evidence</dt><dd className="font-medium">{current.evidence} / 5</dd></div>
                  <div className="border p-2"><dt className="text-xs text-muted-foreground">Pace</dt><dd className="font-medium">{current.wpm ? `${current.wpm} wpm` : "Typed"}</dd></div>
                  <div className="border p-2"><dt className="text-xs text-muted-foreground">Filler words</dt><dd className="font-medium">{current.fillers}</dd></div>
                </dl>
                <Button className="mt-4" onClick={nextQuestion}>{idx + 1 >= questions.length ? "Finish" : "Next question"}</Button>
              </div>
            )}
          </section>

          <aside className="space-y-4">
            <div className="border bg-card p-4">
              <h2 className="text-sm font-semibold">Questions</h2>
              <ol className="mt-2 space-y-1.5 text-sm">
                {questions.map((q, i) => (
                  <li key={i} className={cn("flex gap-2", i === idx ? "font-medium" : "text-muted-foreground")}>
                    <span className={cn("mt-0.5 flex size-5 shrink-0 items-center justify-center border text-[11px] leading-none tabular-nums", answers[i] ? "border-primary bg-primary text-primary-foreground" : i === idx ? "border-primary" : "")}>{answers[i] ? <><Check className="size-3" strokeWidth={3} aria-hidden /><span className="sr-only">Answered</span></> : i + 1}</span>
                    <span className="line-clamp-2">{q}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="border bg-card p-4 text-sm">
              <h2 className="font-semibold">Tips for camera answers</h2>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-muted-foreground">
                <li>Look at the camera, not the screen.</li>
                <li>Use situation, action, result. Add one number.</li>
                <li>Aim for 60 to 90 seconds and 120 to 160 words a minute.</li>
              </ul>
            </div>
            <p className="border border-dashed p-3 text-xs text-muted-foreground">Video and audio never leave your browser. Nothing is uploaded or saved, and there is no face or emotion analysis.</p>
          </aside>
        </div>
      )}
    </div>
  );
}
