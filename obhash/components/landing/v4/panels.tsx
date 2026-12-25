"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { SHARING_OPEN } from "@/lib/uplift/shared";
import { CtaParallax } from "./cta-parallax";
import { Cursor, Faq, Ic, P, Rail, Reel, Mock, SHead, Say, StackCards, Wordmark, MotionToggle } from "./bits";

const G = "#15803d";
const flex = { display: "flex", alignItems: "center" } as const;

function Gap() {
  return (
    <section id="gap">
      <SHead step={1}>Find the gap</SHead>
      <div className="panel" data-panel style={{ background: "radial-gradient(60% 90% at 0% 0%,#fde68a 0%,rgba(253,230,138,0) 70%),radial-gradient(60% 80% at 100% 100%,#86efac 0%,rgba(134,239,172,0) 70%),linear-gradient(115deg,#fef3c7,#f0fdf4 55%,#dcfce7)" }}>
        <p className="sr-only">Example screens: a sample CV with 12 skills found, 2 gaps for a Junior Data Analyst (SQL and Power BI), SQL suggested next, and a learning path of about 6 weeks.</p>
        <div className="stage" data-stage aria-hidden="true">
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
            <span style={{ fontSize: 13, color: "#dcfce7" }}>Recommended next</span>
            <span style={{ fontSize: 28, lineHeight: 1.1, letterSpacing: "-.03em" }}>Your next skill is SQL.</span>
            <div aria-hidden="true" style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 44 }}>
              {[[100, 1], [72, .9], [54, .82], [38, .75], [22, .7]].map(([h, o]) => <span key={h} data-bar style={{ flex: 1, height: `${h}%`, borderRadius: 4, background: `rgba(255,255,255,${o})`, transformOrigin: "bottom" }} />)}
            </div>
            <span style={{ fontSize: 13, color: "#dcfce7" }}>SQL, Power BI, Excel, Statistics, Python · how often each is asked for</span>
            <span style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#0a0a0a", borderRadius: 10, padding: "11px 12px", fontSize: 14 }}>Start module 1<Ic d={P.arrow} size={16} stroke="#fff" sw={2} /></span>
          </div>
          <div className="ln" aria-hidden="true" data-line data-depth="1" style={{ position: "absolute", left: 705, top: 96, width: 2, height: 330, background: "repeating-linear-gradient(180deg,#15803d 0 6px,transparent 6px 12px)", opacity: 0.35, transformOrigin: "top" }} />
          <div className="ui" data-depth="1" style={{ left: 580, top: 60, width: 250, flexDirection: "row", alignItems: "center" }}><span className="av" style={{ background: "#f5f5f5" }}><Ic d={P.play} size={12} fill="#0a0a0a" stroke="none" /></span><div><div>CV uploaded</div><div className="t">12 skills found</div></div></div>
          <div className="ui" data-depth="1" style={{ left: 580, top: 170, width: 250, flexDirection: "row", alignItems: "center", background: "rgba(10,10,10,.94)", color: "#fff", borderColor: "transparent" }}><span className="av" style={{ background: "#4ade80", color: "#0a0a0a" }}>JD</span><div><div>Target role</div><div style={{ fontSize: 13, color: "#a3a3a3" }}>Junior Data Analyst</div></div></div>
          <div className="ui" data-depth="1" style={{ left: 580, top: 280, width: 250, flexDirection: "row", alignItems: "center" }}><span className="av" style={{ background: "#fef3c7" }}><Ic d={P.alert} stroke="#92400e" /></span><div><div>2 gaps found</div><div className="t">SQL · Power BI</div></div></div>
          <div className="ui" data-depth="1" style={{ left: 580, top: 390, width: 250, flexDirection: "row", alignItems: "center" }}><span className="av" style={{ background: "#dcfce7" }}><Ic d={P.check} stroke={G} sw={2.6} /></span><div><div>Path ready</div><div className="t">About 6 weeks, free lessons</div></div></div>
          <Cursor left={800} top={318} />
        </div>
      </div>
      <div className="wrap say-wrap" style={{ paddingTop: 140, paddingBottom: 150, display: "flex", flexDirection: "column", gap: 100 }}>
        <Say>Turn one CV into a clear plan, with every gap ranked by <span className="gt">what matters most for that job.</span></Say>
        <StackCards items={[
          { label: "Read your CV", text: "Upload a PDF or Word file, or paste the text. Every skill we find points back to the CV line it came from.", visual: <Mock alt="Example: three lines from a sample CV, each linked to the skill it shows, such as Excel or Statistics."><CvVisual /></Mock> },
          { label: "Skills for 900+ jobs", text: "Search any job and see the skills it needs, grouped as core, important and useful, from the O*NET database.", visual: <Mock alt="Example: skills for a Junior Data Analyst. SQL and Excel are core, Power BI and Statistics important, Python useful. SQL and Power BI are missing from the CV. Sample from O*NET 31.1."><DemandVisual /></Mock> },
          { label: "Baseline test", text: "A short test sets your starting score for each skill, before any coaching.",
            link: <Link href="/sign-in" style={{ fontSize: 16, fontWeight: 500 }}>Get your gap report →</Link>, visual: <Mock alt="Example: a 20-minute AI-free test with a score of 48 out of 100. Excel 52, Statistics 43, SQL 35, Power BI 30."><BaselineVisual /></Mock> },
        ]} />
      </div>
    </section>
  );
}

