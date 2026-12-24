"use client";

// Turns speech into text with the browser's own speech recognition. Shared by the voice and video interviews.
// OBHASH never gets the audio. Some browsers send it to their maker, so the learner is asked before that happens.
import { useCallback, useEffect, useRef, useState } from "react";
import { deliveryOf } from "@/lib/interview/delivery";
import { useLearnerStore } from "@/store/client/learner-store";

const LANG = "en-US";
/** How long to wait for the browser to say if it can work on the device, and for its last words after a stop */
const WAIT_MS = 3_000;

interface Recognition {
  lang: string; continuous: boolean; interimResults: boolean; processLocally?: boolean;
  onstart: (() => void) | null;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void; stop: () => void; abort: () => void;
}
interface RecognitionCtor {
  new (): Recognition;
  prototype: Recognition;
  available?: (o: { langs: string[]; processLocally: boolean }) => Promise<string>;
}

function recognitionCtor(): RecognitionCtor | undefined {
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

/** True only when the browser says it is ready to do this on the device now */
async function readyOnDevice(Ctor: RecognitionCtor): Promise<boolean> {
  if (!Ctor.available || !("processLocally" in Ctor.prototype)) return false;
  const late = new Promise<string>((done) => setTimeout(() => done("late"), WAIT_MS));
  try {
    return (await Promise.race([Ctor.available({ langs: [LANG], processLocally: true }), late])) === "available";
  } catch { return false; }
}

/**
 * - `checking`: not known yet
 * - `none`: this browser can't do it, so the learner types
 * - `device`: on this device
 * - `browser`: the audio may go to the browser's maker. Ask first (`needsConsent`)
 */
export type SpeechSupport = "checking" | "none" | "device" | "browser";
/** `starting`: waiting for the microphone, maybe for the learner to allow it. `stopping`: waiting for the last words */
export type SpeechStatus = "idle" | "starting" | "listening" | "stopping";

/** `asked`: the learner stopped it. `itself`: the browser did, such as after a silence. `silent`: nothing was heard */
export type SpeechEnd = "asked" | "itself" | "silent";

const PROBLEM: Record<string, string> = {
  "not-allowed": "The microphone is blocked. Type your answer instead. To use your voice, allow the microphone in your browser's site settings.",
  "audio-capture": "We can't find a working microphone. Type your answer instead, or connect one and try again.",
  "no-speech": "We didn't hear anything. Check your microphone and try again, or type your answer.",
  network: "Your browser can't turn speech into text right now. Type your answer instead, or try again.",
};
const OTHER_PROBLEM = "Speech did not work. Type your answer instead, or try again.";
const DEVICE_PROBLEM = "Your speech can't be turned into text on this device right now. Choose how to go on.";

const join = (a: string, b: string) => [a.trim(), b.trim()].filter(Boolean).join(" ");

export function useSpeech() {
  const [support, setSupport] = useState<SpeechSupport>("checking");
  const [status, setStatus] = useState<SpeechStatus>("idle");
  /** The answer: what was heard, with the learner's own edits */
  const [text, setAnswer] = useState("");
  /** Only what was heard, before edits, and how long the recordings took together */
  const [heard, setHeard] = useState({ words: "", seconds: 0 });
  const [error, setError] = useState("");
  const [ended, setEnded] = useState<SpeechEnd | null>(null);
  const agreed = useLearnerStore((s) => s.speechToMaker);
  const setAgreed = useLearnerStore((s) => s.setSpeechToMaker);
  /** Ends the recording that is running now. `leave` keeps the words so far, `drop` does not. */
  const running = useRef<{ stop: () => void; leave: () => void; drop: () => void } | null>(null);

  useEffect(() => {
    let left = false;
    const Ctor = recognitionCtor();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser capability check, once after mount
    if (!Ctor) setSupport("none");
    else void readyOnDevice(Ctor).then((ready) => { if (!left) setSupport(ready ? "device" : "browser"); });
    // The page can be kept while it is hidden, so a recording is ended properly and not only cut off.
    return () => { left = true; running.current?.leave(); };
  }, []);

  const needsConsent = support === "browser" && !agreed;

  /** Starts a recording and adds it to the answer, or replaces the answer when `fresh`. Does nothing until the learner has agreed, where that is needed. */
  function begin(fresh: boolean) {
    const Ctor = recognitionCtor();
    if (!Ctor || running.current || needsConsent || (support !== "device" && support !== "browser")) return;
    setError(""); setEnded(null);

    let r: Recognition;
    try { r = new Ctor(); } catch { return setError(OTHER_PROBLEM); }
    r.lang = LANG; r.continuous = true; r.interimResults = true;
    if (support === "device") r.processLocally = true;

    const before = fresh ? { text: "", heard: { words: "", seconds: 0 } } : { text, heard };
    if (fresh) { setAnswer(""); setHeard(before.heard); }
    let words = "", problem = "", began = 0, seconds = 0, asked = false, over = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    // The clock runs only while the browser listens, not while it asks for the microphone.
    const startClock = () => { if (!began && !asked) { began = performance.now(); setStatus("listening"); } };
    const stopClock = () => { if (began && !seconds) seconds = (performance.now() - began) / 1000; };
    const close = () => { over = true; clearTimeout(timer); running.current = null; };

    const finish = () => {
      if (over) return;
      stopClock(); close(); setStatus("idle");
      if (words) setHeard({ words: join(before.heard.words, words), seconds: before.heard.seconds + seconds });
      if (support === "device" && (problem === "language-not-supported" || problem === "service-not-allowed")) {
        // Never change to the browser's maker without asking, even if the learner agreed before.
        setSupport("browser"); setAgreed(false); setError(DEVICE_PROBLEM);
      } else if (problem && !(asked && problem === "no-speech")) {
        setError(problem === "service-not-allowed" ? PROBLEM["not-allowed"] : PROBLEM[problem] ?? OTHER_PROBLEM);
      } else {
        setEnded(!words ? "silent" : asked ? "asked" : "itself");
      }
    };

    r.onstart = () => { if (!over) startClock(); };
    r.onresult = (e) => {
      if (over) return;
      startClock();
      words = Array.from(e.results, (x) => x[0].transcript.trim()).filter(Boolean).join(" ");
      setAnswer(join(before.text, words));
    };
    r.onerror = (e) => {
      if (over || e.error === "aborted") return;
      problem = e.error ?? "unknown";
      // Most browsers also send "end". If this one doesn't, the recording must not hang.
      stopClock(); clearTimeout(timer); timer = setTimeout(finish, 500);
    };
    r.onend = finish;

    running.current = {
      stop: () => {
        if (asked) return;
        asked = true; stopClock(); setStatus("stopping");
        const end = () => { finish(); try { r.abort(); } catch { /* already ended */ } };
        try { r.stop(); timer = setTimeout(end, WAIT_MS); } catch { end(); }
      },
      leave: () => { asked = true; finish(); try { r.abort(); } catch { /* already ended */ } },
      drop: () => { close(); try { r.abort(); } catch { /* already ended */ } },
    };
    setStatus("starting");
    try { r.start(); } catch { problem = "unknown"; finish(); }
  }

  const stop = useCallback(() => running.current?.stop(), []);

  /** Clears the answer, the recorded words and the time. Also stops a recording. */
  const reset = useCallback(() => {
    running.current?.drop();
    setStatus("idle"); setAnswer(""); setHeard({ words: "", seconds: 0 }); setError(""); setEnded(null);
  }, []);

  /** The learner's own edit. An emptied box is a new answer, so the old recording no longer counts. */
  const setText = useCallback((next: string) => {
    setAnswer(next);
    if (!next.trim()) setHeard({ words: "", seconds: 0 });
  }, []);

  return {
    support, status, text, setText,
    /** Recording, or about to start or finish. Don't edit or send the answer now. */
    active: status !== "idle",
    /** Show where the audio goes and call `agree` before `start` works */
    needsConsent,
    agree: () => { setAgreed(true); setError(""); },
    /** Seconds spoken for this answer so far, without the recording that is running */
    seconds: heard.seconds,
    /** Undefined when the answer was typed */
    delivery: deliveryOf(heard.words, heard.seconds),
    /** What went wrong, with what to do. Typing always works. */
    error,
    /** How the last recording ended, or null when there was none, one is running or it failed */
    ended,
    start: () => begin(false),
    /** Clears the answer and records it again */
    startAgain: () => begin(true),
    stop, reset,
  };
}
export type Speech = ReturnType<typeof useSpeech>;
