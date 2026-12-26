"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { OnetCredit } from "@/components/app/onet-credit";
import { ArrowRight, Check, X as XIcon, type LucideIcon } from "lucide-react";
import { jobsOpen } from "@/lib/jobs/open";
import { SHARING_OPEN } from "@/lib/uplift/shared";
import uplift from "@/store/data/uplift.json";

export type Group = "Pitch" | "Technical";
export type Section = { id: string; group: Group; label: string; title: string; body: React.ReactNode };

/* ---------- figures ---------- */
const live = {
  // From data/tests/junior-data-analyst.json, which holds the answers and must never reach the browser (scripts/check-answers.mjs)
  items: 36,
  forms: 2,
  // From the sample learner, not a real one
  weeks: uplift.weeksToReady,
};

/* ---------- building blocks ---------- */
const Lead = ({ children }: { children: React.ReactNode }) => <p className="text-lg font-semibold leading-7 text-neutral-900">{children}</p>;
const List = ({ children }: { children: React.ReactNode }) => <ul className="mt-5 space-y-3 text-[15px] leading-6 text-neutral-600">{children}</ul>;
const Mark = ({ icon: Icon, tone, children }: { icon: LucideIcon; tone: string; children: React.ReactNode }) => (
  <li className="flex gap-3"><span className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full ${tone}`} aria-hidden><Icon className="size-3" strokeWidth={3} /></span><span>{children}</span></li>
);
const X = ({ children }: { children: React.ReactNode }) => <Mark icon={XIcon} tone="bg-red-50 text-red-600">{children}</Mark>;
const Ok = ({ children }: { children: React.ReactNode }) => <Mark icon={Check} tone="bg-green-50 text-green-700">{children}</Mark>;
const Go = ({ children }: { children: React.ReactNode }) => <Mark icon={ArrowRight} tone="bg-neutral-100 text-neutral-700">{children}</Mark>;
const Note = ({ tone = "green", children }: { tone?: "green" | "red" | "grey"; children: React.ReactNode }) => {
  const c = { green: "border-green-500 bg-green-50 text-green-950", red: "border-red-400 bg-red-50 text-red-900", grey: "border-neutral-300 bg-neutral-50 text-neutral-700" }[tone];
  return <p className={`mt-6 rounded-lg border-l-4 p-4 text-sm leading-6 ${c}`}>{children}</p>;
};
const Table = ({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) => (
  <div className="mt-5 overflow-x-auto rounded-xl border border-neutral-200">
    <table className="w-full text-left text-sm">
      <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500"><tr>{head.map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
      <tbody>{rows.map((r, n) => <tr key={n} className="border-t border-neutral-200 align-top">{r.map((c, i) => <td key={i} className={`px-4 py-3 ${i ? "text-neutral-600" : "font-medium text-neutral-900"}`}>{c}</td>)}</tr>)}</tbody>
    </table>
  </div>
);
const Steps = ({ items, cols = 2 }: { items: [string, string][]; cols?: 2 | 3 }) => (
  <ol className={`mt-5 grid gap-3 ${cols === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
    {items.map(([t, d], i) => (
      <li key={t} className="rounded-xl border border-neutral-200 p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-neutral-900"><span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-neutral-900 text-xs leading-none tabular-nums text-white">{i + 1}</span>{t}</div>
        <p className="mt-2 text-sm leading-6 text-neutral-600">{d}</p>
      </li>
    ))}
  </ol>
);
const Rows = ({ items }: { items: [string, React.ReactNode][] }) => (
  <dl className="mt-5 divide-y divide-neutral-200 rounded-xl border border-neutral-200">
    {items.map(([k, v]) => <div key={k} className="flex flex-col gap-1 px-4 py-3 text-sm sm:flex-row sm:gap-6"><dt className="w-48 shrink-0 font-medium text-neutral-900">{k}</dt><dd className="text-neutral-600">{v}</dd></div>)}
  </dl>
);
const Stats = ({ items }: { items: [string | number, string][] }) => (
  <div className={`mt-5 grid gap-3 ${items.length === 4 ? "grid-cols-2 sm:grid-cols-4" : "sm:grid-cols-3"}`}>
    {items.map(([v, k]) => <div key={k} className="rounded-xl border border-neutral-200 p-5"><div className="text-3xl font-semibold tracking-tight text-neutral-900">{v}</div><div className="mt-1 text-sm text-neutral-500">{k}</div></div>)}
  </div>
);
const A = ({ href, children }: { href: string; children: React.ReactNode }) => <Link href={href} className="font-medium text-green-700 underline underline-offset-2">{children}</Link>;
const Pill = ({ s }: { s: "Live" | "Demo" | "Next" | "Later" }) => {
  const c = { Live: "bg-green-50 text-green-700", Demo: "bg-amber-50 text-amber-700", Next: "bg-blue-50 text-blue-700", Later: "bg-neutral-100 text-neutral-600" }[s];
  return <span className={`whitespace-nowrap rounded px-1.5 py-0.5 text-[11px] font-semibold ${c}`}>{s}</span>;
};

/* ---------- diagrams (inline SVG) ---------- */
function Box({ x, y, w, h, t, s, dark }: { x: number; y: number; w: number; h: number; t: string; s?: string | string[]; dark?: boolean }) {
  const lines = s ? [s].flat() : []; // SVG text does not wrap, so a long label comes as two lines
  const top = y + h / 2 - 7 * (lines.length - 1);
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={10} fill={dark ? "#0a0a0a" : "#fff"} stroke={dark ? "#0a0a0a" : "#d4d4d4"} />
      <text x={x + w / 2} y={lines.length ? top - 3 : y + h / 2 + 5} textAnchor="middle" fontSize={14} fontWeight={600} fill={dark ? "#fff" : "#0a0a0a"}>{t}</text>
      {lines.map((l, i) => <text key={l} x={x + w / 2} y={top + 15 + i * 14} textAnchor="middle" fontSize={11} fill={dark ? "#a3a3a3" : "#737373"}>{l}</text>)}
    </g>
  );
}
const Arrow = ({ d }: { d: string }) => <path d={d} fill="none" stroke="#16a34a" strokeWidth={1.6} markerEnd="url(#ah)" />;
const Defs = () => <defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#16a34a" /></marker></defs>;