const wave = [14, 26, 38, 20, 32, 12, 24, 36, 16, 28, 10, 18, 8];
function Learn() {
  return (
    <section className="dk" style={{ background: "#0a0a0a", color: "#fafafa" }}>
      <SHead dark step={2}>Learn</SHead>
      <div className="panel" data-panel style={{ background: "radial-gradient(55% 90% at 0% 100%,#4ade80 0%,rgba(74,222,128,0) 70%),radial-gradient(50% 70% at 100% 0%,#fef3c7 0%,rgba(254,243,199,0) 70%),linear-gradient(115deg,#bbf7d0,#dcfce7 50%,#f0fdf4)" }}>
        <p className="sr-only">Example screens: a free 12-minute SQL lesson, a chat where the coach answers with questions, a voice mock interview, and this week&apos;s 6 free lessons.</p>
        <div className="stage" data-stage aria-hidden="true">
          <div className="ui" style={{ left: 50, top: 60, width: 280 }}>
            <div aria-hidden="true" style={{ height: 118, borderRadius: 12, background: "linear-gradient(135deg,#14532d,#0a0a0a)", position: "relative", overflow: "hidden" }}>
              <div style={{ position: "absolute", left: 14, top: 14, display: "flex", flexDirection: "column", gap: 5 }}><span style={{ height: 4, width: 90, background: "#4ade80", borderRadius: 2 }} /><span style={{ height: 3, width: 60, background: "rgba(255,255,255,.4)", borderRadius: 2 }} /><span style={{ height: 3, width: 74, background: "rgba(255,255,255,.4)", borderRadius: 2 }} /></div>
              <span style={{ position: "absolute", left: "50%", top: "50%", width: 40, height: 40, margin: "-20px 0 0 -20px", borderRadius: "50%", background: "rgba(255,255,255,.92)", display: "flex", alignItems: "center", justifyContent: "center" }}><Ic d={P.play} size={14} fill="#0a0a0a" stroke="none" /></span>
              <span style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 3, background: "rgba(255,255,255,.2)" }}><span data-prog style={{ display: "block", height: "100%", width: "38%", background: "#4ade80", transformOrigin: "left" }} /></span>
            </div>
            <div><div style={{ fontWeight: 600 }}>SQL joins in 12 minutes</div><div className="t">Free video · open courseware</div></div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span>1 · SELECT and WHERE</span><span style={{ color: "#166534" }}>Done</span></div>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span>2 · GROUP BY</span><span style={{ color: "#166534" }}>Done</span></div>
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
            <span style={{ marginTop: "auto", display: "flex", gap: 6 }}><span style={{ flex: 1, borderRadius: 99, boxShadow: "inset 0 0 0 1px #e5e5e5", padding: "9px 12px", color: "#525252" }}>Ask the coach…</span><span style={{ borderRadius: 99, background: G, color: "#fff", padding: "9px 14px" }}>Hint</span></span>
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
      <div className="wrap say-wrap" style={{ paddingTop: 140, paddingBottom: 150, display: "flex", flexDirection: "column", gap: 100 }}>
        <Say>Learn with a coach that <span className="gt-d">asks before it explains,</span> so the thinking stays yours.</Say>
        <Reel items={[
          { label: "Guide that acts for you", text: "Tell it what you can do or what to change. It shows the change, you approve, it's done. It never helps during tests.", visual: <Mock alt="Example: the learner names two skills, and the guide asks for approval before adding them."><GuideVisual /></Mock> },
          { label: "Free resources first", text: "A path of free courses and videos, ordered for your gaps, with every link checked.", visual: <Mock alt="Example: week 2 of a 6-week path, with free SQL and Power BI lessons of 6 minutes to 2 hours."><PathVisual /></Mock> },
          { label: "Hints before answers", text: "The coach asks a question, then gives a hint, then explains. Never the other way round.",
            link: <Link href="/sign-in" style={{ fontSize: 16, fontWeight: 500, color: "#4ade80" }}>Try the coach →</Link>, visual: <Mock alt="Example: the coach gives one hint, and the learner works out that the answer is LEFT JOIN."><ChatVisual /></Mock> },
          { label: "Practise out loud", text: "Mock interviews by text or voice, scored against the same skills.", visual: <Mock alt="Example: a spoken answer scored for clarity 78, structure 71 and SQL accuracy 64."><InterviewVisual /></Mock> },
        ]} />
      </div>
    </section>
  );
}

