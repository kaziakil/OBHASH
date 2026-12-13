"use client";

import Link from "next/link";
import { Cursor, Ic, P, SHead, Say, Stack } from "./bits";

const G = "#15803d";
const mini = (bg: string, icon: React.ReactNode, text: string) => (
  <div><span className="dot" style={{ background: bg }}>{icon}</span>{text}</div>
);
const flex = { display: "flex", alignItems: "center" } as const;

function Gap() {
  return (
    <section id="gap">
      <SHead icon={<Ic d={P.docS} size={22} stroke="#fff" sw={2.2} />}>Find the gap</SHead>
      <div className="panel" data-panel style={{ background: "radial-gradient(60% 90% at 0% 0%,#fde68a 0%,rgba(253,230,138,0) 70%),radial-gradient(60% 80% at 100% 100%,#86efac 0%,rgba(134,239,172,0) 70%),linear-gradient(115deg,#fef3c7,#f0fdf4 55%,#dcfce7)" }}>
        <div className="stage" data-stage>
          <div className="ui" style={{ left: 110, top: 30, width: 270 }}>
            <div style={{ ...flex, gap: 12 }}>
              <div aria-hidden="true" style={{ width: 38, height: 48, borderRadius: 6, background: "#fff", boxShadow: "0 0 0 1px #e5e5e5", padding: "7px 6px", boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 3 }}>
                <span style={{ height: 3, width: "70%", background: G }} /><span style={{ height: 2, background: "#d4d4d4" }} /><span style={{ height: 2, background: "#d4d4d4" }} /><span style={{ height: 2, width: "80%", background: "#d4d4d4" }} /><span style={{ height: 2, background: "#d4d4d4" }} />
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 2 }}><b style={{ fontWeight: 600 }}>Sample CV.pdf</b><span className="t">2 pages · uploaded just now</span></div>
            </div>
            {[["Excel", "“Built monthly sales sheets”"], ["Statistics", "“Course: Business Statistics”"]].map(([a, b]) => (
              <div className="row" key={a}><span className="dot" style={{ background: "#dcfce7" }}><Ic d={P.check} stroke={G} sw={2.6} /></span><div><div>{a}</div><div className="t">{b}</div></div></div>
            ))}
          </div>
          <div className="ui" style={{ left: 200, top: 285, width: 290, background: G, borderColor: G, color: "#fff", padding: 22, gap: 14 }}>
            <span style={{ fontSize: 13, color: "#bbf7d0" }}>Recommended next</span>
            <span style={{ fontSize: 28, lineHeight: 1.1, letterSpacing: "-.03em" }}>Your next skill is SQL.</span>
            <div aria-hidden="true" style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 44 }}>
              {[[100, 1], [72, .6], [54, .45], [38, .3], [22, .2]].map(([h, o]) => <span key={h} data-bar style={{ flex: 1, height: `${h}%`, borderRadius: 4, background: `rgba(255,255,255,${o})`, transformOrigin: "bottom" }} />)}
            </div>
            <span style={{ fontSize: 13, color: "#dcfce7" }}>SQL, Power BI, Excel, Statistics, Python · how often each is asked for</span>
            <span style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#0a0a0a", borderRadius: 10, padding: "11px 12px", fontSize: 14 }}>Start module 1<Ic d={P.arrow} size={16} stroke="#fff" sw={2} /></span>
          </div>
          <div className="ln" aria-hidden="true" data-line style={{ position: "absolute", left: 705, top: 96, width: 2, height: 330, background: "repeating-linear-gradient(180deg,#15803d 0 6px,transparent 6px 12px)", opacity: 0.35, transformOrigin: "top" }} />
          <div className="ui" style={{ left: 580, top: 60, width: 250, flexDirection: "row", alignItems: "center" }}><span className="av" style={{ background: "#f5f5f5" }}><Ic d={P.play} size={12} fill="#0a0a0a" stroke="none" /></span><div><div>CV uploaded</div><div className="t">12 skills found</div></div></div>
          <div className="ui" style={{ left: 580, top: 170, width: 250, flexDirection: "row", alignItems: "center", background: "rgba(10,10,10,.94)", color: "#fff", borderColor: "transparent" }}><span className="av" style={{ background: "#4ade80", color: "#0a0a0a" }}>JD</span><div><div>Target role</div><div style={{ fontSize: 13, color: "#a3a3a3" }}>Junior Data Analyst</div></div></div>
          <div className="ui" style={{ left: 580, top: 280, width: 250, flexDirection: "row", alignItems: "center" }}><span className="av" style={{ background: "#fef3c7" }}><Ic d={P.alert} stroke="#92400e" /></span><div><div>2 gaps found</div><div className="t">SQL · Power BI</div></div></div>
          <div className="ui" style={{ left: 580, top: 390, width: 250, flexDirection: "row", alignItems: "center" }}><span className="av" style={{ background: "#dcfce7" }}><Ic d={P.check} stroke={G} sw={2.6} /></span><div><div>Path ready</div><div className="t">About 6 weeks, free resources</div></div></div>
          <Cursor left={800} top={318} />
        </div>
      </div>
      <div className="wrap" style={{ paddingTop: 140, paddingBottom: 150, display: "flex", flexDirection: "column", gap: 100 }}>
        <Say>Turn one CV into a clear plan, with every gap ranked by <span className="gt">what employers actually ask for.</span></Say>
        <Stack initial={2} items={[
          { label: "Read your CV", body: <p>Upload a PDF or a phone photo. Every skill we find points back to the CV line it came from.</p> },
          { label: "Real job demand", body: <p>Role skills ranked by how often they appear in job posts, with the source and date shown.</p> },
          { label: "Baseline test", body: <><p>A short test sets your starting score for each skill, before any coaching.</p><div className="mini">{mini("#dcfce7", <Ic d={P.bars3} stroke={G} />, "Baseline score 48")}{mini("#fef3c7", <Ic d={P.alert} stroke="#92400e" />, "Weakest: SQL 35")}</div><Link href="/sign-in" style={{ fontSize: 15, fontWeight: 500 }}>See the gap report →</Link></> },
        ]} />
      </div>
    </section>
  );
}

