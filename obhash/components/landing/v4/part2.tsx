"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { Faq, Ic } from "./bits";
import { Logo } from "./hero";

type Lg = [string, string, string, string?];
const top: Lg[] = [["O*NET", "#15803d", "#fff"], ["ESCO", "#fef3c7", "#78350f"], ["Lightcast", "#0a0a0a", "#fff"], ["Public job posts", "#bbf7d0", "#14532d"], ["Open courseware", "#4ade80", "#0a0a0a"], ["ESCO skills", "#dcfce7", "#14532d"]];
const bot: Lg[] = [["bKash", "#0a0a0a", "#4ade80"], ["Nagad", "#166534", "#fff"], ["Rocket", "#dcfce7", "#14532d"], ["UddoktaPay", "#fafafa", "#0a0a0a", "inset 0 0 0 1px #e5e5e5"], ["Card", "#fde68a", "#78350f"], ["Internet banking", "#15803d", "#fff"]];

function Row({ items, rev }: { items: Lg[]; rev?: boolean }) {
  const track = (k: number) => (
    <div className="mq-t" data-mqt key={k}>
      {items.map(([n, bg, c, sh]) => <span key={n} className="lg" style={{ background: bg, color: c, boxShadow: sh }}>{n}</span>)}
    </div>
  );
  return <div className="mq" data-mq={rev ? "r" : "f"} aria-hidden="true">{track(0)}{track(1)}</div>;
}

const feats: [string | string[], string][] = [
  ["M14 3H6v18h12V7z", "CV skill extraction, "], ["M4 20V10M10 20V4M16 20v-7", "demand-ranked skills, "], ["M4 6h16M4 12h10M4 18h7", "learning paths, "],
  ["M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z", "a Socratic coach, "], [["M9 3h6v11H9z", "M5 11a7 7 0 0 0 14 0"], "voice interviews, "], [["M5 11h14v10H5z", "M8 11V7a4 4 0 0 1 8 0v4"], "AI-free tests, "],
  ["M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z", "integrity checks, "], ["M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1", "public proof links, "], ["M3 7h18v13H3z", "job matches by fit, "], ["M7 2h10v20H7z", "works on any phone"],
];

const faqs: [string, string][] = [
  ["What do I need to start?", "One CV, as a PDF or a phone photo, and about 15 minutes. No card needed."],
  ["Is it really free?", "Learning is free. You pay only for a verified re-assessment (৳499 once) or for Plus (৳299 a month)."],
  ["How do you know the score is AI-free?", "The coach is locked during any test that counts. Tab, paste and optional webcam checks run, and the report states that both tests were AI-free."],
  ["Who can see my results?", "Only people you share your link with, and employers you opt in to. Your data stays yours."],
  ["Can I pay with bKash or Nagad?", "Yes, and with Rocket, a card or internet banking. The pass unlocks only after the payment is verified."],
];

const fl = { color: "#d4d4d4", textDecoration: "none" } as const;
const col = { display: "flex", flexDirection: "column", gap: 9 } as const;
const ease = [0.22, 1, 0.36, 1] as const;

