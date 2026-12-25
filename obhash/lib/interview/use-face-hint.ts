"use client";

// Helps a learner sit in view of the camera before recording a video answer. It only counts faces, in this tab:
// nothing here saves, sends or logs anything, and it never runs during a recording.
import { useEffect, useState } from "react";
import { nextWatch, WATCH_START, type FaceProblem } from "@/lib/assessment/webcam";
import type { FaceCounter } from "@/lib/assessment/face-counter";

/** Faster than in a test, because the learner is waiting to record: a message after about 4 seconds */
const LOOK_EVERY_MS = 1000;

/** The problem to show now, or null. `on` is false while recording. Without a working detector there is just no hint. */
export function useFaceHint(stream: MediaStream | null, on: boolean): FaceProblem | null {
  const [counter, setCounter] = useState<FaceCounter | null>(null);
  const [tell, setTell] = useState<FaceProblem | null>(null);

  // One detector for as long as the camera is on
  useEffect(() => {
    if (!stream) return;
    let gone = false, mine: FaceCounter | null = null;
    void (async () => {
      try {
        const c = await (await import("@/lib/assessment/face-counter")).openFaceCounter();
        if (gone) return c.close();
        mine = c;
        setCounter(c);
      } catch { /* no hint */ }
    })();
    return () => { gone = true; setCounter(null); mine?.close(); };
  }, [stream]);

  useEffect(() => {
    if (!stream || !counter || !on) return;
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.srcObject = stream;
    void video.play().catch(() => {});
    let watch = WATCH_START;
    const timer = setInterval(() => {
      if (document.hidden || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;
      try { watch = nextWatch(watch, counter.count(video)); } catch { clearInterval(timer); return setTell(null); }
      setTell(watch.tell);
    }, LOOK_EVERY_MS);
    return () => { clearInterval(timer); video.srcObject = null; setTell(null); };
  }, [stream, counter, on]);

  return tell;
}
