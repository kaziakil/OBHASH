"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { HeaderAuth } from "@/components/landing/v4/header-auth";
import { Ic, MotionToggle, P } from "./bits";

const ease = [0.22, 1, 0.36, 1] as const;
const Logo = ({ s = 20 }: { s?: number }) => (
  <svg width={s} height={s} viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="10" fill="#15803d" /><circle cx="19" cy="21" r="9.5" fill="none" stroke="#fff" strokeWidth="5" /><rect x="27" y="6" width="7" height="7" fill="#fff" /></svg>
);
export { Logo };


type CubeDef = { cls: string; style: React.CSSProperties; icon: React.ReactNode; inner?: number; speed: number };
const cubes: CubeDef[] = [
  { cls: "c1", speed: 0.5, style: { left: "52%", top: 110, ["--face" as string]: "linear-gradient(145deg,#dcfce7,#86efac)", ["--side" as string]: "#4ade80", transform: "rotateX(42deg) rotateY(-10deg) rotateZ(-36deg)" }, icon: <Ic d={P.doc} size={30} stroke="#15803d" sw={2.2} /> },
  { cls: "c2", speed: 0.9, style: { left: "62%", top: 300, width: 128, height: 128, ["--face" as string]: "linear-gradient(145deg,#fef3c7,#fcd34d)", ["--side" as string]: "#d97706", transform: "rotateX(50deg) rotateY(14deg) rotateZ(-22deg)" }, inner: 62, icon: <Ic d={P.chat} size={26} stroke="#92400e" sw={2.2} /> },
  { cls: "c3", speed: 0.3, style: { left: "38%", top: 330, width: 168, height: 168, ["--face" as string]: "linear-gradient(145deg,#4ade80,#15803d)", ["--side" as string]: "#14532d", transform: "rotateX(38deg) rotateY(-18deg) rotateZ(-48deg)" }, inner: 78, icon: <Ic d={P.bars} size={32} stroke="#15803d" sw={2.2} /> },
  { cls: "c4", speed: 1.1, style: { left: "37%", top: 610, width: 132, height: 132, ["--face" as string]: "linear-gradient(145deg,#fff,#dcfce7)", ["--side" as string]: "#86efac", transform: "rotateX(46deg) rotateY(8deg) rotateZ(-30deg)" }, inner: 62, icon: <Ic d={P.lock} size={26} stroke="#15803d" sw={2.2} /> },
  { cls: "c5", speed: 0.7, style: { left: "50%", top: 560, width: 146, height: 146, ["--face" as string]: "linear-gradient(145deg,#404040,#0a0a0a)", ["--side" as string]: "#000", transform: "rotateX(40deg) rotateY(-12deg) rotateZ(-40deg)" }, inner: 68, icon: <Ic d={P.check} size={30} stroke="#15803d" sw={2.8} /> },
];

export function Header() {
  const [stuck, setStuck] = useState(false);
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    if (!menu) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setMenu(false); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [menu]);
  useEffect(() => {
    const f = () => setStuck(window.scrollY > 24);
    f();
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);
  return (
    <motion.header className={`hdr${stuck ? " stuck" : ""}`} initial={{ y: -24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.6, ease }}>
      <div className="wrap hdr-in" style={{ maxWidth: 1600, height: stuck ? 64 : 76, display: "flex", alignItems: "center", gap: 32, transition: "height .25s" }}>
        <Link href="/" aria-label="OBHASH home" style={{ display: "flex", alignItems: "center" }}><Image className="hdr-logo" src="/brand/obhash-logo-primary.svg" alt="OBHASH" width={173} height={32} priority /></Link>
        <nav className="navlinks" aria-label="Main" style={{ display: "flex", gap: 26, marginLeft: "auto", paddingRight: 10, borderRight: "1px solid #e5e5e5", marginRight: -8 }}>
          <Link className="navl" href="/pricing">Pricing</Link>
          <Link className="navl" href="/docs">Docs</Link>
        </nav>
        <div className="hdr-act" style={{ display: "flex", gap: 14, alignItems: "center" }}>
          <HeaderAuth />
          <button type="button" className="hdr-burger" aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} aria-controls="mobile-nav" onClick={() => setMenu((m) => !m)}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              {menu ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </div>
      {menu && (
        <nav id="mobile-nav" className="hdr-menu" aria-label="Mobile">
          <Link href="/pricing" onClick={() => setMenu(false)}>Pricing</Link>
          <Link href="/docs" onClick={() => setMenu(false)}>Docs</Link>
        </nav>
      )}
    </motion.header>
  );
}

