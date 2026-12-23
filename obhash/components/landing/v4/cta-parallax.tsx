"use client";

import Link from "next/link";
import { useRef, useState, useSyncExternalStore } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";

const FROM = 48;
const TO = 74;
const HIRE = 70; // "Roles like this usually hire from about 70", as on the readiness report
// The meter shows 30 to 100, so the journey (48 → 74) gets room to read.
const LOW = 30;
const pos = (v: number) => `${((v - LOW) / (100 - LOW)) * 100}%`;

// Points along the readiness meter, in score terms: where each part of the journey moves the number.
const marks = [
  { at: FROM, label: "Baseline test", sub: "AI-free" },
  { at: 61, label: "Learning path", sub: "free, 6 weeks" },
  { at: TO, label: "Re-test", sub: "AI-free" },
];

const WIDE = "(min-width: 900px)";
const subscribe = (cb: () => void) => { const m = window.matchMedia(WIDE); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); };
const useWide = () => useSyncExternalStore(subscribe, () => window.matchMedia(WIDE).matches, () => false);

/**
 * Closing call to action, told with the product's own readiness meter: as the page scrolls,
 * the learner's score climbs from 48 to 74 and crosses the line employers hire from.
 * Pinned on wide screens; a still, finished meter on phones and with reduced motion.
 */
export function CtaParallax() {
  const reduce = useReducedMotion();
  const wide = useWide();
  if (reduce || !wide) return <CtaStatic />;
  return <CtaScene />;
}

function Eyebrow() {
  return <span style={{ fontSize: 14, color: "#4ade80", letterSpacing: ".08em", textTransform: "uppercase" }}>Free to start · about 30 minutes</span>;
}

function Headline({ size }: { size: string }) {
  return (
    <h2 style={{ fontSize: size, lineHeight: 1.04, letterSpacing: "-.03em", margin: 0 }}>
      Find out how ready you are, <span className="gt-d">then prove it.</span>
    </h2>
  );
}

