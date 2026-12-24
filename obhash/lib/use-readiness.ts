"use client";

import { useMemo } from "react";
import { OTHER_ROLE_ID } from "@/lib/roles/shared";
import { stepAfterRetest } from "@/lib/path/next-step";
import { cvMatch, rankGaps, readiness } from "@/lib/scoring";
import { useLearnerStore } from "@/store/client/learner-store";
import { usePathProgress, useRole, useRoleSkills, useSkills, useWaitingTests } from "@/store/queries";

/** Readiness numbers for the signed-in learner, computed in the browser from baseline and CV. The gaps are the baseline's too: the path has the ones that are left. */
export function useReadiness() {
  const { confirmedSkills, targetRoleId, baseline, skillOrder } = useLearnerStore();
  const role = useRole(targetRoleId ?? "");
  const roleSkills = useRoleSkills(targetRoleId ?? "");
  const skills = useSkills();
  return useMemo(() => {
    const names = new Map((skills.data ?? []).map((s) => [s.id, s.name]));
    const skillName = (id: string) => names.get(id) ?? id;
    if (!roleSkills.data || !baseline) {
      return { loading: roleSkills.isLoading, role: role.data ?? null, skillName, cv: roleSkills.data ? cvMatch(roleSkills.data, confirmedSkills) : 0, assessment: null as number | null, score: null as number | null, gaps: [] as ReturnType<typeof rankGaps> };
    }
    const cv = cvMatch(roleSkills.data, confirmedSkills);
    return {
      loading: false, role: role.data ?? null, skillName, cv, assessment: baseline.scorePct,
      score: readiness(cv, baseline.scorePct),
      gaps: rankGaps(roleSkills.data, confirmedSkills, baseline.bySkill, skillName, targetRoleId ? skillOrder[targetRoleId] : undefined),
    };
  }, [roleSkills.data, roleSkills.isLoading, role.data, skills.data, baseline, confirmedSkills, skillOrder, targetRoleId]);
}

export type PhaseState = "done" | "now" | "later";

/** Where the learner is in the 3 phases. The menu, the chat bar and the Progress page all use this, so they always agree. */
export function usePhases(enabled = true): [PhaseState, PhaseState, PhaseState] {
  const { targetRoleId, baseline, reassessment } = useLearnerStore();
  const { path } = usePathProgress((enabled && targetRoleId) || "");
  if (!baseline) return ["now", "later", "later"];
  // A role without a path (null) goes from the baseline to the re-assessment. With both tests done there is no need to wait for the path.
  return reassessment || path === null || path?.unlocked ? ["done", "done", "now"] : ["done", "now", "later"];
}

/** The single next action for the sidebar card and dashboard */
export function useNextStep() {
  const { confirmedSkills, targetRoleId, baseline, reassessment } = useLearnerStore();
  const role = useRole(targetRoleId ?? "");
  const { path, done, left, writing } = usePathProgress(targetRoleId ?? "");
  const waiting = useWaitingTests(targetRoleId);
  if (!confirmedSkills.length) return { href: "/cv", label: "Add your skills", hint: "From your CV, or pick them from a list. 3 minutes" };
  if (!targetRoleId) return { href: "/roles", label: "Pick a target role", hint: "See which skills it needs" };
  // "Other" has no skills, test or lessons, so the way on is always a listed role.
  if (targetRoleId === OTHER_ROLE_ID) return { href: "/roles", label: "Choose a close role", hint: "You need one for your test and lessons" };
  // A role without a test must never lead to one. Until the role has loaded, point at the role page too.
  if (!role.data?.hasTest) return { href: role.data === null ? "/roles" : `/roles/${targetRoleId}`, label: role.data === null ? "Choose your role again" : "See the skills for your role", hint: role.data === null ? "That role is no longer listed" : "Your test is being prepared" };
  if (waiting.A && !baseline) return { href: "/readiness", label: "See your readiness report", hint: "Your written answers are being checked" };
  if (waiting.B) return { href: "/uplift", label: "See your uplift report", hint: "Your written answers are being checked" };
  if (!baseline) return { href: "/assessment/check", label: "Take the baseline test", hint: "About 20 minutes, AI off" };
  if (waiting.retake && !reassessment) return waiting.A ? { href: "/readiness", label: "See your readiness report", hint: "Your written answers are being checked" }
    : { href: "/assessment/check", label: "Take the baseline test again", hint: "Your first one was scored in an older way" };
  if (!reassessment && path?.hasBaseline && !path.unlocked) {
    return done.length || path.modules.length
      ? { href: "/path", label: done.length ? "Continue your learning path" : "Start your learning path", hint: writing ? "More lessons are being written" : left ? `${done.length} of ${path.needed} lessons done before the re-assessment` : "Your last lessons are being written" }
      : { href: "/path", label: "Open your learning path", hint: "Your lessons are being written" };
  }
  // Still loading, or it could not be loaded: the path page says which. A role without a path (null) goes on to the re-assessment.
  if (!reassessment && path !== null && !path?.unlocked) return { href: "/path", label: "Open your learning path", hint: "Lessons for your gaps" };
  if (!reassessment) return { href: "/reassess", label: "Take the re-assessment", hint: "Prove your progress, AI off" };
  return stepAfterRetest(path);
}
