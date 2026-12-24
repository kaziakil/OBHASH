"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SHARING_OPEN } from "@/lib/uplift/shared";
import { Ic, P } from "./bits";
import { SimplePage } from "./simple-page";

// Public lookup for shared results: paste a link or an ID and open the result page.
export function VerifyLookup() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const open = (raw: string) => {
    const id = raw.trim().split(/[?#]/)[0].replace(/\/+$/, "").split("/").pop() ?? "";
    if (id) router.push(`/verify/${encodeURIComponent(id)}`);
  };
  return (
    <SimplePage eyebrow="Shared results" title="Open a result" intro={SHARING_OPEN ? "Did a learner send you a link? Paste the link or its ID to see their test scores." : "Learners cannot share their results by link yet. Until then, you can look at an example."}>
      <form onSubmit={(e) => { e.preventDefault(); open(value); }} style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <label htmlFor="vid" className="sr-only">Result link or ID</label>
        <input id="vid" value={value} onChange={(e) => setValue(e.target.value)} required placeholder="Paste a result link or ID" style={{ flex: "1 1 320px", minWidth: 0, height: 52, padding: "0 16px", borderRadius: 12, border: 0, boxShadow: "inset 0 0 0 1px #858585", fontSize: 17, fontFamily: "inherit" }} />
        <button type="submit" className="btn" style={{ height: 52, fontSize: 16, padding: "0 22px" }}>Check result</button>
      </form>
      <p style={{ marginTop: 16, fontSize: 16, color: "#525252" }}>
        No link to hand? <Link href="/verify/example" style={{ color: "#15803d", textDecoration: "underline", textUnderlineOffset: 4 }}>See an example result</Link>
      </p>
      <h2>What a shared result shows</h2>
      <ul style={{ listStyle: "none", padding: 0 }}>
        {["The score before and after learning, skill by skill", "The role and the date of each test", "How often the browser reported that the learner left the test or pasted", "What the result does not prove"].map((t) => (
          <li key={t} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}><Ic d={P.check} size={18} stroke="#15803d" sw={2.6} style={{ marginTop: 5, flex: "none" }} />{t}</li>
        ))}
      </ul>
      <p>A result is only public if its owner shared the link.{SHARING_OPEN && " If a link does not open, ask the person to share it again."}</p>
    </SimplePage>
  );
}
