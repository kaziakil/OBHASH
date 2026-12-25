"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode, useSyncExternalStore } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";

export function Ic({ d, size = 14, stroke = "currentColor", sw = 2.4, fill = "none", style }: { d: string | string[]; size?: number; stroke?: string; sw?: number; fill?: string; style?: CSSProperties }) {
  const ds = Array.isArray(d) ? d : [d];
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={stroke} strokeWidth={sw} aria-hidden="true" style={style}>
      {ds.map((p) => <path key={p} d={p} />)}
    </svg>
  );
}

/** Pauses the movement that never stops by itself. Hidden when the visitor already asked for reduced motion. */
export function MotionToggle({ paused, onToggle }: { paused: boolean; onToggle: () => void }) {
  return (
    <button type="button" className="mo-btn" onClick={onToggle}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={paused ? "M8 5v14l11-7z" : "M6 5h4v14H6zM14 5h4v14h-4z"} /></svg>
      {paused ? "Play motion" : "Pause motion"}
    </button>
  );
}

export const P = {
  doc: ["M14 3H6v18h12V7z", "M14 3v4h4M9 13h6M9 17h4"],
  docS: ["M14 3H6v18h12V7z", "M14 3v4h4"],
  chat: "M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z",
  bars: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  bars3: "M4 20V10M10 20V4M16 20v-7",
  lock: ["M8 11V7a4 4 0 0 1 8 0v4", "M5 11h14v10H5z"],
  check: "M20 6L9 17l-5-5",
  alert: ["M12 8v5M12 17h.01", "M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0"],
  arrow: "M5 12h14M13 6l6 6-6 6",
  play: "M8 5v14l11-7z",
};

/** A made-up product screen. Screen readers get one sentence instead of its fake buttons and sample text. */
export function Mock({ alt, children }: { alt: string; children: ReactNode }) {
  return <><span className="sr-only">{alt}</span><div aria-hidden="true" style={{ display: "contents" }}>{children}</div></>;
}

// Splits a sentence into word spans so GSAP can reveal it word by word on scroll. Screen readers get the whole sentence.
export function Say({ children }: { children: ReactNode }) {
  const walk = (node: ReactNode, key = "k"): ReactNode => {
    if (typeof node === "string")
      return node.split(/(\s+)/).filter(Boolean).map((t, i) => (/^\s+$/.test(t) ? " " : <span className="w" key={`${key}${i}`}>{t}</span>));
    return node;
  };
  const arr = Array.isArray(children) ? children : [children];
  return (
    <p className="say" data-say>
      <span className="sr-only">{arr.map((c) => (typeof c === "string" ? c : (c as { props: { children: string } }).props.children)).join("")}</span>
      {arr.map((c, i) => {
        if (typeof c === "string") return <span key={i} aria-hidden="true">{walk(c, `s${i}`)}</span>;
        const el = c as { props: { className?: string; children: string } };
        return <span key={i} aria-hidden="true" className={el.props.className}>{walk(el.props.children, `g${i}`)}</span>;
      })}
    </p>
  );
}

/**
 * Opens and closes to the height of its content. Not `height: "auto"`: Motion measures that, and then puts the page back
 * where it was. That stopped "Discover features" halfway, and lost the place on the page after Back.
 */
function Fold({ duration, children }: { duration: number; children: ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.div initial={{ gridTemplateRows: "0fr" }} animate={{ gridTemplateRows: "1fr" }} exit={{ gridTemplateRows: "0fr" }} transition={{ duration: reduce ? 0 : duration, ease: [0.22, 1, 0.36, 1] }} style={{ display: "grid" }}>
      <div style={{ overflow: "hidden", minHeight: 0 }}>{children}</div>
    </motion.div>
  );
}

