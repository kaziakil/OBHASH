"use client";

import { MotionConfig, motion } from "motion/react";
import type { ReactNode } from "react";
import "./landing-v4.css";
import { Header } from "./hero";
import { SiteFooter } from "./panels";

const ease = [0.22, 1, 0.36, 1] as const;

// Shared shell for the small public pages (terms, privacy, contact): same header, hero glow and footer as the homepage.
export function SimplePage({ eyebrow, title, intro, updated, children }: { eyebrow: string; title: string; intro: string; updated?: string; children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="lv4">
        <Header />
        <main id="main">
          <section style={{ background: "radial-gradient(60% 70% at 50% 0%,#dcfce7 0%,rgba(220,252,231,0) 70%)", padding: "180px 0 64px", marginTop: -76 }}>
            <div className="wrap" style={{ maxWidth: 860, display: "flex", flexDirection: "column", gap: 20 }}>
              <span style={{ fontSize: 14, color: "#15803d", letterSpacing: ".04em" }}>{eyebrow}</span>
              <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease }} style={{ fontSize: "clamp(44px,4.2vw,80px)", lineHeight: 1.04 }}>{title}</motion.h1>
              <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.1, ease }} style={{ margin: 0, fontSize: 20, lineHeight: 1.5, color: "#525252", maxWidth: 640 }}>{intro}</motion.p>
              {updated && <span style={{ fontSize: 14, color: "#595959" }}>Last updated {updated}</span>}
            </div>
          </section>
          <motion.section initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.2, ease }} style={{ padding: "0 0 140px" }}>
            <div className="wrap prose-lv4" style={{ maxWidth: 860 }}>{children}</div>
          </motion.section>
        </main>
        {/* A div, not a section: a footer inside a section is not a page landmark. */}
        <div style={{ background: "#0a0a0a", color: "#fafafa" }}><SiteFooter /></div>
      </div>
    </MotionConfig>
  );
}