const wave = [14, 26, 38, 20, 32, 12, 24, 36, 16, 28, 10, 18, 8];
function Learn() {
  return (
    <section className="dk" style={{ background: "#0a0a0a", color: "#fafafa" }}>
      <SHead dark icon={<Ic d={P.chat} size={22} stroke="#0a0a0a" sw={2.2} />}>Learn</SHead>
      <div className="panel" data-panel style={{ background: "radial-gradient(55% 90% at 0% 100%,#4ade80 0%,rgba(74,222,128,0) 70%),radial-gradient(50% 70% at 100% 0%,#fef3c7 0%,rgba(254,243,199,0) 70%),linear-gradient(115deg,#bbf7d0,#dcfce7 50%,#f0fdf4)" }}>
        <div className="stage" data-stage>
          <div className="ui" style={{ left: 50, top: 60, width: 280 }}>
            <div aria-hidden="true" style={{ height: 118, borderRadius: 12, background: "linear-gradient(135deg,#14532d,#0a0a0a)", position: "relative", overflow: "hidden" }}>
              <div style={{ position: "absolute", left: 14, top: 14, display: "flex", flexDirection: "column", gap: 5 }}><span style={{ height: 4, width: 90, background: "#4ade80", borderRadius: 2 }} /><span style={{ height: 3, width: 60, background: "rgba(255,255,255,.4)", borderRadius: 2 }} /><span style={{ height: 3, width: 74, background: "rgba(255,255,255,.4)", borderRadius: 2 }} /></div>
              <span style={{ position: "absolute", left: "50%", top: "50%", width: 40, height: 40, margin: "-20px 0 0 -20px", borderRadius: "50%", background: "rgba(255,255,255,.92)", display: "flex", alignItems: "center", justifyContent: "center" }}><Ic d={P.play} size={14} fill="#0a0a0a" stroke="none" /></span>
              <span style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 3, background: "rgba(255,255,255,.2)" }}><span data-prog style={{ display: "block", height: "100%", width: "38%", background: "#4ade80", transformOrigin: "left" }} /></span>
            </div>
            <div><div style={{ fontWeight: 600 }}>SQL joins in 12 minutes</div><div className="t">Free video · open courseware</div></div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span>1 · SELECT and WHERE</span><span style={{ color: G }}>Done</span></div>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span>2 · GROUP BY</span><span style={{ color: G }}>Done</span></div>
              <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 600 }}><span>4 · Joins</span><span>In progress</span></div>
            </div>
          </div>
          <div className="ui" style={{ left: 360, top: 10, width: 280, height: 540, borderRadius: 30, padding: 18, gap: 12, background: "#fff" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><div style={{ ...flex, gap: 8 }}><span className="av" style={{ background: G, color: "#fff", width: 26, height: 26 }}>AI</span><b style={{ fontWeight: 600 }}>Coach</b></div><span style={{ fontSize: 13, padding: "3px 8px", borderRadius: 99, background: "#dcfce7", color: "#14532d" }}>SQL joins</span></div>
            {([["c", "Which table has one row per customer?"], ["u", "customers?"], ["c", "Right. So which side of the join keeps every customer?"], ["u", "The left, so LEFT JOIN"], ["g", "Yes. Now write it yourself."]] as const).map(([k, t], i) => (
              <span key={i} data-msg style={k === "u"
                ? { alignSelf: "flex-end", background: "#0a0a0a", color: "#fff", borderRadius: "14px 14px 4px 14px", padding: "10px 12px" }
                : { alignSelf: "flex-start", background: k === "g" ? "#dcfce7" : "#f5f5f5", color: k === "g" ? "#14532d" : undefined, borderRadius: "14px 14px 14px 4px", padding: "10px 12px", lineHeight: 1.45, maxWidth: "86%" }}>{t}</span>
            ))}
            <span style={{ marginTop: "auto", display: "flex", gap: 6 }}><span style={{ flex: 1, borderRadius: 99, boxShadow: "inset 0 0 0 1px #e5e5e5", padding: "9px 12px", color: "#737373" }}>Ask the coach…</span><span style={{ borderRadius: 99, background: G, color: "#fff", padding: "9px 14px" }}>Hint</span></span>
          </div>
          <Cursor left={612} top={516} />
          <div className="ui ui-d" style={{ left: 680, top: 80, width: 270 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><b style={{ fontWeight: 600 }}>Voice mock interview</b><span style={{ fontSize: 13, color: "#4ade80" }}>02:14</span></div>
            <div aria-hidden="true" style={{ display: "flex", alignItems: "center", gap: 3, height: 44 }}>{wave.map((h, i) => <span key={i} data-wave style={{ width: 4, height: h, borderRadius: 2, background: i < 10 ? "#4ade80" : "#525252" }} />)}</div>
            <span style={{ fontSize: 14, color: "#a3a3a3" }}>“Tell me about a report you built.”</span>
          </div>
          <div className="ui" style={{ left: 700, top: 320, width: 250 }}>
            <span className="t">Free resources this week</span>
            <div aria-hidden="true" style={{ display: "flex", gap: 6 }}>{["linear-gradient(135deg,#15803d,#4ade80)", "linear-gradient(135deg,#fde68a,#fef3c7)", "linear-gradient(135deg,#262626,#525252)"].map((b) => <span key={b} style={{ flex: 1, height: 48, borderRadius: 8, background: b }} />)}</div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}><b style={{ fontSize: 22, fontWeight: 600, letterSpacing: "-.02em" }}>6 lessons</b><span className="t">Every link checked</span></div>
          </div>
        </div>
      </div>
      <div className="wrap" style={{ paddingTop: 140, paddingBottom: 150, display: "flex", flexDirection: "column", gap: 100 }}>
        <Say>Learn with a coach that <span className="gt-d">asks before it explains,</span> so the thinking stays yours.</Say>
        <Stack dark initial={1} items={[
          { label: "Free resources first", body: <p>A path of free courses and videos, ordered for your gaps, with every link checked.</p> },
          { label: "Hints before answers", body: <><p>The coach asks a question, then gives a hint, then explains. Never the other way round.</p><div className="mini">{mini(G, <Ic d="M9 9a3 3 0 1 1 4 2.8c-.6.3-1 .9-1 1.6V14M12 18h.01" stroke="#fff" />, "Question")}{mini("#262626", <Ic d={["M9 18h6M10 21h4", "M12 3a6 6 0 0 0-4 10.5V16h8v-2.5A6 6 0 0 0 12 3z"]} stroke="#4ade80" />, "Hint")}{mini("#262626", <Ic d="M4 6h16M4 12h16M4 18h10" stroke="#4ade80" />, "Explain")}</div><Link href="/sign-in" style={{ fontSize: 15, fontWeight: 500, color: "#4ade80" }}>Meet the coach →</Link></> },
          { label: "Practise out loud", body: <p>Mock interviews by text or voice, scored against the same skills.</p> },
        ]} />
      </div>
    </section>
  );
}

const upl = [["SQL", 35, 68], ["Data cleaning", 40, 72], ["Power BI", 30, 61]] as const;
function Prove() {
  return (
    <section>
      <SHead icon={<Ic d={P.lock} size={22} stroke="#fff" sw={2.2} />}>Prove it</SHead>
      <div className="panel" data-panel style={{ background: "radial-gradient(55% 90% at 100% 0%,#bbf7d0 0%,rgba(187,247,208,0) 70%),radial-gradient(50% 80% at 0% 100%,#fde68a 0%,rgba(253,230,138,0) 65%),linear-gradient(115deg,#f0fdf4,#fafafa 50%,#dcfce7)" }}>
        <div className="stage" data-stage>
          <div className="ui" style={{ left: 40, top: 50, width: 220 }}>
            <div style={{ ...flex, gap: 10 }}><span className="av" style={{ background: "#0a0a0a", color: "#4ade80" }}>SL</span><div><div style={{ fontWeight: 600 }}>Sample learner</div><div className="t">Junior Data Analyst</div></div></div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}><div><div className="t">Before</div><div style={{ fontSize: 36, fontWeight: 600, letterSpacing: "-.03em", lineHeight: 1 }}>48</div></div><svg width="80" height="34" viewBox="0 0 80 34" aria-hidden="true"><path data-draw d="M2 30L18 26L34 28L50 16L66 12L78 4" fill="none" stroke={G} strokeWidth="2.5" strokeLinecap="round" /></svg></div>
            <span className="t">2 Nov · AI-free</span>
          </div>
          <div className="ui" style={{ left: 220, top: 150, width: 480, padding: 0, overflow: "hidden", background: "#fff" }}>
            <div style={{ height: 34, background: "#f5f5f5", ...flex, gap: 6, padding: "0 14px" }}>{[0, 1, 2].map((i) => <span key={i} style={{ width: 9, height: 9, borderRadius: "50%", background: "#d4d4d4" }} />)}<span style={{ marginLeft: 14, fontSize: 13, color: "#737373" }}>obhash.app/uplift</span></div>
            <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><b style={{ fontSize: 18, fontWeight: 600 }}>Uplift report</b><span style={{ fontSize: 13, padding: "3px 8px", borderRadius: 99, background: "#dcfce7", color: "#14532d", whiteSpace: "nowrap" }}>Both tests AI-free</span></div>
              <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}><span style={{ fontSize: 52, fontWeight: 600, lineHeight: 1, letterSpacing: "-.04em", color: G }}>+<span data-count="26">26</span></span><span style={{ color: "#525252" }}>48 → 74 in 6 weeks</span></div>
              <div style={{ display: "flex", flexDirection: "column", gap: 9, fontSize: 14 }}>
                {upl.map(([n, a, b]) => (
                  <div key={n} style={{ ...flex, gap: 10 }}><span style={{ width: 96 }}>{n}</span>
                    <span style={{ flex: 1, height: 7, borderRadius: 99, background: "#f0f0f0", position: "relative", overflow: "hidden" }}>
                      <span style={{ position: "absolute", inset: `0 ${100 - a}% 0 0`, background: "#bbf7d0" }} />
                      <span data-fill style={{ position: "absolute", left: `${a}%`, right: `${100 - b}%`, top: 0, bottom: 0, borderRadius: "0 99px 99px 0", background: G, transformOrigin: "left" }} />
                    </span><b>{a} → {b}</b></div>
                ))}
              </div>
            </div>
          </div>
          <div className="ui" style={{ left: 740, top: 40, width: 200, alignItems: "center", textAlign: "center", gap: 8 }}>
            <svg width="86" height="86" viewBox="0 0 80 80" role="img" aria-label="Integrity checks passed"><circle cx="40" cy="40" r="32" fill="none" stroke="#f0f0f0" strokeWidth="8" /><circle data-ring cx="40" cy="40" r="32" fill="none" stroke={G} strokeWidth="8" strokeLinecap="round" strokeDasharray="201 201" transform="rotate(-90 40 40)" /><path data-tick d="M28 41l8 8 16-17" fill="none" stroke={G} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></svg>
            <b style={{ fontWeight: 600 }}>Integrity checks passed</b><span className="t">Tab · paste · webcam</span>
          </div>
          <div className="ui" style={{ left: 700, top: 370, width: 280 }}>
            <span className="t">Share your proof</span>
            <div style={{ display: "flex", gap: 6, alignItems: "center" }}><span style={{ flex: 1, borderRadius: 10, background: "#f5f5f5", padding: "10px 12px", fontSize: 14, color: "#404040" }}>obhash.app/verify/[ID]</span><span style={{ borderRadius: 10, background: "#0a0a0a", color: "#fff", padding: "10px 12px", fontSize: 14 }}>Copy</span></div>
          </div>
          <Cursor left={950} top={425} />
        </div>
      </div>
      <div className="wrap" style={{ paddingTop: 140, paddingBottom: 150, display: "flex", flexDirection: "column", gap: 100 }}>
        <Say>A score employers can trust. Test again, track the change, and prove it <span className="gt">with AI switched off.</span></Say>
        <Stack initial={2} items={[
          { label: "Coach locked", body: <p>A new version of the same test. The coach is unavailable until you submit.</p> },
          { label: "Integrity checks", body: <p>Tab, paste and optional webcam checks back up every score that counts.</p> },
          { label: "Share your proof", body: <><p>Send a verified uplift report anyone can check. Employers you opt in to see it next to your work.</p><div className="mini">{mini("#dcfce7", <Ic d={P.bars3} stroke={G} />, "+26 uplift, 48 → 74")}{mini("#0a0a0a", <Ic d={["M3 7h18v13H3z", "M8 7V4h8v3"]} stroke="#4ade80" />, "3 job matches above 75% fit")}</div><Link href="/verify/nadia-jda-1" style={{ fontSize: 15, fontWeight: 500 }}>See an uplift report →</Link></> },
        ]} />
      </div>
    </section>
  );
}

export function Panels() {
  return <><Gap /><Learn /><Prove /></>;
}