export function Faq({ items }: { items: [string, string][] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="faq" style={{ width: "100%" }}>
      {items.map(([q, a], i) => (
        <motion.div key={q} className={`fq${open === i ? " open" : ""}`} initial={{ y: 18 }} whileInView={{ y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={{ duration: 0.5, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] }}>
          <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>{q}</button>
          <AnimatePresence initial={false}>
            {open === i && (
              <Fold duration={0.3}><p>{a}</p></Fold>
            )}
          </AnimatePresence>
        </motion.div>
      ))}
    </div>
  );
}

export function Cursor({ left, top }: { left: number; top: number }) {
  return (
    <svg className="cur" aria-hidden="true" style={{ left, top }} width="26" height="26" viewBox="0 0 24 24">
      <path d="M4 2l15 7-6.5 2.2L10 18z" fill="#0a0a0a" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

export function SHead({ step, children, dark }: { step: number; children: ReactNode; dark?: boolean }) {
  return (
    <div className="shead" data-shead>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "6px 14px", borderRadius: 99, fontSize: 14, letterSpacing: ".02em", color: dark ? "#a3a3a3" : "#525252", boxShadow: `inset 0 0 0 1px ${dark ? "#262626" : "#e5e5e5"}` }}>
        <span aria-hidden="true" style={{ width: 6, height: 6, borderRadius: 99, background: dark ? "#4ade80" : "#15803d" }} />Step {step} of 3
      </span>
      <h2>{children}</h2>
    </div>
  );
}

// Screens too short for the pinned sections, which is also what 200% zoom looks like: pinned content below the
// fold could never be scrolled into view. The same query unpins them in landing-v4.css; keep the two in step.
const SHORT = "(max-height:560px), (max-width:900px) and (max-height:640px), (min-width:561px) and (max-width:900px) and (max-height:920px)";
const subscribeShort = (cb: () => void) => { const m = window.matchMedia(SHORT); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); };
const useShortScreen = () => useSyncExternalStore(subscribeShort, () => window.matchMedia(SHORT).matches, () => false);

