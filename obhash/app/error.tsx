"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import "@/components/landing/v4/landing-v4.css";
import { Header } from "@/components/landing/v4/hero";
import { SiteFooter } from "@/components/landing/v4/panels";

// A crash on any page outside the signed-in area, or in its shell. Same look as app/not-found.tsx.
// The error itself is not shown or logged here: its message could hold personal data.
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  // The crashed page took the focus with it, so a screen reader starts at the message.
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);

  return (
    <div className="lv4">
      <Header />
      <main id="main">
        <section
          style={{
            marginTop: -76, padding: "176px 24px 112px", textAlign: "center",
            background: "radial-gradient(55% 65% at 50% 0%,#dcfce7 0%,rgba(220,252,231,0) 72%)",
          }}
        >
          <div style={{ maxWidth: 720, margin: "0 auto", display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
            <h1 ref={heading} tabIndex={-1} style={{ fontSize: "clamp(32px,3.4vw,52px)", lineHeight: 1.08, margin: 0 }}>Something went wrong</h1>
            <p style={{ margin: 0, fontSize: 19, lineHeight: 1.55, color: "#525252", maxWidth: 520 }}>
              This page stopped working. It is a problem on our side, not something you did. Try again, or go back to home.
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "center", marginTop: 8 }}>
              <button type="button" className="btn" onClick={() => retry()}>Try again</button>
              <Link className="btn btn-w" href="/">Back to home</Link>
            </div>
          </div>

          <p style={{ margin: "40px 0 0", fontSize: 15, color: "#737373" }}>
            Does it keep happening?{" "}
            <Link href="/contact" style={{ color: "#15803d", textDecoration: "underline", textUnderlineOffset: 3 }}>Tell us about it</Link>
          </p>
        </section>
      </main>
      <div style={{ background: "#0a0a0a", color: "#fafafa" }}><SiteFooter /></div>
    </div>
  );
}
