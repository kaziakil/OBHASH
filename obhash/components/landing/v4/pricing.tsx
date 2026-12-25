"use client";

import Link from "next/link";
import { useState } from "react";
import { MotionConfig, motion } from "motion/react";
import "./landing-v4.css";
import { Faq, Ic, P } from "./bits";
import { Header } from "./hero";
import { SiteFooter } from "./panels";
import { DAILY_INTERVIEWS } from "@/lib/interview/shared";

const ease = [0.22, 1, 0.36, 1] as const;
const taka = (n: number) => `৳${n.toLocaleString("en-US")}`;

type Plan = { name: string; price: (yearly: boolean) => string; unit: (yearly: boolean) => string; note?: (yearly: boolean) => string; blurb: string; features: string[]; cta: string; dark?: boolean };
const plans: Plan[] = [
  { name: "Free", price: () => taka(0), unit: () => "forever", blurb: "Find your gaps and start learning.", features: ["CV gap analysis for one role", "Baseline assessment", "Learning path of free lessons", "Coach, 20 AI replies a day", "4 mock interviews in 24 hours"], cta: "Start free" },
  { name: "Readiness pass", price: () => taka(499), unit: () => "once", note: () => "Planned price", blurb: "Prove your progress with a second AI-free test.", features: ["One AI-free re-assessment", "Tab and paste counts in your report", "Uplift report, skill by skill"], cta: "Start free" },
  { name: "Plus", price: (y) => (y ? taka(1999) : taka(299)), unit: (y) => (y ? "/ year" : "/ month"), note: (y) => (y ? "Planned price, about 5 months free" : `Planned price, or ${taka(1999)} a year`), blurb: "For more than one target role.", features: ["Up to 3 target roles", "Re-assessments included", "Coach and mock interviews, with the same daily limits as Free"], cta: "Start free", dark: true },
];

const compare: [string, string, string, string][] = [
  ["Target roles", "1", "1", "Up to 3"],
  ["Coach, AI replies a day", "20", "20", "20"],
  ["Mock interviews in 24 hours", `${DAILY_INTERVIEWS}`, `${DAILY_INTERVIEWS}`, `${DAILY_INTERVIEWS}`],
  ["AI-free re-assessment", "—", "One", "Included"],
  ["Uplift report", "—", "Yes", "Yes"],
];

const faqs: [string, string][] = [
  ["Do I need a card to start?", "No. The free plan needs only a CV and about 30 minutes."],
  ["What does the readiness pass add?", "One new AI-free test, and an uplift report that compares it with your first test."],
  ["Can I cancel Plus?", "Yes, once payments open you can cancel any time. You will keep access until the end of the period you paid for."],
  ["How can I pay?", "You cannot pay yet. We do not take real payments today, and the checkout in the app is a demo. We plan to accept bKash, Nagad, Rocket, cards and internet banking."],
];

