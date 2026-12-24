"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Printer } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Bar, PageHeader, ScoreRing } from "@/components/app/ui-bits";
import { BeingMarked } from "@/components/app/being-marked";
import { TestBeingPrepared } from "@/components/app/test-being-prepared";
import { FORM_SIZE } from "@/lib/assessment/plan";
import { useReadiness } from "@/lib/use-readiness";
import { useHydrated, useLearnerStore } from "@/store/client/learner-store";
import { useLeftOut, useRoleSkills, useWaitingTests } from "@/store/queries";

export default function ReadinessPage() {
  const hydrated = useHydrated();
  const baseline = useLearnerStore((s) => s.baseline);
  const r = useReadiness();
  const timeUp = useSearchParams().get("ended") === "time";
  const targetRoleId = useLearnerStore((s) => s.targetRoleId);
  const waiting = useWaitingTests(targetRoleId);
  const leftOut = useLeftOut(targetRoleId).A;
  const roleSkills = useRoleSkills(targetRoleId ?? "").data;

  if (!hydrated) return null;
  if (waiting.A) return <BeingMarked eyebrow={r.role ? `Readiness · ${r.role.title}` : undefined} again={!!baseline && !waiting.retake} />;
  if (!baseline && r.role && !r.role.hasTest) return <TestBeingPrepared roleId={r.role.id} roleTitle={r.role.title} eyebrow={`Readiness · ${r.role.title}`} />;
  if (!baseline || r.score === null) {
    return (
      <div className="mx-auto max-w-xl border bg-card p-6">
        <h1 className="font-heading text-2xl font-semibold">No readiness report yet</h1>
        <p className="mt-2 text-sm text-muted-foreground">Your report is built from your CV and an AI-free baseline test. Take that test first.</p>
        <Link href="/assessment/check" className={`${buttonVariants()} mt-4`}>Go to the baseline test</Link>
      </div>
    );
  }

  const strengths = Object.entries(baseline.bySkill).filter(([, v]) => v >= 70).map(([id, v]) => `${r.skillName(id)} (${v}%)`);
  // The test can ask about a skill that the role's list does not have. It is no gap, but a low score should not be missing without a word.
  const offList = roleSkills ? Object.entries(baseline.bySkill).filter(([id, v]) => v < 70 && !roleSkills.some((s) => s.skillId === id)).map(([id, v]) => `${r.skillName(id)} (${v}%)`) : [];
  const date = new Date(baseline.takenAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const answered = Object.values(baseline.answers).filter((a) => String(a).trim()).length;
  const times = (n: number) => `${n} ${n === 1 ? "time" : "times"}`;
  // A plain label with a dot, so it does not read as a button.
  const Prio = ({ p }: { p: string }) => (
    <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs font-medium">
      <span aria-hidden className={p === "Start here" ? "size-2 rounded-full bg-primary" : p === "Next" ? "size-2 rounded-full bg-primary/50" : "size-2 rounded-full border border-muted-foreground"} />
      <span className={p === "Start here" ? "text-primary" : "text-muted-foreground"}>{p}</span>
    </span>
  );

  return (
    <div>
      <PageHeader
        eyebrow={`${r.role?.title ?? "Target role"} · baseline taken ${date}`}
        title="Your readiness report"
        actions={
          <>
            <Button variant="outline" onClick={() => window.print()} className="print:hidden"><Printer aria-hidden />Print or download</Button>
            {/* A role without lessons has no path to open */}
            <Link href={r.role?.hasPath === false ? "/interview" : "/path"} className={`${buttonVariants()} print:hidden`}>{r.role?.hasPath === false ? "Practise with a mock interview" : "Open my learning path"}</Link>
          </>
        }
      />
      {timeUp && (
        <p role="status" className="mb-4 border border-primary bg-primary/5 p-4 text-sm print:hidden">
          <strong>Your time ran out, so we handed in your test for you.</strong> You had answered {answered} of {FORM_SIZE.A} questions. The rest scored zero.
        </p>
      )}
      <div className="grid gap-4 md:grid-cols-[220px_1fr]">
        <section className="flex flex-col items-center gap-2 border bg-card p-6 text-center" aria-label="Readiness score">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Readiness score</p>
          <ScoreRing value={r.score} />
          <p className="text-sm text-muted-foreground">Aim for 70 or more.</p>
        </section>
        <section className="border bg-card p-4 sm:p-6">
          <h2 className="font-heading text-lg font-semibold">How we got {r.score}</h2>
          <div className="mt-4 space-y-4">
            <div>
              <div className="mb-1 flex justify-between text-sm"><span>CV skill match, counts 40%</span><strong>{r.cv}</strong></div>
              <Bar value={r.cv} label="CV skill match" />
            </div>
            <div>
              <div className="mb-1 flex justify-between text-sm"><span>Baseline test, AI-free, counts 60%</span><strong>{r.assessment}</strong></div>
              <Bar value={r.assessment ?? 0} label="Baseline test" />
            </div>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            0.4 x {r.cv} + 0.6 x {r.assessment} = {r.score}. Multiple-choice answers are compared with the right answer. {(baseline.scoringVersion ?? 1) > 1 ? "For written answers, AI finds which points of a fixed list you covered, and our code works out the score." : "In this older test, written answers were scored by length, not by quality."}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            During the test you left the window {times(baseline.integrity.tabSwitches)} and pasted text {times(baseline.integrity.pastes)}. This does not change your score.
          </p>
          {leftOut > 0 && (
            <p className="mt-2 text-sm text-muted-foreground">
              {leftOut === 1 ? "1 written answer was not scored. It counts" : `${leftOut} written answers were not scored. They count`} neither for you nor against you.
            </p>
          )}
        </section>
      </div>

      <section className="mt-6" aria-labelledby="gaps">
        <h2 id="gaps" className="font-heading text-lg font-semibold">Your gaps, most important first</h2>
        <p className="mb-3 text-sm text-muted-foreground">Ranked by your own skill order if you set one. Otherwise by how big the gap is and how important the skill is for the role.</p>
        {r.gaps.length === 0 ? (
          <p className="border bg-card p-4 text-sm">No gaps found. Every skill on this role&rsquo;s list scored 70 or more.</p>
        ) : (
          <>
          <ol className="space-y-2 sm:hidden">
            {r.gaps.map((g, i) => (
              <li key={g.skillId} className="border bg-card p-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium"><span className="mr-2 text-muted-foreground">{i + 1}</span>{r.skillName(g.skillId)}</span>
                  <Prio p={g.priority} />
                </div>
                <p className="mt-1.5 text-muted-foreground">{g.why}</p>
                <p className="mt-1 text-muted-foreground"><span className="font-medium text-foreground">Your evidence: </span>{g.evidence}</p>
              </li>
            ))}
          </ol>
          <div className="hidden overflow-x-auto border bg-card sm:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">#</TableHead><TableHead>Skill</TableHead><TableHead>Why it matters</TableHead><TableHead>Your evidence</TableHead><TableHead>Priority</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {r.gaps.map((g, i) => (
                  <TableRow key={g.skillId}>
                    <TableCell>{i + 1}</TableCell>
                    <TableCell className="font-medium">{r.skillName(g.skillId)}</TableCell>
                    <TableCell className="whitespace-normal">{g.why}</TableCell>
                    <TableCell className="whitespace-normal">{g.evidence}</TableCell>
                    <TableCell><Prio p={g.priority} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          </>
        )}
        {offList.length > 0 && <p className="mt-2 text-sm text-muted-foreground">Also low in your test, but not on this role&rsquo;s skill list: {offList.join(", ")}. This is part of your test score.</p>}
      </section>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <section className="border bg-card p-4">
          <h2 className="font-heading text-lg font-semibold">Strengths to keep</h2>
          <p className="mt-1 text-sm text-muted-foreground">{strengths.length ? strengths.join(", ") : "No skill reached 70% yet. That is what the path is for."}</p>
        </section>
        <section className="border bg-card p-4 print:hidden">
          <h2 className="font-heading text-lg font-semibold">Far from this role?</h2>
          <p className="mt-1 text-sm text-muted-foreground">Some roles share more of your skills. <Link href="/pivots" className="text-primary underline underline-offset-4">Compare nearby roles</Link></p>
        </section>
      </div>
      <p className="mt-4 text-xs text-muted-foreground print:hidden">Sharing a public link is not available yet.</p>
    </div>
  );
}
