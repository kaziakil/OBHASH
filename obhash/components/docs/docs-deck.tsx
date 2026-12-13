"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type Slide = { id: string; group: "Product" | "Technical"; label: string; title: string; body: React.ReactNode };

const G = "#16a34a";
const X = ({ children }: { children: React.ReactNode }) => (
  <li className="flex gap-3"><span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-red-50 text-[11px] font-bold text-red-600">✕</span><span>{children}</span></li>
);
const Ok = ({ children }: { children: React.ReactNode }) => (
  <li className="flex gap-3"><span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-green-50 text-[11px] font-bold text-green-700">✓</span><span>{children}</span></li>
);
const Lead = ({ children }: { children: React.ReactNode }) => <p className="text-lg font-semibold leading-7 text-neutral-900">{children}</p>;
const List = ({ children }: { children: React.ReactNode }) => <ul className="mt-5 space-y-3 text-[15px] leading-6 text-neutral-600">{children}</ul>;
const Note = ({ tone = "green", children }: { tone?: "green" | "red"; children: React.ReactNode }) => (
  <p className={`mt-6 rounded-lg border-l-4 p-4 text-sm leading-6 ${tone === "red" ? "border-red-400 bg-red-50 text-red-900" : "border-green-500 bg-green-50 text-green-950"}`}>{children}</p>
);
const Table = ({ head, rows }: { head: string[]; rows: string[][] }) => (
  <div className="mt-5 overflow-x-auto rounded-xl border border-neutral-200">
    <table className="w-full text-left text-sm">
      <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500"><tr>{head.map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
      <tbody>{rows.map((r) => <tr key={r[0]} className="border-t border-neutral-200 align-top">{r.map((c, i) => <td key={i} className={`px-4 py-3 ${i ? "text-neutral-600" : "font-medium text-neutral-900"}`}>{c}</td>)}</tr>)}</tbody>
    </table>
  </div>
);
const Steps = ({ items }: { items: [string, string][] }) => (
  <ol className="mt-5 grid gap-3 sm:grid-cols-2">
    {items.map(([t, d], i) => (
      <li key={t} className="rounded-xl border border-neutral-200 p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-neutral-900"><span className="grid size-6 place-items-center rounded-full bg-neutral-900 text-xs text-white">{i + 1}</span>{t}</div>
        <p className="mt-2 text-sm leading-6 text-neutral-600">{d}</p>
      </li>
    ))}
  </ol>
);
const Rows = ({ items }: { items: [string, string][] }) => (
  <dl className="mt-5 divide-y divide-neutral-200 rounded-xl border border-neutral-200">
    {items.map(([k, v]) => <div key={k} className="flex flex-col gap-1 px-4 py-3 text-sm sm:flex-row sm:gap-6"><dt className="w-56 shrink-0 font-medium text-neutral-900">{k}</dt><dd className="text-neutral-600">{v}</dd></div>)}
  </dl>
);
const Stats = ({ items }: { items: [string, string][] }) => (
  <div className="mt-5 grid gap-3 sm:grid-cols-3">
    {items.map(([v, k]) => <div key={k} className="rounded-xl border border-neutral-200 p-5"><div className="text-3xl font-semibold tracking-tight text-neutral-900">{v}</div><div className="mt-1 text-sm text-neutral-500">{k}</div></div>)}
  </div>
);
const slides: Slide[] = [
  { id: "problem", group: "Product", label: "Problem", title: "The problem", body: <>
    <Lead>Learners can&apos;t tell which skills a job needs, and employers can&apos;t tell who really has them.</Lead>
    <List>
      <X>Graduates and career switchers don&apos;t know which skills their target role asks for, or which they lack.</X>
      <X>Free learning is everywhere, but scattered and unranked.</X>
      <X>AI can now write the CV and the take-home task, so polished work no longer proves ability.</X>
      <X>Training programs report enrolments, rarely whether a learner became job-ready.</X>
    </List>
    <Note tone="red">A certificate shows that someone finished a course. It doesn&apos;t show what they can do without help.</Note>
  </> },
  { id: "solution", group: "Product", label: "Solution", title: "What OBHASH does", body: <>
    <Lead>AI coaches the learner. The score is earned without AI.</Lead>
    <List>
      <Ok>Reads the CV, and the learner confirms each skill.</Ok>
      <Ok>Shows what the target role asks for, with demand from job posts.</Ok>
      <Ok>Runs a baseline assessment with AI switched off, then gives a readiness score from 0 to 100 and ranked gaps.</Ok>
      <Ok>Builds a learning path from free resources first, with a coach that asks before it tells.</Ok>
      <Ok>Runs a second AI-free test on a parallel form and reports the verified uplift, with an opt-in public link.</Ok>
    </List>
    <p className="mt-6 text-sm text-neutral-600">See it working: <Link href="/sign-in" className="font-medium text-green-700 underline">start the demo</Link> or <Link href="/verify" className="font-medium text-green-700 underline">verify a result</Link>.</p>
  </> },
  { id: "journey", group: "Product", label: "How it works", title: "How it works", body: <>
    <Lead>Six steps, from CV to proof.</Lead>
    <Steps items={[
      ["Upload CV", "Skills are extracted and the learner confirms or removes each one."],
      ["Pick a role", "The role profile lists required skills and how often job posts ask for them."],
      ["Baseline test", "18 items, AI locked. Marked by rules, not by a model."],
      ["Gap report", "Readiness score plus gaps ranked by importance, demand and result."],
      ["Learn", "A path of free modules and a Socratic coach, with assistance level recorded."],
      ["Prove it", "A parallel AI-free test. Uplift is the difference, shared only if the learner opts in."],
    ]} />
  </> },
  { id: "data", group: "Product", label: "Data sources", title: "Data sources and provenance", body: <>
    <Lead>Every role page shows where its skills come from.</Lead>
    <Table head={["Source", "Used for", "Status"]} rows={[
      ["ESCO", "Skill and occupation labels", "Live (public API)"],
      ["O*NET Web Services", "Occupation descriptions and skill importance", "Live (public demo service)"],
      ["Lightcast Open Skills", "Skill taxonomy for matching", "Planned"],
      ["Public job posts", "How often each skill is asked for", "Sample data now"],
      ["Open courseware and YouTube", "Free learning modules, link-checked", "Curated sample now"],
    ]} />
    <Note>Figures marked Demo are sample values for this build, not measurements.</Note>
  </> },
  { id: "scoring", group: "Product", label: "Scoring method", title: "Scoring method", body: <>
    <Stats items={[["40%", "CV skill match"], ["60%", "Baseline assessment"], ["0", "AI input to any score"]]} />
    <List>
      <Ok><strong className="text-neutral-900">Readiness</strong> = 0.4 × CV skill match + 0.6 × baseline assessment.</Ok>
      <Ok>Multiple choice is marked automatically. Short answers and the practical task use a fixed rubric shown in the report.</Ok>
      <Ok>Gaps are ranked by importance for the role, demand in job posts and the learner&apos;s result.</Ok>
      <Ok>Uplift comes only from the two AI-free tests. Practice and coach activity never change it.</Ok>
      <Ok>Integrity signals (tab switches, pastes, optional in-browser face count) are shown next to the result. They flag, they never fail anyone.</Ok>
    </List>
  </> },
  { id: "responsible", group: "Product", label: "Responsible AI", title: "Responsible AI", body: <>
    <Rows items={[
      ["Consent", "The learner confirms every extracted skill and can delete their CV and data at any time."],
      ["Visibility", "Public verification and employer visibility stay off until the learner turns them on."],
      ["Camera", "Webcam frames never leave the browser. No emotion scoring."],
      ["Explainability", "Each score can be rebuilt from the stored answers and the rubric."],
      ["AI role", "AI explains and coaches. It never decides a score."],
    ]} />
  </> },
  { id: "pricing", group: "Product", label: "Pricing", title: "Pricing", body: <>
    <Table head={["Plan", "Price", "Includes"]} rows={[
      ["Free", "৳0", "Gap report, learning path, limited coach"],
      ["Readiness pass", "৳499 once", "Both AI-free tests and a verified uplift link"],
      ["Plus", "৳299 / month", "Unlimited coach and interview practice, all roles"],
    ]} />
    <p className="mt-6 text-sm text-neutral-600">Full comparison on the <Link href="/pricing" className="font-medium text-green-700 underline">pricing page</Link>.</p>
  </> },
  { id: "architecture", group: "Technical", label: "Architecture", title: "Architecture", body: <>
    <Lead>Five layers. The backend owns every score.</Lead>
    <div className="mt-5 space-y-2">
      {[["Intake", "CV text and OCR, skill extraction, learner confirms each skill"], ["Market model", "Role profiles from ESCO and O*NET, demand from job posts"], ["Readiness", "AI-free assessment, rule-based score, ranked gaps"], ["Learning", "Path from a vetted catalog, coach with cited sources"], ["Proof", "Second AI-free test, uplift report, opt-in public link"]].map(([t, d], i) => (
        <div key={t} className="flex items-center gap-4 rounded-xl border border-neutral-200 px-4 py-3">
          <span className="font-mono text-xs text-neutral-400">L{i + 1}</span>
          <div><div className="text-sm font-semibold text-neutral-900">{t}</div><div className="text-sm text-neutral-600">{d}</div></div>
        </div>
      ))}
    </div>
    <Note><strong>AI lock.</strong> While an assessment is open, every coach and interview request is rejected. The rule lives in app state, not in a prompt.</Note>
  </> },
  { id: "dataflow", group: "Technical", label: "Data flow", title: "Data flow", body: <>
    <Steps items={[
      ["Screen", "Calls a TanStack Query hook. Screens never read data directly."],
      ["Query hook", "Wraps an async function in store/api and caches the result."],
      ["store/api", "The only code that reads store/data. Same shape as future tables."],
      ["Client store", "Zustand keeps the learner's choices and progress."],
    ]} />
    <p className="mt-6 text-sm text-neutral-600">Moving to a real backend changes only the bodies of the functions in <code className="rounded bg-neutral-100 px-1 font-mono text-xs">store/api</code>.</p>
  </> },
  { id: "stack", group: "Technical", label: "Tech stack", title: "Tech stack", body: <>
    <Rows items={[
      ["Framework", "Next.js (App Router), React 19, TypeScript"],
      ["Styling", "Tailwind CSS 4, shadcn/ui"],
      ["Motion", "Motion and GSAP ScrollTrigger"],
      ["State", "TanStack Query, Zustand"],
      ["Planned backend", "Neon Postgres with pgvector, Better Auth, CASL roles"],
    ]} />
  </> },
  { id: "status", group: "Technical", label: "Today vs planned", title: "What is real today", body: <>
    <Table head={["Area", "Today", "Planned"]} rows={[
      ["CV skill extraction", "Sample CV, scripted extraction", "OCR and LLM extraction"],
      ["Assessments", "18 items per form, forms A and B", "Server scoring with stored rubric"],
      ["AI lock", "Coach not reachable during a test", "Server rejects coach calls"],
      ["Coach and interview", "Scripted Socratic steps", "Retrieval with citations, real model"],
      ["Sign-in and roles", "Demo sign-in, sample learner", "Better Auth and CASL"],
      ["Data", "Static JSON behind async functions", "Neon Postgres with pgvector"],
    ]} />
  </> },
];

