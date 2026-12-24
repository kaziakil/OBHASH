"use client";

// The camera of the optional webcam check. Everything stays in this tab's memory: nothing here saves, sends or logs anything.
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CHECK_EVERY_MS, nextWatch, WATCH_START, type FaceProblem } from "@/lib/assessment/webcam";
import type { FaceCounter } from "@/lib/assessment/face-counter";

// The learner's choice for the next test. The page before the test sets it, the test reads it, and it is forgotten after that.
let chosen = false;
const listeners = new Set<() => void>();
function choose(on: boolean) {
  chosen = on;
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const useChosen = () => useSyncExternalStore(subscribe, () => chosen, () => false);

const PROBLEM: Record<string, string> = {
  NotAllowedError: "The camera is blocked, so the webcam check is off.",
  NotFoundError: "We can't find a camera, so the webcam check is off.",
  NotReadableError: "Another app may be using your camera, so the webcam check is off.",
};
const OPEN_PROBLEM = "The webcam check could not start, so it is off.";
const LOST = "The camera was disconnected, so the webcam check is off.";
const problemOf = (e: unknown) => PROBLEM[(e as Error)?.name] ?? OPEN_PROBLEM;

const openCamera = () => navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: "user" }, audio: false });
const close = (s: MediaStream | null) => s?.getTracks().forEach((t) => t.stop());

/** For the page before the test. The browser asks for the camera here, because its question during a test would count as leaving the window. */
export function useWebcamChoice() {
  const on = useChosen();
  const [asking, setAsking] = useState(false);
  const [problem, setProblem] = useState("");
  /** Changes when the learner changes their mind or leaves, so a late answer is ignored */
  const attempt = useRef(0);
  const cancel = useCallback(() => { attempt.current++; setAsking(false); setProblem(""); }, []);

  // Off by default on every visit. The page can be kept while it is hidden, so the state is cleared when leaving too.
  useEffect(() => {
    choose(false);
    return cancel;
  }, [cancel]);

  async function change(want: boolean) {
    const mine = ++attempt.current;
    setProblem(""); setAsking(want);
    if (!want) return choose(false);
    try {
      close(await openCamera()); // only to get the permission: the test opens it again
      if (mine === attempt.current) choose(true);
    } catch (e) {
      if (mine === attempt.current) setProblem(problemOf(e));
    } finally {
      if (mine === attempt.current) setAsking(false);
    }
  }
  return { on, asking, problem, change };
}

/** True when opening the camera now would make the browser ask. A browser that cannot tell counts as no. */
async function wouldAsk() {
  try { return (await navigator.permissions.query({ name: "camera" as PermissionName })).state === "prompt"; } catch { return false; }
}

/** For a running test. `active` turns false when the test is handed in or its time is up. */
export function useWebcamCheck(active: boolean) {
  const on = useChosen() && active;
  const [camera, setCamera] = useState(false);
  const [tell, setTell] = useState<FaceProblem | null>(null);
  /** Why it is off, after it was on */
  const [ended, setEnded] = useState("");
  const forget = useRef<ReturnType<typeof setTimeout>>(undefined);

  const stop = useCallback((why: string) => { setEnded(why); choose(false); }, []);

  // One choice is for one test: forget it when the test ends or the page is left.
  // A moment later, because React runs effects twice in development.
  useEffect(() => {
    if (!active) return;
    clearTimeout(forget.current);
    return () => { forget.current = setTimeout(() => { choose(false); setEnded(""); }, 0); };
  }, [active]);

  useEffect(() => {
    if (!on) return;
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    let gone = false, attempt = 0, watch = WATCH_START;
    let stream: MediaStream | null = null, counter: FaceCounter | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const shut = () => {
      attempt++; // a camera that opens too late is closed at once
      clearTimeout(timer);
      close(stream);
      stream = null;
      video.srcObject = null;
      watch = WATCH_START;
      setCamera(false); setTell(null);
    };
    const check = () => {
      try {
        if (counter && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) watch = nextWatch(watch, counter.count(video));
      } catch { return stop(OPEN_PROBLEM); }
      setTell(watch.tell);
      timer = setTimeout(check, CHECK_EVERY_MS);
    };
    const open = async () => {
      if (gone || !counter || stream || document.hidden) return;
      const mine = ++attempt;
      try {
        const ask = await wouldAsk();
        if (mine !== attempt) return;
        if (ask) return stop(OPEN_PROBLEM);
        const s = await openCamera();
        if (mine !== attempt) return close(s);
        // Not called for our own stop(), only when the device goes away or the permission is taken back.
        s.getTracks().forEach((t) => { t.onended = () => { if (stream === s) stop(LOST); }; });
        stream = s;
        video.srcObject = s;
        setCamera(true);
        void video.play().catch(() => {}); // refused only when the camera is closed again
        timer = setTimeout(check, CHECK_EVERY_MS);
      } catch (e) {
        if (mine === attempt) stop(problemOf(e));
      }
    };
    const visibility = () => { if (document.hidden) shut(); else void open(); };
    document.addEventListener("visibilitychange", visibility);

    void (async () => {
      try {
        const c = await (await import("@/lib/assessment/face-counter")).openFaceCounter();
        if (gone) return c.close();
        counter = c;
        await open();
      } catch { if (!gone) stop(OPEN_PROBLEM); }
    })();

    return () => {
      gone = true;
      document.removeEventListener("visibilitychange", visibility);
      shut();
      counter?.close();
    };
  }, [on, stop]);

  return { on, camera, tell, ended, turnOff: () => stop("You turned the webcam check off.") };
}