const upl = [["SQL", 35, 68], ["Data cleaning", 40, 72], ["Power BI", 30, 61]] as const;
function Prove() {
  return (
    <section>
      <SHead step={3}>Prove it</SHead>
      <div className="panel" data-panel style={{ background: "radial-gradient(55% 90% at 100% 0%,#bbf7d0 0%,rgba(187,247,208,0) 70%),radial-gradient(50% 80% at 0% 100%,#fde68a 0%,rgba(253,230,138,0) 65%),linear-gradient(115deg,#f0fdf4,#fafafa 50%,#dcfce7)" }}>
        <p className="sr-only">Example screens: an uplift report where a sample learner goes from 48 to 74 in 6 weeks, both tests AI-free, with tab and paste counts reported by the browser.</p>
        <div className="stage" data-stage aria-hidden="true">
          <div className="ui" style={{ left: 40, top: 50, width: 220 }}>
            <div style={{ ...flex, gap: 10 }}><span className="av" style={{ background: "#0a0a0a", color: "#4ade80" }}>SL</span><div><div style={{ fontWeight: 600 }}>Sample learner</div><div className="t">Junior Data Analyst</div></div></div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}><div><div className="t">Before</div><div style={{ fontSize: 36, fontWeight: 600, letterSpacing: "-.03em", lineHeight: 1 }}>48</div></div><svg width="80" height="34" viewBox="0 0 80 34" aria-hidden="true"><path data-draw d="M2 30L18 26L34 28L50 16L66 12L78 4" fill="none" stroke={G} strokeWidth="2.5" strokeLinecap="round" /></svg></div>
            <span className="t">5 Oct · AI-free</span>
          </div>
          <div className="ui" style={{ left: 220, top: 150, width: 480, padding: 0, overflow: "hidden", background: "#fff" }}>
            
            <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><b style={{ fontSize: 18, fontWeight: 600 }}>Uplift report</b><span style={{ fontSize: 13, padding: "3px 8px", borderRadius: 99, background: "#dcfce7", color: "#14532d", whiteSpace: "nowrap" }}>Both tests AI-free</span></div>
              <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}><span style={{ fontSize: 52, fontWeight: 600, lineHeight: 1, letterSpacing: "-.04em", color: G }}>+<span data-count="26">26</span></span><span style={{ color: "#525252" }}>48 → 74 in 6 weeks</span></div>
              <div style={{ display: "flex", flexDirection: "column", gap: 9, fontSize: 14 }}>
                {upl.map(([n, a, b]) => (
                  <div key={n} style={{ ...flex, gap: 10 }}><span style={{ width: 96 }}>{n}</span>
                    <span style={{ flex: 1, height: 7, borderRadius: 99, background: "#f0f0f0", position: "relative", overflow: "hidden" }}>
                      <span style={{ position: "absolute", inset: `0 ${100 - a}% 0 0`, background: "#737373" }} />
                      <span data-fill style={{ position: "absolute", left: `calc(${a}% + 2px)`, right: `${100 - b}%`, top: 0, bottom: 0, borderRadius: "0 99px 99px 0", background: G, transformOrigin: "left" }} />
                    </span><b>{a} → {b}</b></div>
                ))}
              </div>
            </div>
          </div>
          <div className="ui" style={{ left: 740, top: 40, width: 200, alignItems: "center", textAlign: "center", gap: 8 }}>
            <svg width="86" height="86" viewBox="0 0 80 80" role="img" aria-label="Tab and paste counts"><circle cx="40" cy="40" r="32" fill="none" stroke="#f0f0f0" strokeWidth="8" /><circle data-ring cx="40" cy="40" r="32" fill="none" stroke={G} strokeWidth="8" strokeLinecap="round" strokeDasharray="201 201" transform="rotate(-90 40 40)" /><path data-tick d="M28 41l8 8 16-17" fill="none" stroke={G} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></svg>
            <b style={{ fontWeight: 600 }}>Tab and paste counts</b><span className="t">Reported by the browser</span>
          </div>
          <div className="ui" style={{ left: 680, top: 340, width: 300, gap: 12, padding: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><b style={{ fontWeight: 600 }}>Skills proven</b><span className="t">in the second test</span></div>
            {upl.map(([r, , v]) => (
              <div key={r} style={{ display: "grid", gridTemplateColumns: "1fr 48px 34px", gap: 10, alignItems: "center", fontSize: 14 }}>
                <span>{r}</span>
                <span style={{ height: 5, borderRadius: 3, background: "#ededed" }}><span data-fill style={{ display: "block", height: "100%", width: `${v}%`, borderRadius: 3, background: G, transformOrigin: "left" }} /></span>
                <b style={{ textAlign: "right" }}>{v}%</b>
              </div>
            ))}
          </div>
          <Cursor left={940} top={372} />
        </div>
      </div>
      <div className="wrap say-wrap" style={{ paddingTop: 140, paddingBottom: 150, display: "flex", flexDirection: "column", gap: 100 }}>
        <Say>A score you earn yourself. Test again, track the change, and prove it <span className="gt">with AI switched off.</span></Say>
        <Rail items={[
          { label: "Coach locked", text: "A new version of the same test. The coach is unavailable until you submit.",
            visual: <Mock alt="Example: an SQL re-assessment with 18:42 left and the coach unavailable."><div style={{ alignSelf: "flex-start", width: 72, height: 72, borderRadius: 20, background: "#0a0a0a", display: "flex", alignItems: "center", justifyContent: "center" }}><Ic d={P.lock} size={32} stroke="#4ade80" sw={2.2} /></div>
              <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 16px", borderRadius: 14, background: "#fff" }}><span className="dot" style={{ background: "#fef3c7" }}><Ic d={P.alert} stroke="#92400e" /></span><div><div style={{ fontWeight: 600 }}>Coach unavailable</div><div style={{ fontSize: 14, color: "#525252" }}>Opens again after you submit</div></div></div>
              <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 16px", borderRadius: 14, background: "#fff", justifyContent: "space-between" }}><span>Re-assessment · SQL</span><b style={{ fontVariantNumeric: "tabular-nums" }}>18:42</b></div></Mock> },
          { label: "Tab and paste counts", text: "Your report shows how often the browser saw you leave the test or paste.",
            visual: <Mock alt="Example: 0 tab switches, 0 paste events, reported by the browser.">{[["Tab switches", "0"], ["Paste events", "0"]].map(([k, v]) => (
              <div key={k} style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 16px", borderRadius: 14, background: "#fff", justifyContent: "space-between" }}><span style={{ display: "flex", alignItems: "center", gap: 12 }}><span className="dot" style={{ background: "#dcfce7" }}><Ic d={P.check} stroke={G} sw={2.6} /></span>{k}</span><b>{v}</b></div>))}
              <span style={{ fontSize: 14, color: G, fontWeight: 500 }}>Reported by the browser</span></Mock> },
          { label: "See your progress", text: "Your uplift report shows both test scores and what changed, skill by skill.",
            link: <Link href="/verify/example" style={{ fontSize: 16, fontWeight: 500, color: "#4ade80" }}>See an example result →</Link>,
            visual: <Mock alt="Example: up 26 points, from 48 to 74, with both tests AI-free."><div style={{ display: "flex", alignItems: "baseline", gap: 12 }}><span style={{ fontSize: 64, fontWeight: 600, letterSpacing: "-.04em", lineHeight: 1, color: "#4ade80" }}>+26</span><span style={{ color: "#a3a3a3" }}>48 → 74</span></div>
              
              <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 16px", borderRadius: 14, background: "#171717" }}><span className="dot" style={{ background: "#0a0a0a", boxShadow: "inset 0 0 0 1px #262626" }}><Ic d="M5 13l4 4L19 7" stroke="#4ade80" /></span><span style={{ color: "#d4d4d4" }}>Both tests AI-free</span></div></Mock> },
        ]} />
      </div>
    </section>
  );
}

export function Panels() {
  return <><Gap /><Learn /><Prove /></>;
}

type Lg = [string, string, string, string?];
const top: Lg[] = [["O*NET", "#15803d", "#fff"], ["ESCO", "#fef3c7", "#78350f"], ["Open courseware", "#0a0a0a", "#4ade80"], ["ESCO skills", "#dcfce7", "#14532d"]];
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
  ["M14 3H6v18h12V7z", "CV skill extraction, "], ["M4 20V10M10 20V4M16 20v-7", "role skill lists, "], ["M4 6h16M4 12h10M4 18h7", "learning paths, "],
  ["M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z", "a Socratic coach, "], [["M9 3h6v11H9z", "M5 11a7 7 0 0 0 14 0"], "voice interviews, "], [["M5 11h14v10H5z", "M8 11V7a4 4 0 0 1 8 0v4"], "AI-free tests, "],
  ["M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z", "tab and paste counts, "], ["M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1", "uplift reports, "], ["M7 2h10v20H7z", "works on any phone"],
];

const faqs: [string, string][] = [
  ["What do I need to start?", "One CV, as a PDF or Word file (or pasted text), and about 30 minutes. No card needed."],
  ["Is it really free?", "Learning is free. We plan to charge only for a re-assessment (৳499 once) and for Plus (৳299 a month). We do not take real payments yet."],
  ["How do you know the score is AI-free?", "OBHASH's AI is locked during any test that counts, and the report shows the tab switches and pastes your browser counted. We cannot see other tools or devices."],
  ["Who can see my results?", `Other learners and employers cannot see them. ${SHARING_OPEN ? "Sharing is your choice and is off until you turn it on." : "Sharing a result by link is not open yet."}`],
  ["Can I pay with bKash or Nagad?", "Not yet. We do not take real payments today, and the checkout in the app is a demo. We plan to accept bKash, Nagad, Rocket, cards and internet banking."],
];

const fl = { color: "#d4d4d4", textDecoration: "none" } as const;
const col = { display: "flex", flexDirection: "column", gap: 9 } as const;

export function Part2({ paused, onToggle }: { paused: boolean; onToggle: () => void }) {
  return (
    <>
      <section className="sec-pad" style={{ padding: "100px 0 140px", borderTop: "1px solid #ededed" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 72 }}>
          <h2 data-reveal className="partners-h" style={{ fontSize: "clamp(40px,3.2vw,64px)", lineHeight: 1.12, textAlign: "center", maxWidth: 680, margin: "0 auto", padding: "0 24px" }}>Open skills data today, local payments later.</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }} role="img" aria-label="Data sources in use: O*NET, ESCO and open courseware. Planned ways to pay, not open yet: bKash, Nagad, Rocket, UddoktaPay, card and internet banking">
            <Row items={top} /><Row items={bot} rev />
          </div>
          <p style={{ margin: "-48px 0 0", padding: "0 24px", fontSize: 16, lineHeight: 1.5, textAlign: "center", color: "#525252" }}>The ways to pay are planned. We do not take real payments yet.</p>
          <div className="wrap" style={{ display: "flex", flexDirection: "column", gap: 40, alignItems: "center" }}>
            <p className="inl" data-reveal>
              {feats.map(([d, t]) => <span key={t}><Ic d={d} size={20} stroke="#15803d" sw={2} />{t}</span>)}
            </p>
            <div data-reveal style={{ width: "100%", maxWidth: 860, boxSizing: "border-box", background: "#0a0a0a", color: "#fafafa", borderRadius: 12, padding: "10px 10px 10px 22px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
              <span style={{ fontSize: 15 }}>All the essentials to go from CV to a test score</span>
              <motion.span whileHover={{ y: -2 }} whileTap={{ scale: 0.96 }} tabIndex={-1} style={{ display: "inline-flex" }}><a className="btn btn-w" href="#gap" onClick={(e) => { e.preventDefault(); document.getElementById("gap")?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }} style={{ height: 32, fontSize: 14 }}>Discover features</a></motion.span>
            </div>
          </div>
        </div>
      </section>

      <section className="sec-pad2" style={{ padding: "40px 0 160px" }}>
        <div className="wrap" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
          <h2 data-reveal style={{ fontSize: "clamp(32px,2.4vw,48px)" }}>Frequently asked questions</h2>
          <Faq items={faqs} />
        </div>
      </section>

      <section data-cta style={{ position: "relative", isolation: "isolate", background: "#0a0a0a", color: "#fafafa", overflow: "clip" }}>
        <div aria-hidden="true" data-glow style={{ position: "absolute", zIndex: -1, left: "15%", top: 0, width: "70%", height: "100%", maxHeight: 2400, background: "radial-gradient(closest-side,rgba(21,128,61,.4),rgba(21,128,61,0))", pointerEvents: "none" }} />
        <CtaParallax />
        <SiteFooter motion={<MotionToggle paused={paused} onToggle={onToggle} />} />
      </section>
    </>
  );
}

/** `motion` is the pause button for pages that move by themselves. */
export function SiteFooter({ motion }: { motion?: React.ReactNode }) {
  return (
        <footer style={{ position: "relative", borderTop: "1px solid #262626" }}>
          <div className="wrap" style={{ maxWidth: 1400, paddingTop: 48, paddingBottom: 32, display: "flex", flexDirection: "column", gap: 40 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 48, flexWrap: "wrap", fontSize: 15 }}>
              <p style={{ margin: 0, maxWidth: 360, fontSize: 18, lineHeight: 1.5, color: "#d4d4d4", letterSpacing: "-.01em" }}>From CV to proven job-readiness. AI coaches you, but your score is earned without AI.</p>
              <nav aria-label="Footer" style={{ display: "flex", gap: 72, flexWrap: "wrap" }}>
                <div style={col}><span style={{ color: "#a3a3a3", fontSize: 13 }}>Product</span><Link href="/pricing" style={fl}>Pricing</Link><Link href="/verify" style={fl}>Shared results</Link><Link href="/sign-in" style={fl}>Sign in</Link></div>
                <div style={col}><span style={{ color: "#a3a3a3", fontSize: 13 }}>Resources</span><Link href="/docs" style={fl}>Docs</Link><Link href="/responsible-ai#scoring" style={fl}>Scoring method</Link><Link href="/responsible-ai" style={fl}>How we use AI</Link><Link href="/accessibility#film" style={fl}>Audio-described film</Link></div>
                <div style={col}><span style={{ color: "#a3a3a3", fontSize: 13 }}>Company</span><Link href="/contact" style={fl}>Contact</Link><Link href="/accessibility" style={fl}>Accessibility</Link><Link href="/security" style={fl}>Security</Link><Link href="/privacy" style={fl}>Privacy</Link><Link href="/terms" style={fl}>Terms</Link></div>
              </nav>
            </div>
            <Wordmark text="OBHASH" />
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 16, fontSize: 14, color: "#a3a3a3" }}>
              <span>© 2026 OBHASH. All rights reserved.</span>
              {motion}
              <Badges />
            </div>
          </div>
        </footer>
  );
}

// Standards we work to. Neither is certified, so the wording must not say "compliant" or "certified".
// GDPR stays "Working towards" until the gaps on /privacy are closed (deleting the sign-in account, a working contact).
const badges: { name: string; note: string; icon: string[]; href?: string }[] = [
  { name: "WCAG 2.2 AA", note: "Designed for", icon: ["M12 5.6h.01", "M7 9.2l5 1 5-1", "M12 10.2v3.6M9.4 18.4l2.6-4.6 2.6 4.6"], href: "/accessibility" },
  { name: "GDPR", note: "Working towards", icon: ["M9.2 11V9a2.8 2.8 0 0 1 5.6 0v2", "M7.8 11h8.4v6H7.8z"], href: "/privacy" },
];

function Badges() {
  return (
    <ul className="badges" aria-label="Accessibility and privacy standards">
      {badges.map((b) => {
        const body = (
          <>
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="11.2" strokeWidth=".8" /><circle cx="12" cy="12" r="9.6" strokeWidth=".8" strokeDasharray=".1 1.9" />
              {b.icon.map((d, i) => <path key={d} d={d} strokeWidth={b.name !== "GDPR" && i === 0 ? 2.4 : undefined} />)}
            </svg>
            <span><small>{b.note}</small> <b>{b.name}</b></span>
          </>
        );
        return <li key={b.name}>{b.href ? <Link className="badge" href={b.href}>{body}</Link> : <span className="badge">{body}</span>}</li>;
      })}
    </ul>
  );
}

// Right-hand screens for the Learn reel. Plain product UI, no decoration.
function Bar2({ title, meta }: { title: string; meta: string }) {
  return <div style={{ display: "flex", justifyContent: "space-between", padding: "14px 18px", borderBottom: "1px solid #262626", fontSize: 14 }}><span style={{ color: "#e5e5e5", fontWeight: 500 }}>{title}</span><span style={{ color: "#8f8f8f" }}>{meta}</span></div>;
}

function PathVisual() {
  const rows: [string, string, string, "done" | "now" | "next"][] = [
    ["SELECT and WHERE", "Video", "9 min", "done"],
    ["GROUP BY", "Article", "6 min", "done"],
    ["Joins, part 1", "Video", "12 min", "now"],
    ["Joins, part 2", "Exercise", "15 min", "next"],
    ["Power BI: first report", "Course", "2 hr", "next"],
  ];
  return (
    <>
      <Bar2 title="SQL · module 4" meta="Week 2 of 6" />
      <ol style={{ listStyle: "none", margin: 0, padding: "6px 0" }}>
        {rows.map(([t, k, m, st]) => (
          <li key={t} style={{ display: "grid", gridTemplateColumns: "20px 1fr auto auto", gap: 14, alignItems: "center", padding: "12px 18px", color: st === "next" ? "#8f8f8f" : "#e5e5e5", background: st === "now" ? "#1c1c1c" : undefined }}>
            <span style={{ width: 14, height: 14, borderRadius: 4, boxShadow: st === "done" ? "none" : "inset 0 0 0 1.5px #525252", background: st === "done" ? "#15803d" : undefined, display: "flex", alignItems: "center", justifyContent: "center" }}>{st === "done" && <Ic d={P.check} size={10} stroke="#fff" sw={3.2} />}</span>
            <span>{t}</span><span style={{ color: "#8f8f8f", fontSize: 13 }}>{k}</span><span style={{ color: "#8f8f8f", fontSize: 13, minWidth: 44, textAlign: "right" }}>{m}</span>
          </li>
        ))}
      </ol>
      <div style={{ padding: "12px 18px", borderTop: "1px solid #262626", fontSize: 13, color: "#8f8f8f" }}>All free · links checked 3 days ago</div>
    </>
  );
}

function ChatVisual() {
  const me = { alignSelf: "flex-end", background: "#262626", color: "#e5e5e5", borderRadius: "12px 12px 3px 12px", padding: "9px 12px" } as const;
  const co = { alignSelf: "flex-start", color: "#d4d4d4", maxWidth: "85%", lineHeight: 1.5 } as const;
  return (
    <>
      <Bar2 title="Coach" meta="SQL joins" />
      <div style={{ display: "flex", flexDirection: "column", gap: 12, padding: 18 }}>
        <span style={co}>Your query drops customers with no orders. Which join keeps every customer?</span>
        <span style={me}>INNER JOIN?</span>
        <span style={{ ...co, borderLeft: "2px solid #4ade80", paddingLeft: 12 }}><span style={{ display: "block", fontSize: 12, color: "#4ade80", marginBottom: 2 }}>Hint 1 of 2</span>An inner join keeps only rows that match on both sides. Which side must stay whole?</span>
        <span style={me}>The left side, so LEFT JOIN</span>
        <span style={co}>Right. Rewrite the query and run it.</span>
      </div>
      <div style={{ display: "flex", gap: 8, padding: "12px 18px", borderTop: "1px solid #262626", fontSize: 14 }}><span style={{ flex: 1, color: "#8f8f8f" }}>Reply to the coach…</span><span style={{ color: "#8f8f8f" }}>Hint</span></div>
    </>
  );
}

function GuideVisual() {
  const me = { alignSelf: "flex-end", background: "#262626", color: "#e5e5e5", borderRadius: "12px 12px 3px 12px", padding: "9px 12px" } as const;
  return (
    <>
      <Bar2 title="Your guide" meta="Asks before every action" />
      <div style={{ display: "flex", flexDirection: "column", gap: 12, padding: 18, fontSize: 14 }}>
        <span style={me}>I know Excel and customer service. I can study 8 hours a week.</span>
        <div style={{ border: "1px solid #14532d", background: "rgba(74,222,128,.06)", borderRadius: 12, padding: 12, display: "flex", flexDirection: "column", gap: 8 }}>
          <span style={{ fontSize: 12, color: "#4ade80", letterSpacing: ".04em", textTransform: "uppercase" }}>Approve this action?</span>
          <span style={{ color: "#e5e5e5" }}>Add to your skills: Microsoft Excel, Customer communication</span>
          <div style={{ display: "flex", gap: 8 }}>
            <span style={{ background: "#15803d", color: "#fff", borderRadius: 8, padding: "4px 12px" }}>Approve</span>
            <span style={{ border: "1px solid #404040", color: "#a3a3a3", borderRadius: 8, padding: "4px 12px" }}>Decline</span>
          </div>
        </div>
        <span style={{ color: "#8f8f8f" }}>✓ Weekly time set to 8 hours</span>
      </div>
    </>
  );
}

function InterviewVisual() {
  const scores: [string, number][] = [["Clarity", 78], ["Structure", 71], ["SQL accuracy", 64]];
  return (
    <>
      <Bar2 title="Mock interview · voice" meta="02:14" />
      <div style={{ padding: 18, display: "flex", flexDirection: "column", gap: 10, fontSize: 14, lineHeight: 1.5 }}>
        <div><span style={{ color: "#8f8f8f" }}>Interviewer · </span><span style={{ color: "#e5e5e5" }}>Tell me about a report you built.</span></div>
        <div><span style={{ color: "#8f8f8f" }}>You · </span><span style={{ color: "#a3a3a3" }}>I built a monthly sales sheet in Excel that the team used to track targets by region…</span></div>
      </div>
      <div style={{ padding: "4px 18px 18px", display: "flex", flexDirection: "column", gap: 12 }}>
        {scores.map(([k, v]) => (
          <div key={k} style={{ display: "grid", gridTemplateColumns: "110px 1fr 32px", gap: 12, alignItems: "center", fontSize: 14 }}>
            <span style={{ color: "#a3a3a3" }}>{k}</span>
            <span style={{ height: 4, background: "#262626", borderRadius: 2 }}><span style={{ display: "block", height: "100%", width: `${v}%`, background: "#e5e5e5", borderRadius: 2 }} /></span>
            <span style={{ color: "#e5e5e5", textAlign: "right" }}>{v}</span>
          </div>
        ))}
      </div>
      <div style={{ padding: "12px 18px", borderTop: "1px solid #262626", fontSize: 13, color: "#8f8f8f" }}>Scored on the same skills as your test</div>
    </>
  );
}

// Right-hand screens for the Find the gap cards.
function LBar({ title, meta }: { title: string; meta: string }) {
  return <div style={{ display: "flex", justifyContent: "space-between", padding: "14px 18px", borderBottom: "1px solid #ededed", fontSize: 14 }}><span style={{ fontWeight: 500 }}>{title}</span><span style={{ color: "#525252" }}>{meta}</span></div>;
}

function CvVisual() {
  const rows: [string, string][] = [["Built monthly sales sheets for 4 regions", "Excel"], ["Course: Business Statistics", "Statistics"], ["Wrote the weekly team report", "Written communication"]];
  return (
    <>
      <LBar title="Sample CV.pdf" meta="12 skills found" />
      <div style={{ padding: "6px 0" }}>
        {rows.map(([line, skill]) => (
          <div key={skill} className="cv-row" style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 16, alignItems: "center", padding: "12px 18px" }}>
            <span style={{ color: "#525252" }}>“{line}”</span>
            <span style={{ fontSize: 13, padding: "4px 10px", borderRadius: 99, background: "#dcfce7", color: "#14532d", whiteSpace: "nowrap" }}>{skill}</span>
          </div>
        ))}
      </div>
    </>
  );
}

