import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Docs" };

const H2 = ({ id, children }: { id: string; children: React.ReactNode }) => (
  <h2 id={id} className="mt-10 scroll-mt-20 font-heading text-2xl font-semibold tracking-tight">{children}</h2>
);
const P = ({ children }: { children: React.ReactNode }) => <p className="mt-3 text-sm leading-6 text-muted-foreground">{children}</p>;

const sources = [
  ["ESCO (European Commission)", "Skill and occupation labels, linked from our skills and roles", "Live (public API, no key)"],
  ["O*NET Web Services", "Occupation descriptions and skill importance", "Live through the public demo service"],
  ["Lightcast Open Skills", "Skill taxonomy for matching", "Planned (Stage 2)"],
  ["Public job posts", "How often each skill is asked for", "Sample data now, pipeline planned"],
  ["Open courseware and YouTube", "Free learning modules, link-checked", "Curated sample now, catalog planned"],
];
const status = [
  ["CV skill extraction", "Sample CV, scripted extraction", "OCR and LLM extraction"],
  ["Assessments", "18 items per form, forms A and B, scored in the browser", "Server scoring with stored rubric"],
  ["AI lock during tests", "The coach is not linked and not shown during a test", "Server rejects coach calls while a test is open"],
  ["Coach and interview", "Scripted Socratic steps, assistance level recorded", "Retrieval with citations, real model"],
  ["Sign-in and roles", "Demo sign-in with a sample learner", "Better Auth (Google) and CASL on the server"],
  ["Data", "Static JSON behind async functions", "Neon Postgres with pgvector"],
];

export default function DocsPage() {
  return (
    <article>
      <p className="text-xs font-medium uppercase tracking-wide text-primary">LearnSphere AI · SkillBridge</p>
      <h1 className="mt-1 font-heading text-3xl font-semibold tracking-tight sm:text-4xl">OBHASH SkillBridge: from CV to proven job-readiness</h1>
      <P>AI coaches the learner, but the score is earned without AI. This page explains what the product does, where its data comes from, and what is built today versus planned.</P>

      <H2 id="problem">The problem</H2>
      <P>Graduates and career switchers do not know which skills their target job needs or which they are missing. Free learning is everywhere but scattered. AI can now write the CV and the take-home task, so polished work no longer proves ability. Training programs report enrolments, rarely whether a learner became job-ready.</P>

      <H2 id="solution">What OBHASH does</H2>
      <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-muted-foreground">
        <li>Reads the CV and the learner confirms each skill.</li>
        <li>Shows what the target role asks for, with demand from job posts.</li>
        <li>Runs a baseline assessment with AI switched off.</li>
        <li>Gives a readiness score (0 to 100) and ranked gaps, each with a plain-language reason.</li>
        <li>Builds a learning path from free resources first, and a coach that asks before it tells.</li>
        <li>Runs a second AI-free assessment on a parallel form and reports the verified uplift, with an opt-in public link.</li>
      </ol>
      <P>See it in the product: <Link href="/sign-in" className="text-primary underline">start the demo</Link> or open the <Link href="/verify/nadia-jda-1" className="text-primary underline">sample verification page</Link>.</P>

      <H2 id="data">Data sources and provenance</H2>
      <div className="mt-3 overflow-x-auto border">
        <table className="w-full text-left text-sm">
          <thead className="bg-muted text-xs uppercase tracking-wide"><tr><th className="p-2">Source</th><th className="p-2">Used for</th><th className="p-2">Status</th></tr></thead>
          <tbody>{sources.map((r) => <tr key={r[0]} className="border-t align-top"><td className="p-2 font-medium">{r[0]}</td><td className="p-2 text-muted-foreground">{r[1]}</td><td className="p-2">{r[2]}</td></tr>)}</tbody>
        </table>
      </div>
      <P>Every role page shows where its skills come from and when. Figures marked Demo are sample values for the build, not measurements.</P>

      <H2 id="ai">How AI is used</H2>
      <P>In Stage 1 every AI behaviour (CV extraction, coach replies, interview feedback, short-answer scoring) is scripted or rule-based and labelled Demo in the interface. Stage 2 replaces each with a real model call. The AI never decides a score: scoring rules run in plain code.</P>

      <H2 id="scoring">Scoring method</H2>
      <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
        <li><strong className="text-foreground">Readiness</strong> = 0.4 × CV skill match + 0.6 × baseline assessment.</li>
        <li>Multiple-choice answers are marked automatically. Short answers and the practical task use a fixed rubric shown in the report.</li>
        <li>Gaps are ranked by importance for the role, demand in job posts and the learner&apos;s result.</li>
        <li>Uplift is computed only from the two AI-free assessments. Practice and coach activity never changes it.</li>
        <li>Integrity signals (tab switches, pastes, optional webcam face count in the browser) are shown next to the result. They flag, they never fail anyone.</li>
      </ul>

      <H2 id="responsible">Responsible AI</H2>
      <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
        <li>The learner confirms every extracted skill and can delete their CV and data at any time.</li>
        <li>Public verification and employer visibility are off until the learner turns them on.</li>
        <li>Webcam frames are never uploaded and there is no emotion scoring.</li>
        <li>Each score can be explained from the stored answers and the rubric.</li>
      </ul>

      <H2 id="status">What is real today versus planned</H2>
      <div className="mt-3 overflow-x-auto border">
        <table className="w-full text-left text-sm">
          <thead className="bg-muted text-xs uppercase tracking-wide"><tr><th className="p-2">Area</th><th className="p-2">Today (Stage 1)</th><th className="p-2">Planned (Stage 2)</th></tr></thead>
          <tbody>{status.map((r) => <tr key={r[0]} className="border-t align-top"><td className="p-2 font-medium">{r[0]}</td><td className="p-2 text-muted-foreground">{r[1]}</td><td className="p-2 text-muted-foreground">{r[2]}</td></tr>)}</tbody>
        </table>
      </div>
      <p className="mt-8 text-sm"><Link href="/docs/architecture" className="font-medium text-primary underline">Next: Architecture →</Link></p>
    </article>
  );
}
