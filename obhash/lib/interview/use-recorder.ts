"use client";

// The camera and the recorded answers of a video interview. Everything stays in this tab: nothing here sends anything.
import { useCallback, useEffect, useRef, useState } from "react";

/** A recording stops by itself after this */
export const MAX_RECORDING_SECONDS = 120;

/** One recorded answer, in the tab's memory */
export interface Take { url: string; seconds: number; fileName: string }

const PROBLEM: Record<string, string> = {
  NotAllowedError: "The camera or microphone is blocked. You can type your answers instead. To record, allow both in your browser's site settings.",
  NotFoundError: "We can't find a camera and a microphone. You can type your answers instead, or connect them and try again.",
  NotReadableError: "Another app may be using your camera or microphone. Close it and try again, or type your answers.",
};
const OPEN_PROBLEM = "The camera could not be opened. Try again, or type your answers.";
const LOST = "The camera or microphone was disconnected. Turn the camera on again, or type your answer.";
const RECORD_PROBLEM = "This browser could not record. Try again, or type your answer.";

/** The file ending that fits the type the browser recorded */
const endingOf = (type: string) => (type.includes("mp4") ? "mp4" : type.includes("matroska") ? "mkv" : "webm");
const close = (s: MediaStream | null) => s?.getTracks().forEach((t) => t.stop());

export function useRecorder() {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [opening, setOpening] = useState(false);
  /** `on`: recording now. `saving`: stopped, and the browser is putting the file together */
  const [phase, setPhase] = useState<"idle" | "on" | "saving">("idle");
  const [takes, setTakes] = useState<Record<number, Take>>({});
  const [error, setError] = useState("");
  const live = useRef<MediaStream | null>(null);
  /** Changes when the camera is turned off, so a camera that opens too late is closed at once */
  const attempt = useRef(0);
  const running = useRef<{ stop: () => void; drop: () => void } | null>(null);
  const urls = useRef(new Set<string>());

  const stop = useCallback(() => running.current?.stop(), []);

  const turnOff = useCallback(() => {
    attempt.current++;
    running.current?.stop();
    close(live.current);
    live.current = null;
    setStream(null); setOpening(false);
  }, []);

  // Leaving turns the camera off and forgets every recording. The page can be kept while it is hidden, so the state is cleared too.
  useEffect(() => {
    const kept = urls.current;
    return () => {
      running.current?.drop();
      turnOff();
      kept.forEach((u) => URL.revokeObjectURL(u));
      kept.clear();
      setTakes({}); setPhase("idle"); setError("");
    };
  }, [turnOff]);

  async function turnOn() {
    if (live.current || opening) return;
    const mine = ++attempt.current;
    setError(""); setOpening(true);
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720, facingMode: "user" }, audio: true });
      if (mine !== attempt.current) return close(s);
      // Not called for our own stop(), only when the device goes away or the permission is taken back.
      s.getTracks().forEach((t) => { t.onended = () => { if (live.current === s) { turnOff(); setError(LOST); } }; });
      live.current = s;
      setStream(s);
    } catch (e) {
      if (mine === attempt.current) setError(PROBLEM[(e as Error)?.name] ?? OPEN_PROBLEM);
    } finally {
      if (mine === attempt.current) setOpening(false);
    }
  }

  const forget = (n: number) => {
    const old = takes[n];
    if (!old) return;
    URL.revokeObjectURL(old.url);
    urls.current.delete(old.url);
    setTakes((all) => { const rest = { ...all }; delete rest[n]; return rest; });
  };

  /** Records the answer to question `n`, in place of an earlier recording of it. False when it could not start. */
  function start(n: number): boolean {
    const s = live.current;
    if (!s || running.current) return false;
    setError("");
    const chunks: Blob[] = [];
    let began = 0, seconds = 0, dropped = false;
    const stopClock = () => { clearTimeout(timer); if (began && !seconds) seconds = (performance.now() - began) / 1000; };
    let r: MediaRecorder;
    try {
      r = new MediaRecorder(s);
      r.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      r.onstop = () => {
        stopClock();
        if (dropped) return;
        running.current = null;
        setPhase("idle");
        if (!chunks.length) return setError(RECORD_PROBLEM);
        const type = r.mimeType || chunks[0].type || "video/webm";
        const url = URL.createObjectURL(new Blob(chunks, { type }));
        urls.current.add(url);
        setTakes((all) => ({ ...all, [n]: { url, seconds, fileName: `interview-question-${n + 1}.${endingOf(type)}` } }));
      };
      r.start();
    } catch {
      setError(RECORD_PROBLEM);
      return false;
    }
    began = performance.now();
    const end = () => { stopClock(); if (r.state !== "inactive") { setPhase("saving"); r.stop(); } };
    const timer = setTimeout(end, MAX_RECORDING_SECONDS * 1000);
    running.current = { stop: end, drop: () => { dropped = true; running.current = null; end(); } };
    forget(n);
    setPhase("on");
    return true;
  }

  return {
    /** The open camera and microphone, or null when off */
    stream, opening,
    recording: phase === "on",
    /** Recording, or finishing it. Don't send the answer now. */
    active: phase !== "idle",
    /** By question number */
    takes,
    /** What went wrong, with what to do. Typing always works. */
    error,
    turnOn, turnOff, start, stop,
  };
}
export type Recorder = ReturnType<typeof useRecorder>;
