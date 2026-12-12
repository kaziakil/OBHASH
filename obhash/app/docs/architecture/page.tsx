import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Architecture" };

const layers = [
  ["Layer 1", "Intake", "CV text and OCR, skill extraction, learner confirms each skill"],
  ["Layer 2", "Market model", "Role profiles from ESCO and O*NET, demand from job posts"],
  ["Layer 3", "Readiness", "AI-free assessment, rule-based score, ranked gaps"],
  ["Layer 4", "Learning", "Path from a vetted catalog, coach with cited sources"],
  ["Layer 5", "Proof", "Second AI-free test, uplift report, opt-in public link"],
];
const store = [
  ["data/", "Static JSON, same shape as the future tables"],
  ["api/", "Async functions, the only code that reads data/"],
  ["queries/", "TanStack Query hooks used by screens"],
  ["client/", "Zustand store for the learner's own choices and progress"],
];

export default function ArchitecturePage() {
  return (
    <article>
      <p className="text-xs font-medium uppercase tracking-wide text-primary">Technical docs</p>
      <h1 className="mt-1 font-heading text-3xl font-semibold tracking-tight">Architecture</h1>
      <p className="mt-3 text-sm text-muted-foreground">Five layers, from CV to proof. The backend owns every score; the AI never decides one.</p>
      <ol className="mt-5 space-y-2">
        {layers.map((l) => (
          <li key={l[0]} className="flex gap-3 border p-3">
            <span className="w-16 shrink-0 text-xs font-medium uppercase text-primary">{l[0]}</span>
            <div><div className="font-medium">{l[1]}</div><div className="text-sm text-muted-foreground">{l[2]}</div></div>
          </li>
        ))}
      </ol>
      <p className="mt-5 border-l-4 border-primary bg-primary/5 p-3 text-sm"><strong>AI lock.</strong> While an assessment is open, the server rejects every coach and interview request. The rule lives in backend state, not in a prompt. In Stage 1 the coach is simply not reachable during a test.</p>

      <h2 className="mt-10 font-heading text-xl font-semibold">Built in two stages</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <section className="border p-4">
          <div className="text-xs font-medium uppercase text-primary">Stage 1 · now</div>
          <h3 className="font-medium">Static frontend</h3>
          <p className="mt-1 text-sm text-muted-foreground">Next.js app. Every screen runs in the browser from static JSON. Scoring and gap ranking are plain functions that move to the server later.</p>
          <table className="mt-3 w-full text-sm"><tbody>{store.map((s) => <tr key={s[0]} className="border-t"><td className="py-1 pr-2 font-mono text-xs">store/{s[0]}</td><td className="py-1 text-muted-foreground">{s[1]}</td></tr>)}</tbody></table>
        </section>
        <section className="border p-4">
          <div className="text-xs font-medium uppercase text-muted-foreground">Stage 2 · next</div>
          <h3 className="font-medium">Backend and AI services</h3>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            <li>Neon Postgres with pgvector</li>
            <li>Better Auth (Google sign-in)</li>
            <li>CASL roles, checked on the server for every route and tool</li>
            <li>Real CV extraction, rubric scoring, RAG coach with citations</li>
            <li>Job-post pipeline, MCP tools for partner agents</li>
          </ul>
        </section>
      </div>
      <p className="mt-6 text-sm text-muted-foreground">Moving to Stage 2 changes only the bodies of the functions in <code className="font-mono">store/api</code>; screens keep the same hooks.</p>
      <p className="mt-8 text-sm"><Link href="/docs" className="font-medium text-primary underline">← Back to docs</Link></p>
    </article>
  );
}