const words = "Find the missing skills for the job you want.".split(" ");

const heroSteps = [
  { label: "Upload your CV", icon: P.doc, face: "linear-gradient(145deg,#ecfdf5,#bbf7d0)", side: "#4ade80", stroke: "#15803d" },
  { label: "Learn free, with an AI coach", icon: P.chat, face: "linear-gradient(145deg,#fef3c7,#fcd34d)", side: "#d97706", stroke: "#92400e" },
  { label: "Prove it in an AI-free test", icon: P.lock, face: "linear-gradient(145deg,#404040,#0a0a0a)", side: "#000", stroke: "#4ade80" },
];

export function Hero({ paused, onToggle }: { paused: boolean; onToggle: () => void }) {
  return (
    <section data-hero style={{ position: "relative", background: "linear-gradient(180deg,#fff 0%,#f6f7f6 100%)", overflow: "hidden", marginTop: -76 }}>
      <div className="hero-art" aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        <div className="pillar" data-pillar />
        <div className="scene" data-scene>
          {cubes.map((c) => (
            <div key={c.cls} className={`cube ${c.cls}`} data-cube data-speed={c.speed} style={c.style}>
              {Array.from({ length: 9 }, (_, i) => <i key={i} />)}
              <b><span style={c.inner ? { width: c.inner, height: c.inner } : undefined}>{c.icon}</span></b>
            </div>
          ))}
        </div>
      </div>
      <div style={{ height: 76 }} />
      <div className="wrap hero-g" style={{ maxWidth: 1600, display: "grid", gridTemplateColumns: "minmax(0,1.35fr) minmax(0,.8fr) minmax(0,.8fr)", minHeight: 780, position: "relative", zIndex: 2 }}>
        <div className="hero-h" style={{ display: "flex", flexDirection: "column", justifyContent: "flex-end", paddingBottom: 120 }}>
          <h1 style={{ fontSize: "clamp(44px,3.5vw,72px)", lineHeight: 1.06 }}>
            {/* Desktop and mobile headlines differ; CSS shows one, and display:none also hides the other from screen readers. */}
            <span className="hero-h-desk">
            <span className="sr-only">Find the missing skills for the job you want.</span>
            {words.map((w, i) => [
              w === "for" ? <br key="br" /> : null,
              <span key={i} aria-hidden="true" style={{ display: "inline-block", overflow: "hidden", verticalAlign: "top", paddingBottom: "0.08em" }}>
                <motion.span style={{ display: "inline-block" }} initial={{ y: "105%" }} animate={{ y: 0 }} transition={{ duration: 0.8, delay: 0.25 + i * 0.07, ease }}>{w}&nbsp;</motion.span>
              </span>,
            ])}
            </span>
            <motion.span className="hero-h-mob" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.25, ease }}>Find the missing skills for the job you want.</motion.span>
          </h1>
        </div>
        <div />
        <motion.div className="hero-side" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "80px 0 120px" }} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.7, ease }}>
          <p className="hero-sub" style={{ margin: 0, fontSize: "clamp(22px,1.5vw,30px)", lineHeight: 1.35, letterSpacing: "-.02em" }}>Upload your CV, close your skill gaps for free, then prove it.</p>
          {/* Phones only: the desktop cubes are hidden there, so the three steps are spelled out instead. */}
          <ol className="hero-steps" aria-label="How it works">
            {heroSteps.map((st, i) => (
              <li key={st.label} style={{ ["--face" as string]: st.face, ["--side" as string]: st.side }}>
                <span className="hs-tile"><Ic d={st.icon} size={20} stroke={st.stroke} sw={2.2} /></span>
                <span className="hs-n">{i + 1}</span>
                <span className="hs-t">{st.label}</span>
              </li>
            ))}
          </ol>
          <div style={{ display: "flex", flexDirection: "column", gap: 16, alignItems: "flex-start" }}>
            <p className="hero-ai" style={{ margin: 0, fontSize: 17, lineHeight: 1.6, color: "#525252", maxWidth: 300 }}>AI can coach you while you learn.</p>
            <motion.span whileHover={{ y: -2 }} whileTap={{ scale: 0.96 }} style={{ display: "inline-flex" }}><Link className="btn" href="/sign-in">Check my readiness</Link></motion.span>
          </div>
        </motion.div>
        <MotionToggle paused={paused} onToggle={onToggle} className="mo-hero" />
      </div>
    </section>
  );
}
