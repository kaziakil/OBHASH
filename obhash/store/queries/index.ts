"use client";

// Screens read server-side data only through these hooks, never by importing JSON or calling store/api directly.
import { useEffect, useMemo } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { NameChoice } from "@/lib/uplift/shared";
import { buildSkillIndex } from "@/lib/skills/match";
import {
  getAssessment, prepareAssessment, getCoach, getJobs, getOrders, getPath,
  answerLessonCheck, getNearRoles, getOpenTest, getRole, getSkills, getTestResults, searchRoles, getUplift, reportLesson, reportTestQuestion, saveLessonProgress, shareUplift, stopSharingUplift,
} from "@/store/api";
import { SCORING_VERSION } from "@/lib/scoring";
import { useLearnerStore } from "@/store/client/learner-store";
import { queryKeys } from "@/store/queries/keys";
import type { LearningPath, PathModule, TestResults } from "@/store/types";

/** Roles matching the text, or the main roles when it is empty. Keeps the last result while typing. */
export function useRoleSearch(query: string) {
  // The signal cancels a search the learner has typed past.
  return useQuery({ queryKey: queryKeys.roleSearch(query.trim().toLowerCase()),
    queryFn: ({ signal }) => searchRoles(query, signal), placeholderData: keepPreviousData, staleTime: 5 * 60_000 });
}

/** One role with its skills. Null data means there is no such role. */
export function useRole(roleId: string) {
  return useQuery({ queryKey: queryKeys.role(roleId), queryFn: () => getRole(roleId), enabled: Boolean(roleId), staleTime: 5 * 60_000 });
}

/** The role's skills in its default order. Shares the request with useRole. */
export function useRoleSkills(roleId: string) {
  return useQuery({ queryKey: queryKeys.role(roleId), queryFn: () => getRole(roleId), enabled: Boolean(roleId), staleTime: 5 * 60_000, select: (r) => r?.skills ?? [] });
}

/** The 3 closest roles for these skills. Does not run until there is at least one. */
export function useNearRoles(skillIds: string[], exclude?: string) {
  const key = [...skillIds].sort().join(",");
  return useQuery({ queryKey: queryKeys.nearRoles(key, exclude ?? ""), queryFn: () => getNearRoles(skillIds, exclude), enabled: skillIds.length > 0, staleTime: 5 * 60_000 });
}

export function useSkills() {
  return useQuery({ queryKey: queryKeys.skills, queryFn: getSkills });
}

/** Finds the skill a person means by a name they wrote, e.g. "React.js" */
export function useSkillIndex() {
  const { data } = useSkills();
  return useMemo(() => buildSkillIndex(data ?? []), [data]);
}