// A second scroll-driven pattern for the dark section: big type on the left, a changing visual on the right,
// and segmented progress bars on top. Different from the accordion stack used in the other two sections.
export function Reel({ items }: { items: { label: string; text: string; link?: ReactNode; visual: ReactNode }[] }) {
  const n = items.length;
  const track = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(0);
  const short = useShortScreen();
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: track, offset: ["start 20%", "end 80%"] });
  useMotionValueEvent(scrollYProgress, "change", (v) => { if (!short) setOpen(Math.min(n - 1, Math.max(0, Math.floor(v * n * 0.999)))); });
  const go = (i: number) => {
    if (short) { setOpen(i); return; }
    const el = track.current;
    if (!el) return;
    const total = el.offsetHeight - window.innerHeight * 0.6;
    const top = el.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.2;
    window.scrollTo({ top: top + (total * (i + 0.5)) / n, behavior: reduce ? "auto" : "smooth" });
  };
  return (
    <div ref={track} className="reel" style={{ height: `${n * 60 + 40}vh`, position: "relative" }}>
      <div className="reel-stick" style={{ position: "sticky", top: "16vh", display: "flex", flexDirection: "column", gap: 44 }}>
        <div className="reel-bars" style={{ display: "flex", gap: 10 }} aria-hidden="true">
          {items.map((_, i) => {
            const seg = useTransform(scrollYProgress, [i / n, (i + 1) / n], [0, 1], { clamp: true }); // eslint-disable-line react-hooks/rules-of-hooks
            return (
              <span key={i} style={{ flex: 1, height: 3, borderRadius: 2, background: "#262626", overflow: "hidden", position: "relative" }}>
                <motion.span style={{ position: "absolute", inset: 0, background: "#4ade80", transformOrigin: "left", scaleX: seg }} />
              </span>
            );
          })}
        </div>
        <div className="g2" style={{ display: "grid", gridTemplateColumns: "minmax(0,1.1fr) minmax(0,.9fr)", gap: 56, alignItems: "center" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {items.map((it, i) => (
              <div key={it.label} className={`reel-item${open === i ? " on" : ""}`}>
                <button type="button" className="reel-t" onClick={() => go(i)} aria-expanded={open === i} style={{ all: "unset", cursor: "pointer", display: "flex", alignItems: "baseline", gap: 18, opacity: open === i ? 1 : 0.62, transition: "opacity .4s", fontSize: "clamp(34px,3vw,56px)", letterSpacing: "-.035em", lineHeight: 1.1 }}>
                  <span className="reel-n" style={{ fontSize: 15, letterSpacing: ".08em", color: "#4ade80" }}>{String(i + 1).padStart(2, "0")}</span>{it.label}
                </button>
                <AnimatePresence initial={false}>
                  {open === i && (
                    <Fold duration={0.4}>
                      <div className="reel-body" style={{ padding: "16px 0 14px 48px", display: "flex", flexDirection: "column", gap: 14 }}>
                        <p style={{ margin: 0, fontSize: 18, lineHeight: 1.6, color: "#a3a3a3", maxWidth: 520 }}>{it.text}</p>
                        {it.link}
                      </div>
                    </Fold>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>
          <div style={{ position: "relative", minHeight: 360 }}>
            <AnimatePresence mode="wait">
              <motion.div key={open} initial={{ y: 16 }} animate={{ y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                style={{ borderRadius: 14, background: "#141414", boxShadow: "0 0 0 1px #262626", fontSize: 15, overflow: "hidden" }}>
                {items[open].visual}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}

// Third scroll pattern: the section pins and a row of large cards slides sideways as you scroll.
export function Rail({ items }: { items: { label: string; text: string; link?: ReactNode; visual: ReactNode }[] }) {
  const n = items.length;
  const track = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const [shift, setShift] = useState(0);
  const [cur, setCur] = useState(0);
  const { scrollYProgress } = useScroll({ target: track, offset: ["start start", "end end"] });
  const x = useTransform(scrollYProgress, (v) => -v * shift);
  const bar = useSpring(scrollYProgress, { stiffness: 120, damping: 26, mass: 0.2 });
  useMotionValueEvent(scrollYProgress, "change", (v) => setCur(Math.min(n - 1, Math.round(v * (n - 1)))));
  useEffect(() => {
    // Distance that brings the last card's right edge to the row's right padding.
    const m = () => {
      const r = row.current, cards = r?.querySelectorAll<HTMLElement>(".rail-card"), last = cards?.[cards.length - 1];
      if (!r || !last) return;
      const pad = parseFloat(getComputedStyle(r).paddingRight) || 0;
      // Both rects move with the current x, so their difference is the true remaining distance.
      setShift(Math.max(0, last.getBoundingClientRect().right - r.getBoundingClientRect().right + pad));
    };
    m();
    const t = setTimeout(m, 600);
    window.addEventListener("resize", m);
    return () => { clearTimeout(t); window.removeEventListener("resize", m); };
  }, []);
  return (
    <div ref={track} className="rail" style={{ height: `${n * 70 + 30}vh`, position: "relative" }}>
      <div className="rail-stick" style={{ position: "sticky", top: 0, height: "100vh", display: "flex", flexDirection: "column", justifyContent: "center", gap: 36, overflow: "hidden", width: "100vw", marginLeft: "calc(50% - 50vw)", ["--pad" as string]: "max(40px, calc((100vw - 1200px) / 2))" }}>
        <div className="rail-bar" style={{ display: "flex", alignItems: "center", gap: 18, padding: "0 var(--pad)" }}>
          <span style={{ fontSize: 15, fontVariantNumeric: "tabular-nums", color: "#166534", fontWeight: 600 }}>{String(cur + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}</span>
          <span style={{ flex: 1, height: 2, background: "#e5e5e5", borderRadius: 2, position: "relative", overflow: "hidden" }}>
            <motion.span style={{ position: "absolute", inset: 0, background: "#15803d", transformOrigin: "left", scaleX: bar }} />
          </span>
        </div>
        <motion.div ref={row} className="rail-row" style={{ x, display: "flex", gap: 24, width: "100%", boxSizing: "border-box", padding: "0 var(--pad)" }}>
          {items.map((it, i) => (
            <div key={it.label} className="rail-card" style={{ flex: "0 0 min(820px, 78vw)", borderRadius: 28, padding: 36, boxSizing: "border-box", display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 32, alignItems: "center", minHeight: 400, background: i === n - 1 ? "#0a0a0a" : i === 1 ? "linear-gradient(150deg,#f0fdf4,#dcfce7)" : "linear-gradient(150deg,#fefce8,#f0fdf4)", color: i === n - 1 ? "#fafafa" : "#0a0a0a", boxShadow: "0 0 0 1px rgba(0,0,0,.06), 0 40px 80px -50px rgba(10,60,30,.5)" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <span style={{ fontSize: 15, letterSpacing: ".08em", color: i === n - 1 ? "#4ade80" : "#166534" }}>{String(i + 1).padStart(2, "0")}</span>
                <h3 style={{ fontSize: "clamp(32px,2.6vw,48px)", lineHeight: 1.08 }}>{it.label}</h3>
                <p style={{ margin: 0, fontSize: 18, lineHeight: 1.6, color: i === n - 1 ? "#a3a3a3" : "#525252" }}>{it.text}</p>
                {it.link}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 12, fontSize: 16 }}>{it.visual}</div>
            </div>
          ))}
          <span aria-hidden="true" style={{ flex: "0 0 var(--pad)" }} />
        </motion.div>
      </div>
    </div>
  );
}

// Footer wordmark tied to scroll: letters rise in one by one as you scroll down to it, and sink back as you scroll up.
export function Wordmark({ text }: { text: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  const p = useSpring(scrollYProgress, { stiffness: 140, damping: 24, mass: 0.3 });
  const n = text.length;
  return (
    <div ref={ref} aria-hidden="true" style={{ containerType: "inline-size", marginTop: 40 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "23.2cqw", fontWeight: 800, letterSpacing: "-.045em", lineHeight: 0.8, color: "#4ade80", overflow: "hidden", paddingTop: "0.06em" }}>
        {text.split("").map((ch, i) => <Letter key={i} ch={ch} p={p} from={(i / n) * 0.5} to={(i / n) * 0.5 + 0.5} />)}
      </div>
    </div>
  );
}

function Letter({ ch, p, from, to }: { ch: string; p: MotionValue<number>; from: number; to: number }) {
  const y = useTransform(p, [from, to], ["105%", "0%"]);
  const opacity = useTransform(p, [from, from + (to - from) * 0.4], [0, 1]);
  return <motion.span style={{ display: "inline-block", y, opacity }}>{ch}</motion.span>;
}

// Stacking cards: each topic pins a little lower than the last, and covered cards shrink back (no dimming, it hurts text contrast) as the next arrives.
export function StackCards({ items }: { items: { label: string; text: string; link?: ReactNode; visual: ReactNode }[] }) {
  const n = items.length;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18vh", paddingBottom: "8vh" }}>
      {items.map((it, i) => <StackCard key={it.label} i={i} n={n} it={it} />)}
    </div>
  );
}

function StackCard({ i, n, it }: { i: number; n: number; it: { label: string; text: string; link?: ReactNode; visual: ReactNode } }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 1], [1, 1 - (n - i) * 0.035]);
  return (
    <div ref={ref} style={{ position: "sticky", top: `calc(14vh + ${i * 26}px)` }}>
      <motion.div className="sc g2" style={{ scale, transformOrigin: "50% 0%", position: "relative", borderRadius: 22, background: "#fff", boxShadow: "0 0 0 1px #e5e5e5, 0 -20px 50px -30px rgba(0,0,0,.18)", padding: 40, display: "grid", gridTemplateColumns: "minmax(0,.9fr) minmax(0,1.1fr)", gap: 48, alignItems: "center", minHeight: 380, overflow: "hidden" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <span style={{ fontSize: 15, color: "#166534", letterSpacing: ".08em" }}>{String(i + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}</span>
          <h3 style={{ fontSize: "clamp(32px,2.6vw,48px)", lineHeight: 1.08 }}>{it.label}</h3>
          <p style={{ margin: 0, fontSize: 18, lineHeight: 1.6, color: "#525252", maxWidth: 440 }}>{it.text}</p>
          {it.link}
        </div>
        <div style={{ borderRadius: 14, background: "#fafafa", boxShadow: "inset 0 0 0 1px #ededed", fontSize: 15, overflow: "hidden" }}>{it.visual}</div>
      </motion.div>
    </div>
  );
}