export function PricingPage() {
  const [yearly, setYearly] = useState(false);
  return (
    <MotionConfig reducedMotion="user">
      <div className="lv4">
        <Header />
        <main id="main">
          <section style={{ background: "radial-gradient(60% 60% at 50% 0%,#dcfce7 0%,rgba(220,252,231,0) 70%)", padding: "180px 0 40px", marginTop: -76 }}>
            <div className="wrap" style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 20 }}>
              <motion.h1 initial={{ y: 24 }} animate={{ y: 0 }} transition={{ duration: 0.7, ease }} style={{ fontSize: "clamp(44px,4.4vw,84px)", lineHeight: 1.04, maxWidth: 900 }}>Learning is free. Pay only to prove it.</motion.h1>
              <motion.p initial={{ y: 16 }} animate={{ y: 0 }} transition={{ duration: 0.7, delay: 0.1, ease }} style={{ margin: 0, fontSize: 20, color: "#525252", maxWidth: 560, lineHeight: 1.5 }}>Start with your gap report and a learning path at no cost. The paid plans will add a second test or more target roles.</motion.p>
              <p style={{ margin: 0, padding: "10px 16px", borderRadius: 12, background: "#fef3c7", color: "#78350f", fontSize: 16, lineHeight: 1.5 }}>We do not take real payments yet. The prices are planned, and the checkout in the app is a demo.</p>
              <div role="group" aria-label="Billing period" style={{ marginTop: 16, display: "inline-flex", padding: 4, borderRadius: 99, background: "#f5f5f5", boxShadow: "inset 0 0 0 1px #e5e5e5", position: "relative" }}>
                {["Monthly", "Yearly"].map((l, i) => {
                  const on = yearly === (i === 1);
                  return (
                    <button key={l} type="button" aria-pressed={on} onClick={() => setYearly(i === 1)} style={{ all: "unset", cursor: "pointer", position: "relative", padding: "10px 22px", fontSize: 15, borderRadius: 99, color: on ? "#fff" : "#404040", transition: "color .25s" }}>
                      {/* borderRadius last: once Motion's layout code has loaded, it writes it last. Another order here differs from the server's HTML. */}
                      {on && <motion.span layoutId="bill" transition={{ type: "spring", stiffness: 400, damping: 32 }} style={{ position: "absolute", inset: 0, background: "#0a0a0a", borderRadius: 99 }} />}
                      <span style={{ position: "relative" }}>{i === 1 ? `${l} ` : l}{i === 1 && <span style={{ marginLeft: 4, fontSize: 12, color: on ? "#4ade80" : "#14532d" }}>Save 44%</span>}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          <section style={{ padding: "40px 0 120px" }}>
            <div className="wrap g2" style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 20 }}>
              {plans.map((p, i) => (
                <motion.article key={p.name} initial={{ y: 40 }} animate={{ y: 0 }} transition={{ duration: 0.7, delay: 0.15 + i * 0.1, ease }} whileHover={{ y: -6 }}
                  style={{ borderRadius: 24, padding: 32, display: "flex", flexDirection: "column", gap: 20, background: p.dark ? "#0a0a0a" : "#fff", color: p.dark ? "#fafafa" : "#0a0a0a", boxShadow: p.dark ? "0 40px 80px -40px rgba(10,60,30,.6)" : "0 0 0 1px #e5e5e5, 0 30px 60px -40px rgba(0,0,0,.2)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <h2 style={{ fontSize: 22, fontWeight: 500 }}>{p.name}</h2>
                    {p.dark && <span style={{ fontSize: 13, padding: "4px 10px", borderRadius: 99, background: "#15803d", color: "#fff" }}>Up to 3 roles</span>}
                  </div>
                  <p style={{ margin: 0, fontSize: 16, color: p.dark ? "#a3a3a3" : "#525252" }}>{p.blurb}</p>
                  <div style={{ display: "flex", alignItems: "baseline", gap: 8, minHeight: 64 }}>
                    <motion.span key={p.price(yearly)} initial={{ y: 10 }} animate={{ y: 0 }} transition={{ duration: 0.35, ease }} style={{ fontSize: 56, fontWeight: 600, letterSpacing: "-.04em", lineHeight: 1 }}>{p.price(yearly)}</motion.span>
                    <span style={{ fontSize: 16, color: p.dark ? "#a3a3a3" : "#737373" }}>{p.unit(yearly)}</span>
                  </div>
                  <span style={{ fontSize: 14, color: p.dark ? "#4ade80" : "#15803d", minHeight: 20 }}>{p.note?.(yearly) ?? ""}</span>
                  <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 12, fontSize: 16 }}>
                    {p.features.map((f) => <li key={f} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}><Ic d={P.check} size={18} stroke={p.dark ? "#4ade80" : "#15803d"} sw={2.6} style={{ marginTop: 2, flex: "none" }} />{f}</li>)}
                  </ul>
                  <Link className={p.dark ? "btn" : "btn btn-w"} href="/sign-in" style={{ marginTop: "auto", height: 46, fontSize: 16 }}>{p.cta}</Link>
                </motion.article>
              ))}
            </div>
          </section>

          <section style={{ padding: "0 0 120px" }}>
            <div className="wrap" style={{ display: "flex", flexDirection: "column", gap: 32 }}>
              <h2 style={{ fontSize: "clamp(32px,2.6vw,48px)" }}>Compare plans</h2>
              {/* Relative: keeps the hidden words in the cells inside this scroll box, or they widen the page on a phone. */}
              <div style={{ overflowX: "auto", position: "relative" }} tabIndex={0} role="region" aria-label="Compare plans">
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 16, minWidth: 640 }}>
                  <thead><tr>{["", "Free", "Readiness pass", "Plus"].map((h) => <th key={h} scope="col" style={{ textAlign: "left", padding: "14px 12px", fontWeight: 500, color: "#737373", borderBottom: "1px solid #e5e5e5" }}>{h || <span className="sr-only">Feature</span>}</th>)}</tr></thead>
                  <tbody>{compare.map(([k, ...v]) => (
                    <tr key={k}><th scope="row" style={{ textAlign: "left", padding: "16px 12px", fontWeight: 500, borderBottom: "1px solid #f0f0f0" }}>{k}</th>{v.map((c, i) => <td key={i} style={{ padding: "16px 12px", borderBottom: "1px solid #f0f0f0", color: c === "—" ? "#737373" : "#0a0a0a" }}>{c === "—" ? <><span aria-hidden="true">—</span><span className="sr-only">Not included</span></> : c}</td>)}</tr>
                  ))}</tbody>
                </table>
              </div>
            </div>
          </section>

          <section style={{ padding: "0 0 160px" }}>
            <div className="wrap" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
              <h2 style={{ fontSize: "clamp(32px,2.4vw,48px)" }}>Pricing questions</h2>
              <Faq items={faqs} />
            </div>
          </section>
        </main>
        <div style={{ background: "#0a0a0a", color: "#fafafa" }}>
          <SiteFooter />
        </div>
      </div>
    </MotionConfig>
  );
}
