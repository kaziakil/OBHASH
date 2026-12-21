"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { PageHeader, Stat } from "@/components/app/ui-bits";
import { MissingContent } from "@/components/app/test-being-prepared";
import { ReassessTest } from "@/components/reassess/reassess-test";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useLearnerStore } from "@/store/client/learner-store";
import { useAssessment, useRole, useSkills } from "@/store/queries";
import { scoreTest } from "@/store/api";
import type { AssessmentAnswers, AssessmentResult } from "@/store/types";

export default function ReassessPage() {
  const router = useRouter();
  const { targetRoleId, baseline, setReassessment, completedModuleIds } = useLearnerStore();
  const role = useRole(targetRoleId ?? "");
  const assessment = useAssessment(targetRoleId ?? "", "B");
  const skills = useSkills();
  const [started, setStarted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const skillName = useMemo(() => {
    const m = new Map((skills.data ?? []).map((s) => [s.id, s.name]));
    return (id: string) => m.get(id) ?? id;
  }, [skills.data]);

  const formB = assessment.data?.forms.B;
  const rows = useMemo(() => {
    const map = new Map<string, number>();
    for (const q of formB ?? []) map.set(q.skillId, (map.get(q.skillId) ?? 0) + 1);
    return [...map.entries()];
  }, [formB]);

  // The server only sends form B once a baseline is saved for this role (403 otherwise).
  if (baseline && targetRoleId && assessment.isError) {
    return (
      <div>
        <PageHeader eyebrow="Re-assessment" title="The re-assessment isn't available yet" intro={assessment.error.message} />
        <Link href="/assessment/check" className={buttonVariants()}>Go to the baseline assessment</Link>
      </div>
    );
  }
  if (targetRoleId && baseline && !assessment.isLoading && !assessment.data) return <MissingContent roleId={targetRoleId} loading={false} what="the test" />;
  if (!baseline || !targetRoleId) {
    return (
      <div>
        <PageHeader eyebrow="Re-assessment" title="Take the baseline first" intro="The re-assessment compares your result with your baseline, so you need a baseline score before you start." />
        <Link href="/assessment/check" className={buttonVariants()}>Go to the baseline assessment</Link>
      </div>
    );
  }
  if (!assessment.data || !formB) {
    return <p className="text-sm text-muted-foreground">Loading the test…</p>;
  }

  // Form B is written after form A. It is almost always done long before a learner gets here, but never start half a test.
  if (assessment.data.status === "generating" && formB.length < assessment.data.expected.B) {
    return (
      <div role="status">
        <PageHeader eyebrow={`${role.data?.title ?? "Role"} · parallel form B`} title="Your re-assessment is being written" intro={`${formB.length} of ${assessment.data.expected.B} questions are ready. This page updates by itself.`} />
      </div>
    );
  }

  const handleSubmit = async (answers: AssessmentAnswers, integrity: AssessmentResult["integrity"]) => {
    try {
      setReassessment(await scoreTest(targetRoleId, "B", formB.map((q) => q.id), answers, integrity));
      router.push("/uplift");
    } catch (e) {
      setError((e as Error).message);
      throw e;
    }
  };

  if (started) {
    return (
      <div>
        <PageHeader eyebrow={`${role.data?.title ?? "Role"} · parallel form B`} title="Re-assessment" />
        {error && <p role="alert" className="mb-3 border border-destructive p-3 text-sm text-destructive">{error} Your answers are kept; submit again.</p>}
        <ReassessTest questions={formB} durationMinutes={assessment.data.durationMinutes} skillName={skillName} onSubmit={handleSubmit} />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow={`${role.data?.title ?? "Role"} · parallel form B`}
        title="Re-assessment"
        intro="Parallel form: different items, same skills and difficulty. The coach is locked while you take it."
      />
      <div role="status" className="mb-4 border border-primary/40 bg-primary/5 p-3 text-sm">
        <strong>AI off.</strong> The coach and all AI help are locked until you submit. Your uplift is computed only from AI-free work.
      </div>
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Stat label="Baseline score" value={`${baseline.scorePct}%`} note="Form A, AI-free" />
        <Stat label="Path progress" value={`${completedModuleIds.length} of 12`} note="modules done" />
        <Stat label="This test" value={`${assessment.data.durationMinutes} min`} note={`${formB.length} items, same skills, new questions`} />
      </div>
      <h2 className="mb-2 font-heading text-lg font-semibold">What this test covers</h2>
      <div className="mb-6 border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Skill</TableHead>
              <TableHead>Items</TableHead>
              <TableHead>Baseline</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map(([id, n]) => (
              <TableRow key={id}>
                <TableCell>{skillName(id)}</TableCell>
                <TableCell>{n}</TableCell>
                <TableCell>{baseline.bySkill[id] ?? 0}%</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <button type="button" onClick={() => setStarted(true)} className={buttonVariants({ size: "lg" })}>
        Start re-assessment
      </button>
      <p className="mt-2 text-xs text-muted-foreground">Timer starts when you click. Tab switches and pastes are counted and shown on your report.</p>
    </div>
  );
}
