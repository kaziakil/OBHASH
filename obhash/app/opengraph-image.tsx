import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";

const logo = `data:image/svg+xml;base64,${readFileSync(join(process.cwd(), "public/brand/obhash-logo-on-dark.svg")).toString("base64")}`;

export const alt = "OBHASH SkillBridge: from CV to proven job-readiness";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 80, background: "radial-gradient(70% 60% at 85% 10%, rgba(22,163,74,.35), #0a0a0a 70%)", color: "#fff", fontFamily: "sans-serif" }}>
        <img src={logo} width={324} height={60} alt="" />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>From CV to proven job-readiness.</div>
          <div style={{ marginTop: 24, fontSize: 34, color: "#a3a3a3" }}>AI coaches you. Your score is earned without it.</div>
        </div>
        <div style={{ display: "flex", gap: 14, fontSize: 24, color: "#d4d4d4" }}>
          {["Skill gaps", "Free learning path", "AI-free verified uplift"].map((t) => <div key={t} style={{ display: "flex", padding: "10px 20px", border: "1px solid #404040", borderRadius: 999 }}>{t}</div>)}
        </div>
      </div>
    ),
    size,
  );
}
