"use client";

import Link from "next/link";
import { useMemo } from "react";
import { AiFreeBadge, fmtDate, SkillTable } from "@/components/uplift/bits";
import { useRole, useSkills, useUplift } from "@/store/queries";

// TODO move to store/data: the display name belongs on the uplift record
const LEARNER_NAME = "Nadia R.";

export function VerifyView({ id }: { id: string }) {
  const uplift = useUplift(id);
  const role = useRole(uplift.data?.roleId ?? "");
  const skills = useSkills();
  const skillName = useMemo(() => {
    const m = new Map((skills.data ?? []).map((s) => [s.id, s.name]));
    return (sid: string) => m.get(sid) ?? sid;
  }, [skills.data]);
  const u = uplift.data;

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <Link href="/" className="font-heading text-lg font-semibold">OBHASH</Link>
          <span className="text-xs text-muted-foreground">Public verification page</span>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-3xl space-y-5 px-4 py-6">
        {uplift.isLoading ? (
          <div role="status"><p className="text-sm text-muted-foreground">Checking this link…</p></div>
        ) : !u ? (
          <div className="border bg-card p-6">
            <h1 className="font-heading text-2xl font-semibold">Verification not found</h1>
            <p className="mt-2 text-sm text-muted-foreground">No report exists for this link. The owner may have turned sharing off, or the link may be wrong.</p>
            <Link href="/" className="mt-4 inline-block text-sm text-primary underline">Go to the OBHASH home page</Link>
          </div>
        ) : (
          <>
            <section className="border bg-card p-5">
              <AiFreeBadge>Verified by OBHASH</AiFreeBadge>
              <h1 className="mt-3 font-heading text-3xl font-semibold">{LEARNER_NAME}</h1>
              <p className="text-sm text-muted-foreground">Job-readiness for {role.data?.title ?? "the target role"}</p>
              <div className="mt-4 flex items-end gap-4">
                <div><div className="text-xs uppercase tracking-wide text-muted-foreground">Before</div><div className="font-heading text-5xl font-semibold">{u.before.score}</div></div>
                <span aria-hidden className="pb-2 text-2xl text-muted-foreground">&rarr;</span>
                <div><div className="text-xs uppercase tracking-wide text-primary">After</div><div className="font-heading text-5xl font-semibold text-primary">{u.after.score}</div></div>
              </div>
            </section>

            <section className="border bg-card p-5">
              <h2 className="font-heading text-lg font-semibold">What was checked</h2>
              <dl className="mt-2 divide-y text-sm">
                {[
                  ["Baseline assessment", `${fmtDate(u.before.date)} · AI-free`],
                  ["Re-assessment", `${fmtDate(u.after.date)} · AI-free`],
                  ["Integrity checks", `Webcam ${u.integrity.webcam} · ${u.integrity.tabSwitches} tab switch${u.integrity.tabSwitches === 1 ? "" : "es"} · ${u.integrity.pastes} pastes`],
                  ["Question sets", "Form A, then parallel form B"],
                  ["Skills standard", "ESCO / O*NET"],
                  ["Issued", fmtDate(u.after.date)],
                  ["Verification ID", u.id],
                ].map(([k, v]) => (
                  <div key={k} className="flex flex-wrap justify-between gap-2 py-2"><dt className="text-muted-foreground">{k}</dt><dd className="font-medium">{v}</dd></div>
                ))}
              </dl>
            </section>

            <section>
              <h2 className="mb-2 font-heading text-lg font-semibold">Skills, before and after</h2>
              <SkillTable before={u.before.skills} after={u.after.skills} skillName={skillName} />
            </section>

            <section className="border bg-card p-5 text-sm">
              <h2 className="font-heading text-lg font-semibold">Both assessments were AI-free</h2>
              <p className="mt-1 text-muted-foreground">While each assessment was open, the OBHASH coach was switched off and answers were scored against a fixed rubric. The score reflects what {LEARNER_NAME} did on their own. They chose to share this page and can withdraw it at any time.</p>
            </section>

            <section className="border border-dashed p-5 text-sm">
              <h2 className="font-heading text-lg font-semibold">What this page does not show</h2>
              <p className="mt-1 text-muted-foreground">It does not show the CV, contact details, individual answers, practice or coach history, or interview practice. Only the scores, dates and integrity summary above are shared.</p>
            </section>
          </>
        )}
        <p className="text-center text-sm"><Link href="/" className="text-primary underline">Back to OBHASH</Link></p>
      </main>
    </div>
  );
}
