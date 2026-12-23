import Link from "next/link";
import { AiFreeBadge, fmtDate, SkillTable } from "@/components/uplift/bits";
import type { PublicResult } from "@/lib/uplift/shared";

/** The frame around every page under /verify/ */
export function ResultPage({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-muted/30">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <Link href="/" className="font-heading text-lg font-semibold">OBHASH</Link>
          <span className="text-xs text-muted-foreground">Shared result</span>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-3xl space-y-5 px-4 py-6">
        {children}
        <p className="text-center text-sm"><Link href="/" className="text-primary underline">Go to the OBHASH home page</Link></p>
      </main>
    </div>
  );
}

const counts = (before: number, after: number) => `Before: ${before}. After: ${after}.`;

/** What a visitor sees. `preview` is the same content inside the learner's own report, with lower headings. */
export function VerifyView({ result: { name, roleTitle, before, after, skillNames }, preview = false, example = false }: { result: PublicResult; preview?: boolean; example?: boolean }) {
  const Title = preview ? "h3" : "h1";
  const Heading = preview ? "h4" : "h2";
  const facts = [
    ["First test", fmtDate(before.date)],
    ["Second test, with new questions", fmtDate(after.date)],
    ["Times the test window was left", counts(before.integrity.tabSwitches, after.integrity.tabSwitches)],
    ["Pastes", counts(before.integrity.pastes, after.integrity.pastes)],
  ];
  return (
    <div className="space-y-5">
      <section className="border bg-card p-5">
        <AiFreeBadge>{example ? "Example result" : "OBHASH result"}</AiFreeBadge>
        <Title className="mt-3 font-heading text-3xl font-semibold">{name ?? "Name not shown"}</Title>
        <p className="text-sm text-muted-foreground">Test score for the role {roleTitle}</p>
        <div className="mt-4 flex flex-wrap items-end gap-4">
          <div><div className="text-xs uppercase tracking-wide text-muted-foreground">Before</div><div className="font-heading text-5xl font-semibold">{before.scorePct}%</div></div>
          <span aria-hidden className="pb-2 text-2xl text-muted-foreground">&rarr;</span>
          <div><div className="text-xs uppercase tracking-wide text-primary">After</div><div className="font-heading text-5xl font-semibold text-primary">{after.scorePct}%</div></div>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">OBHASH&apos;s AI was off during both tests.</p>
      </section>

      <section>
        <Heading className="mb-2 font-heading text-lg font-semibold">Scores by skill, out of 100</Heading>
        <SkillTable before={before.bySkill} after={after.bySkill} skillName={(id) => skillNames[id] ?? id} />
      </section>

      <section className="border bg-card p-5">
        <Heading className="font-heading text-lg font-semibold">About the tests</Heading>
        <dl className="mt-2 divide-y text-sm">
          {facts.map(([k, v]) => (
            <div key={k} className="flex flex-wrap justify-between gap-2 py-2"><dt className="text-muted-foreground">{k}</dt><dd className="font-medium">{v}</dd></div>
          ))}
        </dl>
        <p className="mt-2 text-xs text-muted-foreground">Window and paste counts are reported by the browser. Extra time is allowed in both tests.</p>
      </section>

      <section className="border border-dashed p-5 text-sm">
        <Heading className="font-heading text-lg font-semibold">What this does not prove</Heading>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
          <li>We cannot see who took the test, or whether they used other tools or another device.</li>
          <li>The window and paste counts come from the learner&apos;s own browser, so they can be changed.</li>
        </ul>
      </section>

      <p className="text-sm text-muted-foreground">
        {example ? "On a real page, the learner chooses to share it and can stop at any time." : "The learner chose to share this page and can stop at any time."} It does not show their CV, contact details or answers.
      </p>
    </div>
  );
}
