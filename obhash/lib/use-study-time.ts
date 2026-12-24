"use client";

import { useEffect } from "react";
import { addLessonTime } from "@/store/api";

const SEND_EVERY = 30;
/** After this long without a key, a click or scrolling, the learner has probably left the computer. Reading takes a while. */
const IDLE_MS = 2 * 60_000;
const SIGNS = ["pointerdown", "pointermove", "keydown", "scroll", "touchstart"] as const;

/** The lessons that are open now. With several open on one page, only the one opened last counts, so time is never counted twice. */
const opened: string[] = [];

/** Counts the seconds a lesson is open in a visible tab and in use, and saves them in small steps. */
export function useStudyTime(lessonId: string, open: boolean) {
  useEffect(() => {
    if (!open || !lessonId) return;
    opened.push(lessonId);
    let seconds = 0, active = Date.now();
    const seen = () => { active = Date.now(); };
    const send = () => { if (seconds >= 1) void addLessonTime(lessonId, Math.min(60, seconds)); seconds = 0; };
    const tick = setInterval(() => {
      if (opened.at(-1) !== lessonId) return;
      if (document.visibilityState !== "visible" || Date.now() - active > IDLE_MS) return;
      if (++seconds >= SEND_EVERY) send();
    }, 1000);
    const hidden = () => { if (document.visibilityState === "hidden") send(); };
    for (const s of SIGNS) window.addEventListener(s, seen, { passive: true, capture: true });
    document.addEventListener("visibilitychange", hidden);
    window.addEventListener("pagehide", send);
    return () => {
      clearInterval(tick);
      opened.splice(opened.lastIndexOf(lessonId), 1);
      for (const s of SIGNS) window.removeEventListener(s, seen, { capture: true });
      document.removeEventListener("visibilitychange", hidden);
      window.removeEventListener("pagehide", send);
      send();
    };
  }, [lessonId, open]);
}