function ArchitectureDiagram() {
  return (
    <svg viewBox="0 0 680 330" className="mt-5 w-full rounded-xl border border-neutral-200 bg-neutral-50" role="img" aria-label="Architecture: UI to query hooks to API layer to services to data">
      <Defs />
      <Box x={20} y={30} w={150} h={56} t="UI" s="Next.js screens" dark />
      <Box x={20} y={140} w={150} h={56} t="Query hooks" s="TanStack Query" />
      <Box x={20} y={250} w={150} h={56} t="Client store" s="Zustand, learner choices" />
      <Box x={260} y={140} w={160} h={56} t="API layer" s="store/api functions" dark />
      <Box x={510} y={30} w={150} h={56} t="Scoring" s="plain rules, no AI" />
      <Box x={510} y={110} w={150} h={56} t="AI services" s="coach, extraction" />
      <Box x={510} y={190} w={150} h={56} t="Skill list" s="O*NET, some ESCO" />
      <Box x={510} y={270} w={150} h={46} t="Data" s="Postgres, Blob, BigQuery" />
      <Arrow d="M95 86 V136" /><Arrow d="M95 250 V200" /><Arrow d="M170 168 H256" />
      <Arrow d="M420 160 C470 160 460 58 506 58" /><Arrow d="M420 165 C470 165 470 138 506 138" />
      <Arrow d="M420 172 C470 172 470 218 506 218" /><Arrow d="M420 178 C470 178 460 293 506 293" />
      <text x={300} y={232} textAnchor="middle" fontSize={11} fill="#b91c1c">AI lock: no coach calls during a test</text>
    </svg>
  );
}
function FlowDiagram() {
  const n: [string, string[]][] = [["Input", ["CV or skills,", "chosen role"]], ["Processing", ["skills matched", "to our skill list"]], ["Assessment", ["test without AI help,", "fixed checklist"]], ["AI", ["lessons, coach,", "mock interviews"]], ["Output", ["readiness, gaps,", "uplift"]]];
  return (
    <svg viewBox="0 0 680 210" className="mt-5 w-full rounded-xl border border-neutral-200 bg-neutral-50" role="img" aria-label="Data flow: input, processing, assessment, AI, output, with a feedback loop">
      <Defs />
      {n.map(([t, s], i) => <Box key={t} x={14 + i * 134} y={42} w={116} h={82} t={t} s={s} dark={i === 2} />)}
      {n.slice(1).map((_, i) => <Arrow key={i} d={`M${130 + i * 134} 83 H${144 + i * 134}`} />)}
      <Arrow d="M604 124 V160 H340 H80 V128" />
      <text x={340} y={180} textAnchor="middle" fontSize={12} fill="#15803d">Feedback: re-assessment results re-rank gaps and the learning path</text>
    </svg>
  );
}

