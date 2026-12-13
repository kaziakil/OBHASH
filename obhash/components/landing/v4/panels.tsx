"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { Cursor, Faq, Ic, P, Rail, Reel, SHead, Say, Stack, Wordmark } from "./bits";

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
          <div className="ui" style={{ left: 700, top: 310, width: 250, gap: 12 }}>
            <span className="t">Free resources this week</span>
            <div aria-hidden="true" style={{ display: "flex", gap: 6 }}>{["linear-gradient(135deg,#15803d,#4ade80)", "linear-gradient(135deg,#fde68a,#fef3c7)", "linear-gradient(135deg,#262626,#525252)"].map((b) => <span key={b} style={{ flex: 1, height: 48, borderRadius: 8, background: b }} />)}</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 2 }}><b style={{ fontSize: 26, fontWeight: 600, letterSpacing: "-.02em", lineHeight: 1.1 }}>6 lessons</b><span className="t">Every link checked</span></div>
          </div>
        </div>
      </div>
      <div className="wrap" style={{ paddingTop: 140, paddingBottom: 150, display: "flex", flexDirection: "column", gap: 100 }}>
        <Say>Learn with a coach that <span className="gt-d">asks before it explains,</span> so the thinking stays yours.</Say>
        <Reel items={[
          { label: "Free resources first", text: "A path of free courses and videos, ordered for your gaps, with every link checked.",
            visual: <>{[["SQL joins in 12 minutes", "Video · 12 min"], ["GROUP BY explained", "Article · 6 min"], ["Power BI basics", "Course · 2 hrs"]].map(([t, m]) => (
              <div key={t} style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 16px", borderRadius: 14, background: "rgba(255,255,255,.06)" }}><span className="dot" style={{ background: "#4ade80" }}><Ic d={P.play} fill="#0a0a0a" stroke="none" /></span><div style={{ flex: 1 }}><div style={{ fontWeight: 600 }}>{t}</div><div style={{ fontSize: 13, color: "#a3a3a3" }}>{m}</div></div><span style={{ fontSize: 12, padding: "3px 9px", borderRadius: 99, background: "#dcfce7", color: "#14532d" }}>Free</span></div>))}</> },
          { label: "Hints before answers", text: "The coach asks a question, then gives a hint, then explains. Never the other way round.",
            link: <Link href="/sign-in" style={{ fontSize: 16, fontWeight: 500, color: "#4ade80" }}>Meet the coach →</Link>,
            visual: <>{[["Question", "Which table has one row per customer?", G], ["Hint", "Think about which side must keep every row.", "#262626"], ["Explain", "A LEFT JOIN keeps all rows from the left table.", "#262626"]].map(([t, m, bg], i) => (
              <div key={t} style={{ display: "flex", gap: 14, padding: "14px 16px", borderRadius: 14, background: i === 0 ? "rgba(74,222,128,.14)" : "rgba(255,255,255,.05)", opacity: i === 0 ? 1 : 0.7 }}><span className="dot" style={{ background: bg }}><b style={{ fontSize: 13 }}>{i + 1}</b></span><div><div style={{ fontWeight: 600 }}>{t}</div><div style={{ fontSize: 14, color: "#a3a3a3", lineHeight: 1.45 }}>{m}</div></div></div>))}</> },
          { label: "Practise out loud", text: "Mock interviews by text or voice, scored against the same skills.",
            visual: <><div style={{ display: "flex", justifyContent: "space-between" }}><b>Voice mock interview</b><span style={{ color: "#4ade80" }}>02:14</span></div><div aria-hidden="true" style={{ display: "flex", alignItems: "center", gap: 4, height: 90 }}>{[14, 30, 52, 26, 44, 18, 36, 60, 22, 40, 12, 28, 48, 20, 34, 16].map((h, i) => <span key={i} style={{ width: 6, height: h, borderRadius: 3, background: i < 11 ? "#4ade80" : "#525252" }} />)}</div><div style={{ color: "#a3a3a3" }}>“Tell me about a report you built.”</div><div style={{ display: "flex", gap: 8 }}>{["Clarity 78", "Structure 71"].map((c) => <span key={c} style={{ fontSize: 13, padding: "5px 11px", borderRadius: 99, background: "rgba(255,255,255,.08)" }}>{c}</span>)}</div></> },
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
          <div className="ui" style={{ left: 660, top: 360, width: 320, gap: 14, padding: 18 }}>
            <span className="t">Share your proof</span>
            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <span style={{ flex: 1, minWidth: 0, borderRadius: 12, background: "#f5f5f5", padding: "12px 14px", fontSize: 14, color: "#404040", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>obhash.app/verify/nadia</span>
              <span style={{ borderRadius: 12, background: "#0a0a0a", color: "#fff", padding: "12px 18px", fontSize: 14, fontWeight: 500, flex: "none" }}>Copy</span>
            </div>
            <span style={{ fontSize: 13, color: G, display: "flex", alignItems: "center", gap: 6 }}><Ic d={P.check} size={13} stroke={G} sw={2.8} />Anyone can check this link</span>
          </div>
          <Cursor left={925} top={410} />
        </div>
      </div>
      <div className="wrap" style={{ paddingTop: 140, paddingBottom: 150, display: "flex", flexDirection: "column", gap: 100 }}>
        <Say>A score employers can trust. Test again, track the change, and prove it <span className="gt">with AI switched off.</span></Say>
        <Rail items={[
          { label: "Coach locked", text: "A new version of the same test. The coach is unavailable until you submit.",
            visual: <><div style={{ alignSelf: "flex-start", width: 72, height: 72, borderRadius: 20, background: "#0a0a0a", display: "flex", alignItems: "center", justifyContent: "center" }}><Ic d={P.lock} size={32} stroke="#4ade80" sw={2.2} /></div>
              <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 16px", borderRadius: 14, background: "#fff" }}><span className="dot" style={{ background: "#fef3c7" }}><Ic d={P.alert} stroke="#92400e" /></span><div><div style={{ fontWeight: 600 }}>Coach unavailable</div><div style={{ fontSize: 14, color: "#737373" }}>Opens again after you submit</div></div></div>
              <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 16px", borderRadius: 14, background: "#fff", justifyContent: "space-between" }}><span>Re-assessment · SQL</span><b style={{ fontVariantNumeric: "tabular-nums" }}>18:42</b></div></> },
          { label: "Integrity checks", text: "Tab, paste and optional webcam checks back up every score that counts.",
            visual: <>{[["Tab switches", "0"], ["Paste events", "0"], ["Webcam", "On"]].map(([k, v]) => (
              <div key={k} style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 16px", borderRadius: 14, background: "#fff", justifyContent: "space-between" }}><span style={{ display: "flex", alignItems: "center", gap: 12 }}><span className="dot" style={{ background: "#dcfce7" }}><Ic d={P.check} stroke={G} sw={2.6} /></span>{k}</span><b>{v}</b></div>))}
              <span style={{ fontSize: 14, color: G, fontWeight: 500 }}>All checks passed</span></> },
          { label: "Share your proof", text: "Send a verified uplift report anyone can check. Employers you opt in to see it next to your work.",
            link: <Link href="/verify/nadia-jda-1" style={{ fontSize: 16, fontWeight: 500, color: "#4ade80" }}>See an uplift report →</Link>,
            visual: <><div style={{ display: "flex", alignItems: "baseline", gap: 12 }}><span style={{ fontSize: 64, fontWeight: 600, letterSpacing: "-.04em", lineHeight: 1, color: "#4ade80" }}>+26</span><span style={{ color: "#a3a3a3" }}>48 → 74</span></div>
              
              <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 16px", borderRadius: 14, background: "#171717" }}><span className="dot" style={{ background: "#0a0a0a", boxShadow: "inset 0 0 0 1px #262626" }}><Ic d={["M3 7h18v13H3z", "M8 7V4h8v3"]} stroke="#4ade80" /></span><span style={{ color: "#d4d4d4" }}>3 job matches above 75% fit</span></div></> },
        ]} />
      </div>
    </section>
  );
}

export function Panels() {
  return <><Gap /><Learn /><Prove /></>;
}

type Lg = [string, string, string, string?];
const top: Lg[] = [["O*NET", "#15803d", "#fff"], ["ESCO", "#fef3c7", "#78350f"], ["Lightcast", "#0a0a0a", "#fff"], ["Public job posts", "#bbf7d0", "#14532d"], ["Open courseware", "#4ade80", "#0a0a0a"], ["ESCO skills", "#dcfce7", "#14532d"]];
const bot: Lg[] = [["bKash", "#0a0a0a", "#4ade80"], ["Nagad", "#166534", "#fff"], ["Rocket", "#dcfce7", "#14532d"], ["UddoktaPay", "#fafafa", "#0a0a0a", "inset 0 0 0 1px #e5e5e5"], ["Card", "#fde68a", "#78350f"], ["Internet banking", "#15803d", "#fff"]];

function Row({ items, rev }: { items: Lg[]; rev?: boolean }) {
  const track = (k: number) => (
    <div className="mq-t" data-mqt key={k}>
      {[0, 1, 2].flatMap((r) => items.map(([n, bg, c, sh]) => <span key={`${r}${n}`} className="lg" style={{ background: bg, color: c, boxShadow: sh }}>{n}</span>))}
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
              <motion.span whileHover={{ y: -2 }} whileTap={{ scale: 0.96 }} style={{ display: "inline-flex" }}><a className="btn btn-w" href="#gap" onClick={(e) => { e.preventDefault(); document.getElementById("gap")?.scrollIntoView({ behavior: "smooth" }); }} style={{ height: 32, fontSize: 14 }}>Discover features</a></motion.span>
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
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 48, flexWrap: "wrap", fontSize: 15 }}>
              <p style={{ margin: 0, maxWidth: 360, fontSize: 18, lineHeight: 1.5, color: "#d4d4d4", letterSpacing: "-.01em" }}>From CV to proven job-readiness. AI coaches you, but your score is earned without AI.</p>
              <nav aria-label="Footer" style={{ display: "flex", gap: 72, flexWrap: "wrap" }}>
                <div style={col}><span style={{ color: "#737373", fontSize: 13 }}>Product</span><Link href="/sign-in" style={fl}>Gap report</Link><Link href="/sign-in" style={fl}>Coach</Link><Link href="/plans" style={fl}>Pricing</Link></div>
                <div style={col}><span style={{ color: "#737373", fontSize: 13 }}>Resources</span><Link href="/docs" style={fl}>Docs</Link><Link href="/docs/architecture" style={fl}>Scoring method</Link><Link href="/verify/nadia-jda-1" style={fl}>Verify a result</Link></div>
              </nav>
            </div>
            <Wordmark text="OBHASH" />
            <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 16, fontSize: 14, color: "#a3a3a3" }}>
              <span>© 2026 OBHASH. All rights reserved.</span>
            </div>
          </div>
        </footer>
      </section>
    </>
  );
}