export function useAssessment(roleId: string, form: "A" | "B" = "A") {
  return useQuery({
    queryKey: queryKeys.assessment(roleId, form), queryFn: () => getAssessment(roleId, form), enabled: Boolean(roleId),
    // Questions arrive in batches; keep checking only while this page's form is still missing some.
    // (The role stays "generating" while the other form is written; that is no reason to keep asking.)
    refetchInterval: (q) => {
      const d = q.state.data;
      if (!d || d.written[form] >= d.expected[form]) return false;
      // A failed test is tried again by a later check, so a page that says "we'll try again" has to keep asking.
      return d.status === "generating" ? 4000 : d.status === "failed" ? 30_000 : false;
    },
  });
}
/** The learner's own path, or null data when the role has none. `watch` keeps asking while lessons are being written. */
export function usePath(roleId: string, watch = false) {
  // The key holds the user and both results, so another account or a new result never shows an old path.
  const userId = useLearnerStore((s) => s.ownerUserId);
  const results = useLearnerStore((s) => [s.baseline?.takenAt, s.reassessment?.takenAt].filter(Boolean).join(" "));
  return useQuery({
    queryKey: queryKeys.path(roleId, userId ?? "", results), queryFn: () => getPath(roleId), enabled: Boolean(roleId && userId), staleTime: 5_000,
    // Asked again while lessons, and then their quick checks, are being written
    refetchInterval: (q) => (!watch ? false : q.state.data?.skills.some((s) => s.state === "writing") ? 5_000 : q.state.data?.modules.some((m) => m.checkComing && !m.doneAt) ? 10_000 : false),
  });
}
/** How far the learner is on their path */
export function usePathProgress(roleId: string) {
  const { data, isPending, isError } = usePath(roleId);
  return useMemo(() => {
    const done = (data?.modules ?? []).filter((m) => m.doneAt);
    return {
      /** Undefined while loading, null when the role has no path */
      path: data, loading: isPending && !isError, done,
      minutes: (data?.modules ?? []).reduce((n, m) => n + m.seconds, 0) / 60,
      left: Math.max(0, (data?.needed ?? 0) - done.length),
      /** More lessons are on the way, so `needed` is still too low to name */
      writing: !!data?.skills.some((s) => s.state === "writing" || s.state === "tomorrow"),
    };
  }, [data, isPending, isError]);
}
/** Changes one lesson on every copy of the path in the cache */
function useEditLesson() {
  const client = useQueryClient();
  return {
    edit: (id: string, change: Partial<PathModule>) => client.setQueriesData<LearningPath | null>({ queryKey: ["path"] },
      (p) => p && { ...p, modules: p.modules.map((m) => (m.id === id ? { ...m, ...change } : m)) }),
    refresh: () => client.invalidateQueries({ queryKey: ["path"] }),
  };
}
/** Saves "done" or a reflection to the account */
export function useLessonProgress() {
  const { edit, refresh } = useEditLesson();
  return useMutation({
    mutationFn: saveLessonProgress,
    onSuccess: (_, { lessonId, done, reflection }) => {
      edit(lessonId, { ...(done !== undefined && { doneAt: done ? new Date().toISOString() : null }), ...(reflection !== undefined && { reflection: reflection.trim() }) });
      return refresh(); // the server decides if the re-assessment is open now
    },
  });
}
/** Answers a lesson's quick check. With every answer right the lesson is done. */
export function useLessonCheck() {
  const { edit, refresh } = useEditLesson();
  return useMutation({
    mutationFn: answerLessonCheck,
    onSuccess: ({ passed }, { lessonId }) => {
      if (!passed) return;
      edit(lessonId, { passed: true, doneAt: new Date().toISOString() });
      void refresh(); // the next lesson opens without waiting for this
    },
  });
}
export function useReportLesson() {
  const { edit } = useEditLesson();
  return useMutation({ mutationFn: reportLesson, onSuccess: (_, id) => edit(id, { reported: true }) });
}
/** Reports a question of a running test. Nothing else on the page waits for it. */
export function useReportQuestion() {
  return useMutation({ mutationFn: ({ sessionId, n }: { sessionId: string; n: number }) => reportTestQuestion(sessionId, n) });
}
/** Whether a test is open. Never served from an old answer: asked on every visit, on coming back to the tab, and while the page stays open. */
export function useOpenTest(watch = true) {
  return useQuery({ queryKey: queryKeys.openTest, queryFn: getOpenTest, staleTime: 0, gcTime: 0, refetchOnWindowFocus: "always", refetchInterval: watch && 30_000 });
}
const NONE: TestResults["waiting"] = [];
/** Saved results and tests that wait for marks. While one waits it is asked again, which also makes the server try again. */
function useTestResults(enabled = true) {
  const userId = useLearnerStore((s) => s.ownerUserId);
  return useQuery({
    queryKey: queryKeys.testResults(userId), queryFn: getTestResults, enabled: enabled && !!userId, staleTime: 60_000,
    // Often at first, as marking mostly takes seconds. Then less: the AI is busy.
    refetchInterval: (q) => (q.state.data?.waiting.length ? (q.state.dataUpdateCount < 20 ? 4_000 : 20_000) : false),
  });
}
/** Puts a result in the learner's browser copy as soon as its test is marked. Used once, by the learner shell. */
export function useResultSync(enabled: boolean) {
  const client = useQueryClient();
  const { data } = useTestResults(enabled);
  const loadResults = useLearnerStore((s) => s.loadResults);
  useEffect(() => {
    if (!data) return;
    loadResults(data.results);
    void client.invalidateQueries({ queryKey: ["uplift"] });
    void client.invalidateQueries({ queryKey: ["path"] });
  }, [data, loadResults, client]);
}
/** Whether the baseline (A) or re-assessment (B) of this role is handed in but not marked yet */
export function useWaitingTests(roleId: string | null) {
  const { data, isLoading } = useTestResults();
  // The saved list can be a minute old: a baseline taken since then is never an old one.
  const old = useLearnerStore((s) => !!s.baseline && (s.baseline.scoringVersion ?? 1) < SCORING_VERSION);
  const waiting = (data?.waiting ?? NONE).filter((t) => t.roleId === roleId);
  return { A: waiting.some((t) => t.form === "A"), B: waiting.some((t) => t.form === "B"), loading: isLoading, /** The baseline has to be taken again */ retake: old && !!roleId && !!data?.retake?.includes(roleId),
    /** The baseline was scored in an older way. Without `known`, nobody can say yet if it has to be taken again */ old, known: !!data };
}
/** How many answers were left out of the score of the baseline (A) and the re-assessment (B) of this role */
export function useLeftOut(roleId: string | null) {
  const { data } = useTestResults();
  const n = roleId ? data?.leftOut?.[roleId] : undefined;
  return { A: n?.A ?? 0, B: n?.B ?? 0 };
}
/** Notes that a test was just handed in, so the next page knows it before it asks the server */
export function useNoteWaiting() {
  const client = useQueryClient();
  const userId = useLearnerStore((s) => s.ownerUserId);
  return (roleId: string, form: "A" | "B") => client.setQueryData<TestResults>(queryKeys.testResults(userId), (d) => ({
    ...d, results: d?.results ?? {}, waiting: [...(d?.waiting ?? []).filter((t) => t.roleId !== roleId || t.form !== form), { roleId, form }],
  }));
}
/** A practice task for the coach; null when it is not available. Asked again on every visit, because help can be used on another device. */
export function useCoach(lessonId: string) {
  return useQuery({ queryKey: queryKeys.coach(lessonId), queryFn: () => getCoach(lessonId), enabled: Boolean(lessonId), staleTime: 0, gcTime: 0, refetchOnWindowFocus: false });
}
/** The learner's own report for a role; null when there is none */
export function useUplift(roleId: string) {
  // The account is in the key, so the next person to sign in on this browser never sees this report.
  const userId = useLearnerStore((s) => s.ownerUserId);
  return useQuery({ queryKey: queryKeys.uplift(roleId, userId), queryFn: () => getUplift(roleId), enabled: Boolean(roleId && userId) });
}
/** Shares the report with this name, or stops sharing it when the name is null. Settles after the report is read again. */
export function useShareUplift(roleId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (name: NameChoice | null) => (name ? shareUplift(roleId, name) : stopSharingUplift(roleId)),
    onSettled: () => client.invalidateQueries({ queryKey: queryKeys.uplift(roleId) }),
  });
}
export function useJobs() {
  return useQuery({ queryKey: queryKeys.jobs, queryFn: getJobs });
}
export function useOrders() {
  return useQuery({ queryKey: queryKeys.orders, queryFn: getOrders });
}
export { useAgentConnections, useSwitchAgentApp } from "@/store/queries/agent";
export { usePortfolio, usePortfolioActions, usePortfolioImport } from "@/store/queries/portfolio";

export { queryKeys };

// Roles already asked to prepare in this tab, so moving between pages doesn't ask again.
const preparing = new Set<string>();

/** Starts writing the target role's test in the background (first questions now, the rest on the server). */
export function usePrepareAssessment(roleId: string | null | undefined, enabled: boolean) {
  const client = useQueryClient();
  // The server counts new roles for each saved profile, so right after onboarding this waits for the save.
  const saved = useLearnerStore((s) => s.savedVersion !== null);
  useEffect(() => {
    if (!roleId || !enabled || !saved || preparing.has(roleId)) return;
    preparing.add(roleId);
    prepareAssessment(roleId).then((ok) => {
      if (!ok) preparing.delete(roleId); // the next visit asks again
      return client.invalidateQueries({ queryKey: queryKeys.assessment(roleId) });
    });
  }, [roleId, enabled, saved, client]);
}
export { useTestSession } from "@/store/queries/test-session";
export { useInterviewRun, useInterviews, type InterviewRun } from "@/store/queries/interview";
