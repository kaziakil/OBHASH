"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Ic, P } from "./bits";

const ease = [0.22, 1, 0.36, 1] as const;
const Logo = ({ s = 20 }: { s?: number }) => (
  <svg width={s} height={s} viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="10" fill="#15803d" /><circle cx="19" cy="21" r="9.5" fill="none" stroke="#fff" strokeWidth="5" /><rect x="27" y="6" width="7" height="7" fill="#fff" /></svg>
);
export { Logo };

const Chev = () => <svg width="8" height="8" viewBox="0 0 10 10" aria-hidden="true"><path d="M1 3l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>;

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
  useEffect(() => {
    const f = () => setStuck(window.scrollY > 24);
    f();
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);
  return (
    <motion.header className={`hdr${stuck ? " stuck" : ""}`} initial={{ y: -24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.6, ease }}>
      <div className="wrap" style={{ maxWidth: 1600, height: stuck ? 52 : 60, display: "flex", alignItems: "center", gap: 32, transition: "height .25s" }}>
        <Link href="/" style={{ display: "flex", alignItems: "center", gap: 8, color: "#0a0a0a", textDecoration: "none" }}><Logo /><span style={{ fontWeight: 600, fontSize: 14, letterSpacing: ".08em" }}>OBHASH</span></Link>
        <nav className="navlinks" aria-label="Main" style={{ display: "flex", gap: 26, margin: "0 auto" }}>
          <a className="navl" href="#gap">Features</a>
          <Link className="navl" href="/plans">Pricing</Link>
          <Link className="navl" href="/sign-in">Partners<Chev /></Link>
          <Link className="navl" href="/docs">Resources<Chev /></Link>
        </nav>
        <div style={{ display: "flex", gap: 14, alignItems: "center", marginLeft: "auto" }}>
          <Link className="navl" href="/sign-in">Log in</Link>
          <motion.span whileHover={{ y: -1 }} whileTap={{ scale: 0.96 }} style={{ display: "inline-flex" }}><Link className="btn btn-w" href="/sign-in" style={{ height: 32, fontSize: 14, padding: "0 12px" }}>Get started</Link></motion.span>
        </div>
      </div>
    </motion.header>
  );
}

const words = "The job-readiness score you earn without AI.".split(" ");

export function Hero() {
  return (
    <section data-hero style={{ position: "relative", background: "linear-gradient(180deg,#fff 0%,#f6f7f6 100%)", overflow: "hidden", marginTop: -60 }}>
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
      <div style={{ height: 60 }} />
      <div className="wrap hero-g" style={{ maxWidth: 1600, display: "grid", gridTemplateColumns: "minmax(0,1.35fr) minmax(0,.8fr) minmax(0,.8fr)", minHeight: 780, position: "relative", zIndex: 2 }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "flex-end", paddingBottom: 120 }}>
          <h1 style={{ fontSize: "clamp(44px,3.5vw,72px)", lineHeight: 1.06 }} aria-label="The job-readiness score you earn without AI.">
            {words.map((w, i) => (
              <span key={i} aria-hidden="true" style={{ display: "inline-block", overflow: "hidden", verticalAlign: "top", paddingBottom: "0.08em" }}>
                <motion.span style={{ display: "inline-block" }} initial={{ y: "105%" }} animate={{ y: 0 }} transition={{ duration: 0.8, delay: 0.25 + i * 0.07, ease }}>{w}&nbsp;</motion.span>
              </span>
            ))}
          </h1>
        </div>
        <div />
        <motion.div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "80px 0 120px" }} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.7, ease }}>
          <p style={{ margin: 0, fontSize: "clamp(22px,1.5vw,30px)", lineHeight: 1.35, letterSpacing: "-.02em" }}>Check your job-readiness using a CV instead of guesswork.</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 16, alignItems: "flex-start" }}>
            <p style={{ margin: 0, fontSize: 17, lineHeight: 1.6, color: "#525252", maxWidth: 300 }}>Your score should prove what you can do, not what your chatbot can do.</p>
            <motion.span whileHover={{ y: -2 }} whileTap={{ scale: 0.96 }} style={{ display: "inline-flex" }}><Link className="btn" href="/sign-in">Check my readiness</Link></motion.span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
