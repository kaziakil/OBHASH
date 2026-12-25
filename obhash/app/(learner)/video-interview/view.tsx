"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { CameraIcon, CameraOffIcon, CircleIcon, SquareIcon } from "lucide-react";
import { InterviewConversation } from "@/components/app/interview/conversation";
import { RetryNews } from "@/components/app/interview/retry-news";
import { SpeechChoice, SpeechWhere } from "@/components/app/interview/speech-notice";
import { InterviewStart } from "@/components/app/interview/start";
import { clock, TakePlayer } from "@/components/app/interview/take";
import { InterviewModes } from "@/components/app/interview-modes";
import { PageHeader } from "@/components/app/ui-bits";
import { Button } from "@/components/ui/button";
import { focusSoon } from "@/lib/focus-soon";
import { useFaceHint } from "@/lib/interview/use-face-hint";
import { useMicLevel } from "@/lib/interview/use-mic-level";
import { MAX_RECORDING_SECONDS, useRecorder, type Recorder } from "@/lib/interview/use-recorder";
import { useSpeech, type Speech } from "@/lib/interview/use-speech";
import { useLearnerStore } from "@/store/client/learner-store";
import { useInterviewRun, type InterviewRun } from "@/store/queries";

const RECORD_ID = "record-video";
const FACE_HINT = {
  none: "We can't see your face. Move into view or add some light. You can record anyway.",
  many: "We can see more than one face. Practice alone, so that nobody else is recorded.",
};

export default function VideoInterviewPage() {
  const { targetRoleId } = useLearnerStore();
  const run = useInterviewRun(targetRoleId, "video");
  return (
    <div className="w-full">
      <PageHeader
        eyebrow="Mock interview"
        title="Video mock interview"
        intro="Answer on camera, then watch yourself back. Practice only: it does not count toward your AI-free score."
        actions={<InterviewModes active="video" />}
      />
      {run.session
        ? <Conversation key={run.session.id} run={run} />
        : (
          <InterviewStart run={run} roleId={targetRoleId} mode="video">
            <h3 className="mt-4 text-sm font-medium">Your video, voice and words</h3>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
              <li>Your video stays in this tab and is never uploaded.</li>
              <li>While the camera is on and not recording, your browser counts the faces in view, to help you sit in view. This stays in this tab and never changes your feedback. We do not check who you are, your eyes or your emotions.</li>
              <li>If you turn your speech into text, your browser may send the sound to its maker. OBHASH gets only the text you send.</li>
              <li>Recordings are gone when you reload or leave this page. You can download each one first.</li>
              <li>Practice alone, so that nobody else is recorded. You can also type every answer, with the camera off.</li>
            </ul>
          </InterviewStart>
        )}
    </div>
  );
}

function Conversation({ run }: { run: InterviewRun }) {
  const speech = useSpeech();
  const recorder = useRecorder();
  /** The learner types what they said, so speech is not turned into text */
  const [typing, setTyping] = useState(false);
  const { recording, turnOff } = recorder;
  const { stop: stopSpeech, ended } = speech;
  const face = useFaceHint(recorder.stream, !recorder.active && !run.finished);

  // The recording can also end by itself: after 2 minutes, or when the camera goes away.
  useEffect(() => { if (!recording) stopSpeech(); }, [recording, stopSpeech]);
  // Browsers often stop listening after a pause. The video goes on, so go on listening too, unless nothing was heard.
  const listenAgain = useEffectEvent(() => { if (recording && !typing) speech.start(); });
  useEffect(() => { if (ended === "itself") listenAgain(); }, [ended]);
  useEffect(() => { if (run.finished) turnOff(); }, [run.finished, turnOff]);

  const answered = run.items.some((i) => i.given);
  return (
    <>
      <InterviewConversation
        run={run} focusQuestion={Boolean(recorder.stream) || !answered}
        draft={{ text: speech.text, setText: speech.setText, clear: speech.reset, locked: recorder.active || speech.active, delivery: speech.delivery }}
        placeholder={recording && !typing && speech.active ? "Your words appear here." : "Type what you said, or answer here without the camera."}
        underAnswer={(n) => recorder.takes[n] && <TakePlayer take={recorder.takes[n]} n={n} note="The feedback is about your words, not your video. This recording is gone when you reload or leave." />}
      >
        {run.current && <CameraPanel key={run.current.n} n={run.current.n} busy={run.current.busy} recorder={recorder} speech={speech} face={face} typing={typing} onTyping={setTyping} />}
      </InterviewConversation>
      <RetryNews news={run.news} quiet={recorder.active || speech.active} />
    </>
  );
}