function CtaScene() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const p = useSpring(scrollYProgress, { stiffness: 110, damping: 28, mass: 0.4 });

  // The score climbs through the middle of the scroll, then holds.
  const score = useTransform(p, [0.12, 0.78], [FROM, TO], { clamp: true });
  const [shown, setShown] = useState(FROM);
  useMotionValueEvent(score, "change", (v) => setShown(Math.round(v)));
  const ready = shown >= HIRE;

  const fill = useTransform(score, (v) => pos(v));
  const headOpacity = useTransform(p, [0, 0.1], [0.6, 1]);
  const headY = useTransform(p, [0, 0.12], [40, 0]);
  const numY = useTransform(p, [0, 1], [30, -30]); // the number floats slightly slower than the meter: depth
  const btnOpacity = useTransform(p, [0.8, 0.92], [0, 1]);
  const btnY = useTransform(p, [0.8, 0.92], [20, 0]);

  return (
    <div ref={ref} style={{ position: "relative", height: "280vh" }}>
      <div style={{ position: "sticky", top: 0, height: "100vh", overflow: "hidden", display: "flex", alignItems: "center" }}>
        <div className="wrap" style={{ maxWidth: 1100, width: "100%", display: "flex", flexDirection: "column", alignItems: "center", gap: 40, textAlign: "center" }}>
          <motion.div style={{ opacity: headOpacity, y: headY, display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
            <Eyebrow />
            <Headline size="clamp(40px,3.6vw,68px)" />
          </motion.div>

          <motion.div style={{ y: numY, display: "flex", alignItems: "baseline", gap: 14 }} aria-hidden="true">
            <span
              className={ready ? "gt-d" : undefined}
              style={{ fontSize: "clamp(120px,13vw,210px)", fontWeight: 600, letterSpacing: "-.05em", lineHeight: 0.9, fontVariantNumeric: "tabular-nums", color: ready ? undefined : "#fafafa", transition: "color .3s" }}
            >
              {shown}
            </span>
            <span style={{ fontSize: 22, color: "#a3a3a3" }}>/ 100</span>
          </motion.div>

          <Meter fill={fill} shown={shown} />

          <motion.div className="cta-btns" style={{ opacity: btnOpacity, y: btnY, display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
            <Buttons />
          </motion.div>
        </div>
      </div>
    </div>
  );
}

/** The readiness meter: 0 to 100, a hiring line at 70, and the three moments that move the score. */
function Meter({ fill, shown }: { fill: MotionValue<string> | string; shown: number }) {
  const ready = shown >= HIRE;
  return (
    <>
    {/* Stands in for the score above and the meter, which change while scrolling and repeat the steps. */}
    <p className="sr-only">Example: a readiness score rises from {FROM} to {TO} out of 100, above the {HIRE} or so that employers hire from. The steps are {marks.map((m) => `${m.label} (${m.sub})`).join(", ")}.</p>
    <div aria-hidden="true" style={{ width: "100%", maxWidth: 880, position: "relative", paddingTop: 34, paddingBottom: 58 }}>
      {/* hiring line label */}
      <span className="m-hire" style={{ position: "absolute", left: pos(HIRE), top: 0, transform: "translateX(-50%)", fontSize: 13, whiteSpace: "nowrap", color: ready ? "#4ade80" : "#a3a3a3", transition: "color .3s" }}>
        {ready ? "✓ Above the hiring line" : "Employers hire from about 70"}
      </span>
      <div style={{ position: "relative", height: 10, borderRadius: 99, background: "#1f1f1f", boxShadow: "inset 0 0 0 1px #2a2a2a" }}>
        <motion.div className="m-fill" style={{ width: fill, height: "100%", borderRadius: 99, background: "linear-gradient(90deg,#15803d,#22c55e 70%,#4ade80)", boxShadow: "0 0 24px rgba(74,222,128,.45)" }} />
        <span aria-hidden="true" className="m-hire" style={{ position: "absolute", left: pos(HIRE), top: -10, bottom: -10, width: 2, background: ready ? "#4ade80" : "#737373", transition: "background .3s" }} />
        {marks.map((m, i) => {
          const passed = shown >= m.at;
          return (
            <span key={m.label} aria-hidden="true" className={`m-dot m-dot-${i}`} style={{ position: "absolute", left: pos(m.at), top: "50%", width: 14, height: 14, borderRadius: 99, transform: "translate(-50%,-50%)", background: passed ? "#4ade80" : "#0a0a0a", boxShadow: `0 0 0 2px ${passed ? "#4ade80" : "#737373"}`, transition: "background .25s, box-shadow .25s" }} />
          );
        })}
      </div>
      {marks.map((m) => {
        const passed = shown >= m.at;
        return (
          <span key={m.label} className="m-lab" style={{ position: "absolute", left: pos(m.at), top: 62, transform: "translateX(-50%)", textAlign: "center", whiteSpace: "nowrap", opacity: passed ? 1 : 0.85, transition: "opacity .25s" }}>
            <span style={{ display: "block", fontSize: 15, fontWeight: 500, color: "#e5e5e5" }}>{m.label}</span>
            <span style={{ display: "block", fontSize: 13, color: "#a3a3a3" }}>{m.sub}</span>
          </span>
        );
      })}
      {/* Phones: the dots sit too close for labels under each one, so they are listed as a key instead. */}
      <ol className="m-key" aria-label="Steps">
        {marks.map((m) => (
          <li key={m.label} style={{ opacity: shown >= m.at ? 1 : 0.85 }}>
            <span style={{ display: "block", fontSize: 14, fontWeight: 500, color: "#e5e5e5" }}>{m.label}</span>
            <span style={{ display: "block", fontSize: 12, color: "#a3a3a3" }}>{m.sub}</span>
          </li>
        ))}
      </ol>
    </div>
    </>
  );
}

function CtaStatic() {
  return (
    <div className="wrap cta-static" style={{ maxWidth: 1100, display: "flex", flexDirection: "column", alignItems: "center", gap: 36, paddingTop: 110, paddingBottom: 110, textAlign: "center" }}>
      <Eyebrow />
      <Headline size="clamp(38px,8vw,60px)" />
      <div aria-hidden="true" style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
        <span className="gt-d" style={{ fontSize: "clamp(96px,26vw,150px)", fontWeight: 600, letterSpacing: "-.05em", lineHeight: 0.9 }}>{TO}</span>
        <span style={{ fontSize: 18, color: "#a3a3a3" }}>/ 100 · from {FROM}</span>
      </div>
      <div style={{ width: "100%", maxWidth: 560 }}><Meter fill={pos(TO)} shown={TO} /></div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}><Buttons /></div>
    </div>
  );
}

function Buttons() {
  return (
    <>
      <motion.span whileHover={{ y: -2 }} whileTap={{ scale: 0.96 }} style={{ display: "inline-flex" }}><Link className="btn" href="/sign-in">Get started</Link></motion.span>
      <motion.span whileHover={{ y: -2 }} whileTap={{ scale: 0.96 }} style={{ display: "inline-flex" }}><Link className="btn btn-k" href="/contact" style={{ boxShadow: "inset 0 0 0 1px #404040", color: "#fff" }}>Request a partner demo</Link></motion.span>
    </>
  );
}