export function Part2() {
  return (
    <>
      <section style={{ padding: "100px 0 140px", borderTop: "1px solid #ededed" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 72 }}>
          <h3 data-reveal style={{ fontSize: "clamp(40px,3.2vw,64px)", lineHeight: 1.12, textAlign: "center", maxWidth: 680, margin: "0 auto", padding: "0 24px" }}>Open skills data plus the payments people already use.</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }} role="img" aria-label="Data sources and payment partners: O*NET, ESCO, Lightcast Open Skills, public job posts, open courseware, bKash, Nagad, Rocket, UddoktaPay, card and internet banking">
            <Row items={top} /><Row items={bot} rev />
          </div>
          <div className="wrap" style={{ display: "flex", flexDirection: "column", gap: 40, alignItems: "center" }}>
            <p className="inl" data-reveal>
              {feats.map(([d, t]) => <span key={t}><Ic d={d} size={20} stroke="#15803d" sw={2} />{t}</span>)}
            </p>
            <div data-reveal style={{ width: "100%", maxWidth: 860, boxSizing: "border-box", background: "#0a0a0a", color: "#fafafa", borderRadius: 12, padding: "10px 10px 10px 22px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
              <span style={{ fontSize: 15 }}>All the essentials to go from CV to a verified score</span>
              <motion.span whileHover={{ y: -2 }} whileTap={{ scale: 0.96 }} style={{ display: "inline-flex" }}><Link className="btn btn-w" href="/docs" style={{ height: 32, fontSize: 14 }}>Discover features</Link></motion.span>
            </div>
          </div>
        </div>
      </section>

      <section style={{ padding: "40px 0 160px" }}>
        <div className="wrap" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
          <h3 data-reveal style={{ fontSize: "clamp(32px,2.4vw,48px)" }}>Frequently asked questions</h3>
          <Faq items={faqs} />
        </div>
      </section>

      <section data-cta style={{ position: "relative", background: "#0a0a0a", color: "#fafafa", overflow: "hidden" }}>
        <div aria-hidden="true" data-glow style={{ position: "absolute", left: "-10%", top: 0, width: "70%", height: 900, background: "radial-gradient(closest-side,rgba(21,128,61,.5),rgba(21,128,61,0))" }} />
        <div className="wrap g2" style={{ maxWidth: 1400, position: "relative", display: "grid", gridTemplateColumns: "minmax(0,.8fr) minmax(0,1.2fr)", gap: 48, alignItems: "center", paddingTop: 120, paddingBottom: 120 }}>
          <div data-reveal style={{ display: "flex", flexDirection: "column", gap: 22 }}>
            <h4 style={{ fontSize: "clamp(40px,3.1vw,60px)", lineHeight: 1.1 }}>Find out how ready you are today</h4>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <motion.span whileHover={{ y: -2 }} whileTap={{ scale: 0.96 }} style={{ display: "inline-flex" }}><Link className="btn" href="/sign-in">Get started</Link></motion.span>
              <motion.span whileHover={{ y: -2 }} whileTap={{ scale: 0.96 }} style={{ display: "inline-flex" }}><Link className="btn btn-k" href="/sign-in" style={{ boxShadow: "inset 0 0 0 1px #404040", color: "#fff" }}>Request a partner demo</Link></motion.span>
            </div>
          </div>
          <div data-dash style={{ background: "#fff", color: "#0a0a0a", borderRadius: 14, overflow: "hidden", boxShadow: "0 40px 80px -30px rgba(0,0,0,.7)", display: "flex", minHeight: 360, fontSize: 14 }}>
            <div style={{ width: 160, flex: "none", borderRight: "1px solid #e5e5e5", padding: "16px 12px", display: "flex", flexDirection: "column", gap: 6, background: "#fafafa" }}>
              <span style={{ fontWeight: 600, fontSize: 13, letterSpacing: ".08em", marginBottom: 8 }}>OBHASH</span>
              {["CV and skills", "Readiness", "Learning path", "Coach", "Uplift report"].map((n) => <span key={n} style={{ padding: "7px 9px", borderRadius: 7, ...(n === "Readiness" ? { background: "#dcfce7", color: "#14532d", fontWeight: 500 } : {}) }}>{n}</span>)}
            </div>
            <div style={{ flex: 1, padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><span style={{ fontSize: 17, fontWeight: 600 }}>Readiness · Junior Data Analyst</span><span style={{ padding: "3px 8px", borderRadius: 99, background: "#dcfce7", color: "#14532d" }}>74 / 100</span></div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10 }}>
                <div style={{ borderRadius: 10, boxShadow: "inset 0 0 0 1px #e5e5e5", padding: 12 }}><div style={{ color: "#525252" }}>Before</div><div style={{ fontSize: 24, fontWeight: 600 }}>48</div></div>
                <div style={{ borderRadius: 10, boxShadow: "inset 0 0 0 1px #e5e5e5", padding: 12 }}><div style={{ color: "#525252" }}>After</div><div style={{ fontSize: 24, fontWeight: 600 }}>74</div></div>
                <div style={{ borderRadius: 10, background: "#15803d", color: "#fff", padding: 12 }}><div style={{ color: "#dcfce7" }}>Uplift</div><div style={{ fontSize: 24, fontWeight: 600 }}>+26</div></div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {[["Junior Data Analyst", 86], ["Reporting Assistant", 81], ["Data Intern", 78]].map(([n, v], i) => (
                  <motion.div key={n} initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: 0.3 + i * 0.12, duration: 0.5, ease }} style={{ display: "flex", justifyContent: "space-between", padding: "9px 0", borderBottom: i < 2 ? "1px solid #e5e5e5" : 0 }}><span>{n}</span><b>{v}% fit</b></motion.div>
                ))}
              </div>
            </div>
          </div>
        </div>
        <footer style={{ position: "relative", borderTop: "1px solid #262626" }}>
          <div className="wrap" style={{ maxWidth: 1400, paddingTop: 48, paddingBottom: 32, display: "flex", flexDirection: "column", gap: 40 }}>
            <div className="g2" style={{ display: "grid", gridTemplateColumns: "minmax(0,1.5fr) repeat(4,minmax(0,1fr))", gap: 32, fontSize: 14 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, alignSelf: "flex-start" }}><Logo s={18} /><span style={{ fontWeight: 600, letterSpacing: ".08em" }}>OBHASH</span></div>
              <div style={col}><span style={{ color: "#737373" }}>Product</span><Link href="/sign-in" style={fl}>Gap report</Link><Link href="/sign-in" style={fl}>Coach</Link><Link href="/plans" style={fl}>Pricing</Link></div>
              <div style={col}><span style={{ color: "#737373" }}>Partners</span><Link href="/sign-in" style={fl}>Universities</Link><Link href="/sign-in" style={fl}>Employers</Link></div>
              <div style={col}><span style={{ color: "#737373" }}>Resources</span><Link href="/docs" style={fl}>Docs</Link><Link href="/docs/architecture" style={fl}>Scoring method</Link><Link href="/verify/nadia-jda-1" style={fl}>Verify a result</Link></div>
              <div style={col}><span style={{ color: "#737373" }}>Legal</span><Link href="/settings" style={fl}>Privacy</Link><a href="#" style={fl}>Terms</a></div>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12, fontSize: 13, color: "#737373" }}><span>Contact us</span><span>© 2026 OBHASH · Sample data throughout</span></div>
          </div>
        </footer>
      </section>
    </>
  );
}
