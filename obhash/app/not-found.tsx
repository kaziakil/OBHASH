import Link from "next/link";
import "@/components/landing/v4/landing-v4.css";
import { Header } from "@/components/landing/v4/hero";
import { SiteFooter } from "@/components/landing/v4/panels";

export const metadata = { title: "Page not found" };


// Any unknown address lands here, in the same look as the public site: one big number, one way home.
export default function NotFound() {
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
            <span
              aria-hidden
              style={{
                fontSize: "clamp(120px,18vw,220px)", fontWeight: 700, lineHeight: 0.9, letterSpacing: "-0.06em",
                background: "linear-gradient(180deg,#15803d 0%,#86efac 100%)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent",
              }}
            >
              404
            </span>
            <h1 style={{ fontSize: "clamp(32px,3.4vw,52px)", lineHeight: 1.08, margin: 0 }}>This page took a wrong turn</h1>
            <p style={{ margin: 0, fontSize: 19, lineHeight: 1.55, color: "#525252", maxWidth: 520 }}>
              The link may be old or mistyped. Nothing is lost: your skills, scores and progress are still saved.
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "center", marginTop: 8 }}>
              <Link className="btn" href="/">Back to home</Link>
              <Link className="btn btn-w" href="/chat">Open your guide</Link>
            </div>
          </div>

          <p style={{ margin: "40px 0 0", fontSize: 15, color: "#737373" }}>
            Followed a link that should work?{" "}
            <Link href="/contact" style={{ color: "#15803d", textDecoration: "underline", textUnderlineOffset: 3 }}>Report a broken link</Link>
          </p>
        </section>
      </main>
      <section style={{ background: "#0a0a0a", color: "#fafafa" }}><SiteFooter /></section>
    </div>
  );
}