function DemandVisual() {
  const rows: [string, string, number, boolean][] = [["SQL", "Core", 100, true], ["Excel", "Core", 100, false], ["Power BI", "Important", 66, true], ["Statistics", "Important", 66, false], ["Python", "Useful", 33, false]];
  return (
    <>
      <LBar title="Junior Data Analyst" meta="Skills for this role" />
      <div style={{ padding: 18, display: "flex", flexDirection: "column", gap: 12 }}>
        {rows.map(([k, label, v, gap]) => (
          <div key={k} style={{ display: "grid", gridTemplateColumns: "90px 1fr 70px", gap: 12, alignItems: "center", fontSize: 14 }}>
            <span>{k}</span>
            <span style={{ height: 8, background: "#ededed", borderRadius: 4 }}><span style={{ display: "block", height: "100%", width: `${v}%`, borderRadius: 4, background: gap ? "#d97706" : "#15803d" }} /></span>
            <span style={{ textAlign: "right", color: "#525252" }}>{label}</span>
          </div>
        ))}
      </div>
      <div style={{ padding: "12px 18px", borderTop: "1px solid #ededed", fontSize: 13, color: "#525252", display: "flex", gap: 16 }}><span><span style={{ color: "#d97706" }}>■</span> Missing from your CV</span><span>Source: O*NET 31.1, sample</span></div>
    </>
  );
}

function BaselineVisual() {
  const rows: [string, number][] = [["Excel", 52], ["Statistics", 43], ["SQL", 35], ["Power BI", 30]];
  return (
    <>
      <LBar title="Baseline test" meta="AI-free · 20 min" />
      <div style={{ padding: 18, display: "flex", alignItems: "baseline", gap: 10 }}><span style={{ fontSize: 48, fontWeight: 600, letterSpacing: "-.04em", lineHeight: 1 }}>48</span><span style={{ color: "#525252" }}>/ 100 overall</span></div>
      <div style={{ padding: "0 18px 18px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        {rows.map(([k, v]) => (
          <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "10px 12px", borderRadius: 10, background: "#fff", boxShadow: "inset 0 0 0 1px #ededed", fontSize: 14 }}><span>{k}</span><b style={{ color: v < 40 ? "#b45309" : "#0a0a0a" }}>{v}</b></div>
        ))}
      </div>
    </>
  );
}