const groups = [{ name: "Product" as const, dot: G }, { name: "Technical" as const, dot: "#0a0a0a" }];

export function DocsDeck() {
  const [i, setI] = useState(-1); // -1 = cover
  const [q, setQ] = useState("");
  const lock = useRef(0);
  const main = useRef<HTMLDivElement>(null);
  const total = slides.length;

  const go = useCallback((n: number) => {
    const next = Math.max(-1, Math.min(total - 1, n));
    setI(next);
    history.replaceState(null, "", next < 0 ? "/docs" : `/docs#${slides[next].id}`);
  }, [total]);

  useEffect(() => {
    const id = location.hash.slice(1);
    const n = slides.findIndex((s) => s.id === id);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (n >= 0) setI(n);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === "INPUT") return;
      if (["ArrowDown", "ArrowRight", "PageDown"].includes(e.key)) { e.preventDefault(); go(i + 1); }
      if (["ArrowUp", "ArrowLeft", "PageUp"].includes(e.key)) { e.preventDefault(); go(i - 1); }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [i, go]);

  const onWheel = (e: React.WheelEvent) => {
    const el = main.current;
    if (el && el.scrollHeight > el.clientHeight + 4) {
      const atTop = el.scrollTop <= 0, atEnd = el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
      if ((e.deltaY > 0 && !atEnd) || (e.deltaY < 0 && !atTop)) return;
    }
    if (Math.abs(e.deltaY) < 20 || Date.now() - lock.current < 700) return;
    lock.current = Date.now();
    go(i + (e.deltaY > 0 ? 1 : -1));
  };

  const hits = useMemo(() => q.trim() ? slides.filter((s) => (s.label + s.title).toLowerCase().includes(q.toLowerCase())) : null, [q]);
  const s = i >= 0 ? slides[i] : null;

  return (
    <div className="flex h-dvh flex-col bg-white text-neutral-900" style={{ fontFamily: "var(--font-inter), system-ui, sans-serif" }}>
      <header className="flex h-14 shrink-0 items-center gap-4 border-b border-neutral-200 px-4">
        <Link href="/" className="flex items-center gap-3"><Image src="/brand/obhash-logo-primary.svg" alt="OBHASH" width={120} height={22} priority /></Link>
        <span className="hidden text-sm text-neutral-400 sm:inline">/ Docs</span>
        <div className="relative mx-auto w-full max-w-xs">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search sections…" aria-label="Search sections" className="h-9 w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 text-sm outline-none focus:border-neutral-400" />
          {hits && (
            <ul className="absolute inset-x-0 top-11 z-30 rounded-lg border border-neutral-200 bg-white p-1 shadow-lg">
              {hits.length ? hits.map((h) => (
                <li key={h.id}><button onClick={() => { go(slides.indexOf(h)); setQ(""); }} className="flex w-full justify-between rounded-md px-3 py-2 text-left text-sm hover:bg-neutral-100"><span>{h.title}</span><span className="text-xs text-neutral-400">{h.group}</span></button></li>
              )) : <li className="px-3 py-2 text-sm text-neutral-500">No section matches.</li>}
            </ul>
          )}
        </div>
        <span className="hidden font-mono text-xs text-neutral-400 sm:inline">{String(i + 1).padStart(2, "0")} / {total}</span>
        <Link href="/sign-in" className="rounded-lg bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white">Try the demo</Link>
      </header>
      <div className="h-0.5 bg-neutral-100"><motion.div className="h-full" style={{ background: G }} animate={{ width: `${((i + 1) / total) * 100}%` }} /></div>

      <div className="flex min-h-0 flex-1">
        <nav aria-label="Documentation" className="hidden w-60 shrink-0 overflow-y-auto border-r border-neutral-200 p-4 md:block">
          {groups.map((g) => (
            <div key={g.name} className="mb-6">
              <p className="mb-2 flex items-center gap-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-neutral-400"><span className="size-1.5 rounded-full" style={{ background: g.dot }} />{g.name === "Product" ? "Product" : "Technical docs"}</p>
              <ul className="space-y-0.5">
                {slides.map((sl, n) => sl.group === g.name && (
                  <li key={sl.id}><button onClick={() => go(n)} className={`w-full rounded-md px-2 py-1.5 text-left text-sm transition-colors ${n === i ? "bg-green-50 font-medium text-green-800" : "text-neutral-600 hover:bg-neutral-100"}`}>{sl.label}</button></li>
                ))}
              </ul>
            </div>
          ))}
          <p className="mt-8 flex items-center gap-2 px-2 text-xs text-neutral-400"><span className="rounded border border-neutral-200 px-1.5 py-0.5 font-mono">v1.0</span><span className="rounded bg-green-50 px-1.5 py-0.5 text-green-700">Demo build</span></p>
        </nav>

        <div className="relative flex min-w-0 flex-1 flex-col">
          <div ref={main} onWheel={onWheel} className="min-h-0 flex-1 overflow-y-auto">
            <AnimatePresence mode="wait">
              {s ? (
                <motion.article key={s.id} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.3 }} className="mx-auto max-w-3xl px-6 py-10 md:px-10">
                  <div className="flex items-center justify-between">
                    <span className={`rounded-md px-2 py-1 text-[11px] font-semibold uppercase tracking-wider ${s.group === "Product" ? "bg-green-50 text-green-700" : "bg-neutral-100 text-neutral-700"}`}>{s.group === "Product" ? "Product" : "Technical docs"}</span>
                    <span className="font-mono text-xs text-neutral-400">{i + 1} / {total}</span>
                  </div>
                  <h1 className="mt-4 text-4xl font-semibold tracking-tight">{s.title}</h1>
                  <div className="mt-6 border-t border-neutral-200 pt-8">{s.body}</div>
                </motion.article>
              ) : (
                <motion.section key="cover" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: -16 }} className="relative grid min-h-full place-items-center px-6 text-center" style={{ background: "radial-gradient(60% 50% at 50% 40%, rgba(22,163,74,.08), transparent)" }}>
                  <div>
                    <div className="flex justify-center gap-2 text-xs"><span className="rounded-md border border-neutral-200 px-2 py-0.5 font-mono">v1.0</span><span className="rounded-md bg-green-50 px-2 py-0.5 text-green-700">Docs</span></div>
                    <h1 className="mt-5 text-6xl font-semibold tracking-tight">OBHASH SkillBridge</h1>
                    <p className="mx-auto mt-4 max-w-xl text-lg text-neutral-600">From CV to proven job-readiness. <strong className="text-neutral-900">AI coaches, the score is earned without AI.</strong></p>
                    <p className="mt-4 text-xs text-neutral-400">{total} sections · scroll or use ↑ ↓</p>
                    <div className="mt-6 flex justify-center gap-3">
                      <button onClick={() => go(0)} className="rounded-lg bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white">Read the product docs</button>
                      <button onClick={() => go(slides.findIndex((x) => x.group === "Technical"))} className="rounded-lg border border-neutral-200 px-5 py-2.5 text-sm font-medium">Technical docs</button>
                    </div>
                  </div>
                </motion.section>
              )}
            </AnimatePresence>
          </div>

          <footer className="flex h-12 shrink-0 items-center justify-between border-t border-neutral-200 px-6 text-sm">
            <button onClick={() => go(i - 1)} disabled={i < 0} className="text-neutral-500 hover:text-neutral-900 disabled:opacity-30">↑ {i > 0 ? slides[i - 1].label : "Previous"}</button>
            <div className="hidden gap-1 sm:flex">
              {slides.map((sl, n) => <button key={sl.id} aria-label={sl.label} onClick={() => go(n)} className="h-1.5 rounded-full transition-all" style={{ width: n === i ? 18 : 6, background: n === i ? G : "#e5e5e5" }} />)}
            </div>
            <button onClick={() => go(i + 1)} disabled={i >= total - 1} className="text-neutral-500 hover:text-neutral-900 disabled:opacity-30">{i < total - 1 ? slides[i + 1].label : "Next"} ↓</button>
          </footer>
        </div>
      </div>
    </div>
  );
}