/* ---------- team ---------- */
// Shown with next/image only: a plain img would tell Supabase the visitor's IP address (see /privacy and next.config.ts).
const AV = "https://tsqgdkytytvunvyguinh.supabase.co/storage/v1/object/public/avatars/";
const av = (id: string, ts: string) => `${AV}${id}/profiles-${id}-${ts}.jpg`;
export const team = [
  { name: "Kazi Akil Ahmed", role: "Team lead", photo: av("45872561-76ca-4093-8de4-7a62f9e43ea5", "1795195969153") },
  { name: "Mahmudun Nabi Kajal", role: "Full-stack developer", photo: av("58e0593e-e1b7-4ed2-8993-4974f5e66c0a", "1778592443273") },
  { name: "Md. Mehedi Hasan Nayeem", role: "AI/ML engineer", photo: av("1f4af8f1-2c5c-40a9-9d83-51ba1a79cefd", "1778602596051") },
  { name: "Zafar Muhammed Akram", role: "Product and UX designer", photo: av("706c8889-20ac-4157-91a6-de26aefd1227", "1793350811833"), pos: "object-top" },
  { name: "Rafia Anjum", role: "Product and UX designer", photo: av("f3605722-9c4b-4c55-ad0c-3c53cafcd473", "1795173714947") },
  { name: "Ibrahim Abrar Billah", role: "Domain expert", photo: av("6760f8a1-05d9-4a08-85ba-65c9bd75c058", "1795186092216") },
] as { name: string; role: string; photo?: string; email?: string; pos?: string }[];

function Avatar({ name, photo, pos = "object-center" }: { name: string; photo?: string; pos?: string }) {
  const [bad, setBad] = useState(false);
  const initials = name.replace(/^Md\.\s*/, "").split(" ").slice(0, 2).map((w) => w[0]).join("");
  return (
    <div className="mx-auto size-24 overflow-hidden rounded-full bg-green-50 ring-4 ring-white outline outline-1 outline-neutral-200">
      {photo && !bad
        ? <Image src={photo} alt={name} width={96} height={96} onError={() => setBad(true)} className={`size-full object-cover ${pos}`} />
        : <div className="grid size-full place-items-center text-2xl font-semibold text-green-700">{initials}</div>}
    </div>
  );
}
function Team() {
  return (
    <>
      <Lead>Team PastForward. Six people across product, engineering, AI and the domain.</Lead>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {team.map((m) => (
          <div key={m.name} className="rounded-xl border border-neutral-200 p-5 text-center">
            <Avatar name={m.name} photo={m.photo} pos={m.pos} />
            <div className="mt-4 text-sm font-semibold text-neutral-900">{m.name}</div>
            <div className="mt-1 text-xs text-neutral-500">{m.role}</div>
            {m.email && <a href={`mailto:${m.email}`} className="mt-2 block truncate text-xs text-green-700 underline">{m.email}</a>}
          </div>
        ))}
      </div>
    </>
  );
}

