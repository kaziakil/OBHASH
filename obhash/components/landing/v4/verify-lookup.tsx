"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Ic, P } from "./bits";
import { SimplePage } from "./simple-page";

const SAMPLE = "nadia-jda-1";

// Public lookup for verified results: paste a link or an ID and open the result page.
export function VerifyLookup() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const open = (raw: string) => {
    const id = raw.trim().replace(/\/+$/, "").split("/").pop() ?? "";
    if (id) router.push(`/verify/${encodeURIComponent(id)}`);
  };
  return (
    <SimplePage eyebrow="Verify a result" title="Check a readiness score" intro="Every verified result has a public link. Paste the link or its ID to see the scores, the tests behind them, and whether both tests were AI-free.">
      <form onSubmit={(e) => { e.preventDefault(); open(value); }} style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <label htmlFor="vid" className="sr-only">Result link or ID</label>
        <input id="vid" value={value} onChange={(e) => setValue(e.target.value)} required placeholder="Paste a result link or ID" style={{ flex: "1 1 320px", height: 52, padding: "0 16px", borderRadius: 12, border: 0, boxShadow: "inset 0 0 0 1px #858585", fontSize: 17, fontFamily: "inherit" }} />
        <button type="submit" className="btn" style={{ height: 52, fontSize: 16, padding: "0 22px" }}>Check result</button>
      </form>
      <p style={{ marginTop: 16, fontSize: 16, color: "#525252" }}>
        No link to hand? <button type="button" onClick={() => open(SAMPLE)} style={{ all: "unset", cursor: "pointer", color: "#15803d", textDecoration: "underline", textUnderlineOffset: 4 }}>Open a sample result</button>
      </p>
      <h2>What a verified result shows</h2>
      <ul style={{ listStyle: "none", padding: 0 }}>
        {["The score before and after learning, skill by skill", "Whether both tests ran with the coach locked", "Which integrity checks passed", "The date of each test"].map((t) => (
          <li key={t} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}><Ic d={P.check} size={18} stroke="#15803d" sw={2.6} style={{ marginTop: 5, flex: "none" }} />{t}</li>
        ))}
      </ul>
      <p>A result is only public if its owner shared the link. If a link does not open, ask the person to share it again.</p>
    </SimplePage>
  );
}