/** The camera, "Start recording", and the choice about turning speech into text */
function CameraPanel({ n, busy, recorder, speech, face, typing, onTyping }: {
  n: number; busy: boolean; recorder: Recorder; speech: Speech; face: keyof typeof FACE_HINT | null; typing: boolean; onTyping: (typing: boolean) => void;
}) {
  const { stream, opening, recording, active } = recorder;
  const take = recorder.takes[n];
  const canHear = speech.support === "device" || speech.support === "browser";
  const asking = !typing && speech.needsConsent;
  const saving = (active && !recording) || (!recording && speech.active);

  function record() {
    if (!recorder.start(n) || !canHear) return;
    // A new recording replaces the words of the last one. Words that were only typed stay.
    if (typing) { if (speech.delivery) speech.reset(); }
    else if (speech.delivery) speech.startAgain();
    else speech.start();
  }

  return (
    <div className="mb-4 space-y-3">
      {/* Always here, so that a screen reader hears each change */}
      <p role="alert" className="text-sm text-destructive empty:hidden">{recorder.error}</p>
      {stream && <Preview stream={stream} recording={recording} />}
      <p role="status" className="border border-primary/40 bg-primary/5 p-3 text-sm empty:hidden">{stream && !active && face ? FACE_HINT[face] : ""}</p>

      {stream && !active && (asking
        ? <SpeechChoice title="Turn your speech into text?" yes="Turn it into text" no="I'll type what I said" note="You can record your answer either way."
            onVoice={() => { speech.agree(); focusSoon(RECORD_ID); }} onType={() => { onTyping(true); focusSoon(RECORD_ID); }} />
        : typing && canHear
          ? <p className="text-sm text-muted-foreground">Your speech is not turned into text. Record your answer, then type a short version of it.</p>
          : <SpeechWhere support={speech.support} />)}

      <div className="flex flex-wrap items-center gap-2">
        {/* Each button changes its words but stays the same button, so keyboard focus stays on it */}
        {stream && !asking && (
          <Button id={RECORD_ID} variant={recording ? "destructive" : "default"} disabled={busy || saving || speech.support === "checking"} focusableWhenDisabled onClick={recording ? recorder.stop : record}>
            {recording ? <SquareIcon /> : <CircleIcon className="fill-current" />} {saving ? "Finishing…" : recording ? "Stop recording" : take ? "Record again" : "Start recording"}
          </Button>
        )}
        <Button key="camera" variant={stream ? "outline" : "default"} disabled={busy || active || opening} focusableWhenDisabled onClick={stream ? recorder.turnOff : recorder.turnOn}>
          {stream ? <CameraOffIcon /> : <CameraIcon />} {opening ? "Opening camera…" : stream ? "Turn off camera" : "Turn on camera"}
        </Button>
        {stream && canHear && !asking && !active && (
          <Button variant="ghost" disabled={busy || saving} onClick={() => { onTyping(!typing); focusSoon(RECORD_ID); }}>{typing ? "Turn my speech into text" : "Type what I said instead"}</Button>
        )}
      </div>
      {!stream && !opening && <p className="text-sm text-muted-foreground">The camera is your choice. You can type your answer below without it. Before you record, your browser checks that your face is in view. Nothing from this check is saved or sent.</p>}

      <p role="status" className="text-sm empty:hidden">
        {opening ? "Waiting for your camera and microphone. If your browser asks, allow them."
          : recording ? `Recording. It stops by itself after ${MAX_RECORDING_SECONDS / 60} minutes.`
            : saving ? "" : take ? `Recording stopped. ${speech.delivery ? "Check your words" : "Type a short version of your answer"} below, then send it.` : stream ? "Your camera is on. It is not recording." : ""}
      </p>
      {/* Speech can fail while the video goes on */}
      <p role="alert" className="text-sm empty:hidden">
        {typing || !stream ? "" : speech.error || (speech.ended === "silent" ? "We didn't hear any words. Type a short version of your answer below, or record again." : "")}
      </p>
      {take && !active && <TakePlayer take={take} n={n} note="Only in this tab. It is gone when you reload or leave, so download it if you want to keep it. Recording again replaces it." />}
    </div>
  );
}

function Preview({ stream, recording }: { stream: MediaStream; recording: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = video.current;
    if (!el) return;
    el.srcObject = stream;
    void el.play().catch(() => {});
    return () => { el.srcObject = null; };
  }, [stream]);
  return (
    <div className="relative aspect-video w-full max-w-2xl overflow-hidden bg-neutral-900">
      <video ref={video} playsInline muted className="size-full -scale-x-100 object-cover" aria-label="Your camera preview" />
      {recording && <RecordingClock />}
      <MicBar stream={stream} />
    </div>
  );
}

/** Shown only while recording. The time is not read out every second, only near the end. */
function RecordingClock() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const began = performance.now();
    const t = setInterval(() => setSeconds((performance.now() - began) / 1000), 250);
    return () => clearInterval(t);
  }, []);
  return (
    <>
      <div className="absolute left-3 top-3 flex items-center gap-2 bg-black/70 px-2 py-1 text-xs font-medium text-white">
        <span className="size-2 rounded-full bg-red-500 motion-safe:animate-pulse" aria-hidden /> REC {clock(seconds)} / {clock(MAX_RECORDING_SECONDS)}
      </div>
      <p role="status" className="sr-only">{seconds >= MAX_RECORDING_SECONDS - 15 ? "15 seconds left." : ""}</p>
    </>
  );
}

/** Moves with the real sound. Hidden when the level can't be read. */
function MicBar({ stream }: { stream: MediaStream }) {
  const level = useMicLevel(stream);
  if (level === null) return null;
  return (
    <div className="absolute inset-x-3 bottom-3 h-1.5 bg-black/70" role="meter" aria-label="Microphone level" aria-valuemin={0} aria-valuemax={100} aria-valuenow={level}>
      <div className="h-full bg-green-500" style={{ width: `${level}%` }} />
    </div>
  );
}
