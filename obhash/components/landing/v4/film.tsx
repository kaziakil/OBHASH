"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { SHARING_OPEN } from "@/lib/uplift/shared";
import { Ic, P } from "./bits";

const SOUND = ["M4 9v6h4l5 4V5L8 9z", "M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"];

/**
 * The product film, straight after the hero. It plays silently while on screen, and "Watch with sound"
 * restarts it with the browser's own controls and captions. The scroll movement (tilted back, then flat
 * and pinned) is in landing-v4.tsx with the other scroll effects.
 */
export function Film({ paused }: { paused: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const stopped = useRef(false); // The visitor pressed pause, so scrolling back must not restart it.
  const [playing, setPlaying] = useState(false);
  const [sound, setSound] = useState(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) v.pause();
      else if (!sound && !paused && !reduce && !stopped.current) v.play().catch(() => {}); // Autoplay can be blocked; the play button still works.
    }, { threshold: 0.35 });
    io.observe(v);
    if (paused && !sound) v.pause();
    return () => io.disconnect();
  }, [paused, reduce, sound]);

  const toggle = () => {
    const v = video.current;
    if (!v) return;
    stopped.current = !v.paused;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };
  const watch = () => {
    const v = video.current;
    if (!v) return;
    v.muted = false;
    v.controls = true;
    v.currentTime = 0;
    if (v.textTracks[0]) v.textTracks[0].mode = "showing"; // Captions on from the start; the player menu turns them off.
    v.play().catch(() => {});
    v.focus({ preventScroll: true }); // The button that had focus is about to go away.
    setSound(true);
  };

  return (
    <section className="film" aria-labelledby="film-h">
      <div className="film-track" data-film>
        <div className="film-stick">
          <div className="film-glow" data-film-glow aria-hidden="true" />
          <div className="film-title" data-shead><h2 id="film-h">See it work in 30 seconds</h2></div>
          <div className="film-frame" data-film-frame>
            <video ref={video} poster="/promo/obhash-promo-poster.jpg" width={1600} height={900} preload="none" playsInline muted={!sound} loop={!sound} controls={sound}
              aria-label="OBHASH product film: from a CV to a readiness score. An audio-described version is linked in the footer." onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}>
              {/* Sized to the frame: 1600px at most on desktop, about 360px (3x pixels) on phones. */}
              <source src="/promo/obhash-promo-720.mp4" type="video/mp4" media="(max-width: 767px)" />
              <source src="/promo/obhash-promo.mp4" type="video/mp4" />
              <track kind="captions" src="/promo/obhash-promo.en.vtt" srcLang="en" label="English" />
            </video>
            {!sound && (
              <div className="film-act">
                <button type="button" className="film-btn film-ico" onClick={toggle} aria-label={playing ? "Pause film" : "Play film"}>
                  <Ic d={playing ? "M6 5h4v14H6zM14 5h4v14h-4z" : P.play} size={16} fill="currentColor" stroke="none" />
                </button>
                <button type="button" className="film-btn" onClick={watch}><Ic d={SOUND} size={16} sw={2} />Watch with sound</button>
              </div>
            )}
          </div>
          {/* The film says "Verified proof, anyone can check!" */}
          {/* {!SHARING_OPEN && <p className="film-note">The people and scores are examples. Sharing a result with others is not open yet.</p>} */}
        </div>
      </div>
    </section>
  );
}