/* ---------- sections ---------- */
export const sections: Section[] = [
  /* ----- pitch ----- */
  { id: "problem", group: "Pitch", label: "Problem", title: "The problem", body: <>
    <Lead>Learners can&apos;t tell which skills a job needs, and employers can&apos;t tell who really has them.</Lead>
    <List>
      <X>Graduates and career switchers don&apos;t know which skills their target role asks for, or which they lack.</X>
      <X>Free learning is everywhere, but scattered and unranked.</X>
      <X>AI now writes the CV and the take-home task, so polished work no longer proves ability.</X>
      <X>Training programs report enrolments, rarely whether a learner became job-ready.</X>
    </List>
    <Note tone="red">A certificate shows someone finished a course. It doesn&apos;t show what they can do without help.</Note>
  </> },
  { id: "solution", group: "Pitch", label: "Solution", title: "The solution", body: <>
    <Lead>AI coaches the learner. The score is earned without AI.</Lead>
    <List>
      <Ok>Reads the CV, and the learner confirms each skill.</Ok>
      <Ok>Shows the skills the target role needs, for any of 900+ jobs, from the O*NET database.</Ok>
      <Ok>Runs a baseline test with our AI help switched off, then gives a 0–100 readiness score and ranked gaps.</Ok>
      <Ok>For over 600 of these roles, builds a learning path of free AI-written lessons, with a coach that asks before it tells.</Ok>
      <Ok>Runs a second AI-free test on a parallel form and reports the uplift, {SHARING_OPEN ? "shared only if the learner opts in" : "visible only to the learner for now"}.</Ok>
    </List>
  </> },
  { id: "why-now", group: "Pitch", label: "Why now", title: "Why now", body: <>
    <List>
      <Go>Generative AI made CVs and assignments cheap to fake, so employers need a signal AI can&apos;t inflate.</Go>
      <Go>Open skill taxonomies (ESCO, O*NET, Lightcast) are free and machine-readable, so role models no longer need a research team.</Go>
      <Go>Free courses already cover most entry-level skills. What&apos;s missing is knowing which ones to take and proving they worked.</Go>
      <Go>Mobile wallets make small one-off payments easy, so a learner can pay for one readiness pass instead of a subscription.</Go>
    </List>
  </> },
  { id: "demo", group: "Pitch", label: "Product demo", title: "Product demo", body: <>
    <Lead>The full learner journey runs in this build.</Lead>
    <Steps cols={3} items={[
      ["Sign in", "Continue with Google, then add a CV or your skills and choose a role."],
      ["Baseline", "Take form A of the AI-free test."],
      ["Gap report", "See the readiness score and ranked gaps for the chosen role."],
      ["Learn", "Finish lessons and practise with the Socratic coach."],
      ["Re-assess", "After enough lessons, take form B of the AI-free test."],
      ["Uplift", "See before and after, skill by skill. A shared result looks like the example page."],
    ]} />
  </> },
  { id: "market", group: "Pitch", label: "Market", title: "Market opportunity", body: <>
    <Lead>Three groups need proof of readiness, and two of them pay for it.</Lead>
    <Table head={["Segment", "Need", "Pays?"]} rows={[
      ["Graduates and career switchers", "Know the gaps, close them, prove it", "Free core, small optional passes"],
      ["Universities and training centres", "Show that programmes make people job-ready", "Yes, seats per term"],
      ["Employers hiring for entry roles", "Screen out AI-polished CVs", "Yes, per hire or assessment credit"],
      ["Workforce and reskilling agencies", "Know which skills to fund", "Later, insights licence"],
    ]} />
  </> },
  { id: "business", group: "Pitch", label: "Business model", title: "Business model", body: <>
    <Lead>Free for learners. Paid by the people who benefit from job-ready people.</Lead>
    <Table head={["Stream", "Who pays", "Price (proposed)"]} rows={[
      ["Free core", "Nobody", "৳0"],
      ["Readiness pass", "Learner", "৳499 once"],
      ["Plus", "Learner", "৳299 / month or ৳1,999 / year"],
      ["Institution seats", "Universities, training centres", "Per learner per term"],
      ["Employer access", "Employers", "Per hire or assessment credit"],
    ]} />
    <p className="mt-6 text-sm text-neutral-600">Full plans on the <A href="/pricing">pricing page</A>.</p>
  </> },
  { id: "competition", group: "Pitch", label: "Competition", title: "Competition", body: <>
    <Table head={["", "Built for", "Per-learner gap", "AI-free proof"]} rows={[
      ["Guild", "Employers (education benefit)", "✕", "✕"],
      ["Eightfold AI", "Enterprise recruiting", "Partial", "✕"],
      ["Cornerstone / SkyHive", "Enterprise HR", "Partial", "✕"],
      ["Degreed", "Enterprise learning", "Partial", "✕"],
      ["OBHASH", "Learners, then institutions and employers", "✓", "Partial"],
    ]} />
    <p className="mt-4 text-sm text-neutral-600">Partial: our own AI is off during a test, but we can&apos;t block other AI tools. We count tab switches and pastes.</p>
  </> },
  { id: "advantage", group: "Pitch", label: "Advantage", title: "Unique advantage", body: <>
    <List>
      <Ok><strong className="text-neutral-900">The AI lock.</strong> The server refuses the assistant, the coach and mock interviews while a test is open. It is not left to a prompt, so our AI can&apos;t help with a score.</Ok>
      <Ok><strong className="text-neutral-900">Before and after, on parallel forms.</strong> Uplift compares two AI-free tests with different questions, but the same length and question types, so a learner can&apos;t raise the score by repeating remembered answers.</Ok>
      <Ok><strong className="text-neutral-900">Explainable scores.</strong> Every gap says why it matters: how important the skill is for the role and the learner&apos;s own result.</Ok>
      <Ok><strong className="text-neutral-900">Low cost to serve.</strong> Open taxonomies, and lessons that are written once per skill and shared by every learner.</Ok>
    </List>
  </> },
  { id: "gtm", group: "Pitch", label: "Go-to-market", title: "Go-to-market", body: <>
    <Steps items={[
      ["Learners", "Free gap report and a readiness score bring people in."],
      ["Institution pilot", "Run one or two cohorts through both tests and publish the uplift."],
      ["Employers", "Use pilot results to offer tested candidates for hard-to-fill entry roles."],
      ["Agencies", "Sell demand insights once job-post data is credible at scale."],
    ]} />
  </> },
  { id: "team", group: "Pitch", label: "Team", title: "Team", body: <Team /> },
  { id: "vision", group: "Pitch", label: "Vision", title: "Vision", body: <>
    <Lead>A readiness score that employers trust as much as a degree, earned in weeks instead of years.</Lead>
    <List>
      <Go>Every learner knows their exact gaps for any role, and the cheapest way to close them.</Go>
      <Go>Institutions are judged on uplift, not enrolment.</Go>
      <Go>Employers hire on tested skills, and an AI-polished CV stops being an advantage.</Go>
    </List>
  </> },

  /* ----- technical ----- */
  { id: "overview", group: "Technical", label: "Product overview", title: "Product overview", body: <>
    <Rows items={[
      ["What it does", "Turns a CV and a target role into a readiness score, ranked gaps, a free learning path and a before/after uplift."],
      ["Target users", "Graduates and career switchers first. Institutions and employers next."],
      ["Core use cases", "Find my gaps · Learn with a coach · Prove readiness" + (SHARING_OPEN ? " · Share a result" : "")],
      ["Rule that shapes everything", "AI may coach, explain and check a written answer against a fixed list. It never sets a score."],
    ]} />
  </> },
  { id: "features", group: "Technical", label: "Feature matrix", title: "Feature matrix", body: <>
    <Table head={["Feature", "Status", "Where"]} rows={[
      ["CV intake and skill confirmation", <Pill key="s" s="Live" />, "/cv"],
      ["Role catalog (900+ jobs)", <Pill key="s" s="Live" />, "/roles"],
      ["Baseline AI-free assessment", <Pill key="s" s="Live" />, "/assessment"],
      ["Readiness score and ranked gaps", <Pill key="s" s="Live" />, "/readiness"],
      ["Learning path (over 600 roles)", <Pill key="s" s="Live" />, "/path"],
      ["Assistant", <Pill key="s" s="Live" />, "/chat, and a button on learner pages"],
      ["Socratic coach", <Pill key="s" s="Live" />, "/coach"],
      ["Re-assessment and uplift", <Pill key="s" s="Live" />, "/reassess, /uplift"],
      ["Public result page", <Pill key="s" s={SHARING_OPEN ? "Live" : "Next"} />, <A key="l" href="/verify/example">/verify/example</A>],
      ["Mock interview, text, voice and video", <Pill key="s" s="Live" />, "/interview, /voice-interview, /video-interview"],
      ["CV builder", <Pill key="s" s="Live" />, "/cv-builder"],
      ["Portfolio", <Pill key="s" s="Live" />, "/portfolio"],
      ["Study reminders", <Pill key="s" s="Live" />, "/reminders"],
      ["Progress dashboard", <Pill key="s" s="Live" />, "/dashboard"],
      ["Explore roles close to your skills", <Pill key="s" s="Live" />, "/pivots"],
      ["Job matches", <Pill key="s" s={jobsOpen ? "Live" : "Next"} />, jobsOpen ? "/jobs" : "Built, off until a job source agrees"],
      ["Plans and checkout", <Pill key="s" s="Demo" />, "/plans"],
      ["Agent access", <Pill key="s" s="Next" />, "/agent-access"],
      ["Institution and employer dashboards", <Pill key="s" s="Next" />, "—"],
      ["Regional demand insights", <Pill key="s" s="Later" />, "—"],
    ]} />
    <p className="mt-4 text-xs text-neutral-500"><Pill s="Live" /> works on real rules · <Pill s="Demo" /> sample data, labelled in the app · <Pill s="Next" /> not open yet · <Pill s="Later" /> planned. Learner pages open after Google sign-in.</p>
  </> },
  { id: "architecture", group: "Technical", label: "Architecture", title: "Architecture", body: <>
    <Lead>Screens never touch data directly. Everything goes through one API layer.</Lead>
    <ArchitectureDiagram />
    <Note>The API layer calls server routes. Each learner route checks the sign-in and reads only the learner&apos;s own rows in Postgres. CV files that learners ask us to keep are in private Vercel Blob storage. Saved assistant chats move to Google BigQuery about once a day. Plans and orders are still sample data.</Note>
  </> },
  { id: "dataflow", group: "Technical", label: "Data flow", title: "Data flow", body: <>
    <FlowDiagram />
    <Steps items={[
      ["Input", "CV text and the chosen role. The learner confirms every extracted skill."],
      ["Processing", "Our code matches the skills to our skill list, which is built on O*NET. The skills of a role are grouped as core, important and useful."],
      ["Assessment", "A test without AI help. AI finds which checklist points a written answer covers; code sets the score."],
      ["AI + output", "Fixed rules turn the gaps into a learning path. AI writes the lessons and runs the coach and mock interviews. None of these change the readiness score."],
    ]} />
  </> },
  { id: "stack", group: "Technical", label: "Tech stack", title: "Technology stack", body: <>
    <Rows items={[
      ["Frontend", "Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui on Base UI"],
      ["Motion", "Motion, GSAP ScrollTrigger"],
      ["State", "TanStack Query for data, Zustand for the browser's copy of the profile"],
      ["Backend", "Next.js route handlers, Neon Auth with Google sign-in"],
      ["Database", "Neon Postgres with Prisma"],
      ["Other storage", "Vercel Blob for CV files that learners ask us to keep, Google BigQuery for saved assistant chats"],
      ["AI", "Hosted models for CV reading, lessons, test questions, coach, interview feedback and the assistant"],
      ["Infra", "Vercel"],
    ]} />
  </> },
  { id: "data-layer", group: "Technical", label: "Data layer", title: "Data layer", body: <>
    <Stats items={[["2,300+", "skills in our list"], ["900+", "roles"], ["7,000+", "links between roles and skills"]]} />
    <p className="mt-2 text-xs text-neutral-500">Rounded down from the O*NET data that we load into our database.</p>
    <Table head={["Source", "Used for", "Status"]} rows={[
      ["ESCO", "Standard names for a few of our skills", "Live (fixed text in our skill list)"],
      ["O*NET 31.1 Database", "Occupations, their skills and daily tasks", "Live (our database)"],
      ["Lightcast Open Skills", "Skill taxonomy for matching", "Planned"],
      ["AI-written lessons", "Lessons and practice tasks for each skill, shared by all learners", "Live, labelled until a person reviews them"],
      ["Test questions", "The baseline and re-test of each role, shared by all learners", "Live. Handwritten for Junior Data Analyst. AI writes the others, and no person has checked them all"],
    ]} />
    <Table head={["Learner data", "Where it is kept"]} rows={[
      ["Profile, skills, test results, progress", "Neon Postgres"],
      ["CV file, only if the learner asks us to keep it", "Private Vercel Blob storage"],
      ["Saved assistant chats, unless the learner turns this off", <>Neon Postgres first, then Google BigQuery for up to 60 days. More on the <A key="p" href="/privacy">privacy page</A></>],
    ]} />
    <Note>Privacy: the learner can delete their CV and data at any time. {SHARING_OPEN ? "The public result page is off until they turn it on." : "Sharing a result by link is not open yet."}</Note>
    <OnetCredit className="mt-4 text-xs leading-5 text-neutral-500" />
  </> },
  { id: "ai-layer", group: "Technical", label: "AI layer", title: "AI layer", body: <>
    <Rows items={[
      ["CV extraction", "A model lists skills, jobs and education from the CV text. Our code matches the skills to the taxonomy, and the learner confirms them."],
      ["Coach", "Socratic: it asks first, hints second, answers last. Assistance level is recorded per practice task."],
      ["Lessons and questions", "Written once per skill or role and shared by all learners. The model gets no learner data."],
      ["Mock interviews", "A model says which checklist points an answer covers and quotes it. Our code checks the quotes and works out the practice score."],
      ["Retrieval", "Next: coach answers grounded in trusted sources, with citations."],
      ["Personalisation", "Gaps ranked by importance × the learner's result (or the learner's own skill order) drive the path order."],
      ["Explainability", "Each gap shows its reasons. Each score rebuilds from stored answers and fixed rules."],
      ["Hard limit", "No model sets a test score or a readiness score. For written answers, AI finds which checklist points are covered, and our code works out the score. The assistant, coach and mock interviews are off while a test is open."],
    ]} />
  </> },
  { id: "scoring", group: "Technical", label: "Scoring method", title: "Scoring method", body: <>
    <Lead>Our code works out every test and readiness score. AI never sets one.</Lead>
    <Table head={["Score", "How it is worked out"]} rows={[
      ["Test score", "Points earned out of points possible, for each skill and for the whole test"],
      ["Multiple choice", "Full points for the right answer, none for a wrong one"],
      ["Written answers", "AI finds which points of a fixed checklist are covered and quotes the answer. Code checks the quote and counts the points. Length earns nothing. If AI marking keeps failing, the answer is left out of the score, and the learner is told"],
      ["CV match", "The share of the role's skills the learner has. Core skills count 3, important 2, useful 1"],
      ["Readiness score", "40% CV match and 60% baseline test, from 0 to 100"],
      ["Mock interviews and coach", "Practice only. They never change a test or readiness score"],
    ]} />
  </> },
  { id: "roadmap", group: "Technical", label: "Roadmap", title: "Product roadmap", body: <>
    <div className="mt-5 grid gap-3 sm:grid-cols-3">
      {([["Short term", "Now", ["Full learner loop on saved accounts", "Server-enforced AI lock", "Pricing and demo checkout"]], ["Mid term", "Next", ["Coach answers with citations"]], ["Long term", "Later", ["Institution cohorts and employer view", "Regional demand insights"]]] as const).map(([t, s, l]) => (
        <div key={t} className="rounded-xl border border-neutral-200 p-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-green-700">{s}</div>
          <div className="mt-1 font-semibold text-neutral-900">{t}</div>
          <ul className="mt-3 space-y-1.5 text-sm text-neutral-600">{l.map((x) => <li key={x}>· {x}</li>)}</ul>
        </div>
      ))}
    </div>
  </> },
  { id: "performance", group: "Technical", label: "Performance", title: "Performance and scalability", body: <>
    <List>
      <Go>Public pages are static and served from the CDN. Learner data comes from server routes.</Go>
      <Go>Text-first pages that work on mid-range phones and slow connections.</Go>
      <Go>Query caching avoids loading the same data twice.</Go>
      <Go>Heavy parts (diagrams, animations) load only on the pages that use them.</Go>
      <Go>Lessons, test questions and interview questions are written once and reused, so more learners need few extra AI calls.</Go>
    </List>
  </> },
  { id: "security", group: "Technical", label: "Security", title: "Security", body: <>
    <Rows items={[
      ["Authentication", "Google sign-in through Neon Auth."],
      ["Authorisation", "Every learner route checks the session on the server and reads only that learner's own rows."],
      ["Test integrity", "Tab switches and pastes are flagged, never auto-failed."],
      ["Data protection", "Learners can download and delete their data. " + (SHARING_OPEN ? "Public links are opt-in and can be turned off." : "Sharing by public link is not open yet.")],
      ["Partner access", "Planned: by invitation only, with roles for institutions and employers."],
    ]} />
  </> },
  { id: "analytics", group: "Technical", label: "Analytics", title: "Analytics and KPIs", body: <>
    <Table head={["KPI", "Why it matters"]} rows={[
      ["Average readiness uplift (AI-free)", "Direct proof of job-readiness"],
      ["Gaps closed per learner", "Impact of the path"],
      ["Time to ready (weeks)", `Efficiency. Made-up sample learner: ${live.weeks} weeks`],
      ["Share of learners reaching re-assessment", "Engagement and product quality"],
      ["Coach assistance level per practice task", "How much help learning took"],
    ]} />
  </> },
  { id: "changelog", group: "Technical", label: "Changelog", title: "Changelog", body: <>
    <ol className="mt-5 space-y-4 border-l border-neutral-200 pl-5">
      {([
        ["Latest", ["AI checks written test answers against a fixed list, and code sets the score", "Learning path, coach use, portfolio and interview scores saved to the account", "A quick check at the end of lessons", "Automated unit, integration and browser tests"]],
        ["Round 5", ["New landing page, public pricing, verify lookup, contact, terms and privacy", "This docs page"]],
        ["Round 4", ["Voice interview, CV builder, portfolio, reminders, and demo pages for agent access and plans"]],
        ["Round 3", ["Re-assessment, uplift report, sample public result page, mock interview, pivots, settings"]],
        ["Round 2", ["Baseline assessment, readiness score, learning path, coach, dashboard"]],
        ["Round 1", ["Foundation: data, scoring rules, learner shell, O*NET data and some ESCO names"]],
      ] as const).map(([v, l]) => (
        <li key={v} className="relative">
          <span className="absolute -left-[25px] top-1.5 size-2.5 rounded-full bg-green-600 ring-4 ring-white" />
          <div className="flex items-baseline gap-3"><span className="font-mono text-sm font-semibold text-neutral-900">{v}</span></div>
          <ul className="mt-1 space-y-1 text-sm text-neutral-600">{l.map((x) => <li key={x}>+ {x}</li>)}</ul>
        </li>
      ))}
    </ol>
  </> },
];
