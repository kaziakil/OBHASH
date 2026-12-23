"use client";

import { useEffect, useState } from "react";

/** The real level of a microphone stream, 0 to 100. Null when there is no stream or it can't be read: then show no bar. */
export function useMicLevel(stream: MediaStream | null): number | null {
  const [level, setLevel] = useState<number | null>(null);
  useEffect(() => {
    if (!stream?.getAudioTracks().length) return;
    let ctx: AudioContext;
    let frame = 0;
    try {
      ctx = new AudioContext();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const buf = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        // A paused audio context reads as silence, which would be a false level.
        if (ctx.state === "running") {
          analyser.getByteFrequencyData(buf);
          setLevel(Math.min(100, Math.round((buf.reduce((a, b) => a + b, 0) / buf.length) * 1.6)));
        }
        frame = requestAnimationFrame(tick);
      };
      void ctx.resume().catch(() => {});
      frame = requestAnimationFrame(tick);
    } catch {
      return;
    }
    return () => { cancelAnimationFrame(frame); void ctx.close().catch(() => {}); setLevel(null); };
  }, [stream]);
  return level;
}

/**
 * The microphone level while `on`, for a page that has no stream of its own. It opens the microphone and closes it again.
 * Phones are left out: many let only one thing use the microphone, so reading the level could stop the speech recognition.
 */
export function useOwnMicLevel(on: boolean): number | null {
  const [stream, setStream] = useState<MediaStream | null>(null);
  useEffect(() => {
    if (!on || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || !navigator.mediaDevices) return;
    let mine: MediaStream | null = null;
    let left = false;
    const close = () => mine?.getTracks().forEach((t) => t.stop());
    navigator.mediaDevices.getUserMedia({ audio: true }).then((s) => {
      mine = s;
      if (left) close(); else setStream(s);
    }).catch(() => {}); // no level, so no bar
    return () => { left = true; close(); setStream(null); };
  }, [on]);
  return useMicLevel(stream);
}
