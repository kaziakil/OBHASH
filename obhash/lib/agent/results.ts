import "server-only";
import type { Admitted } from "@/lib/agent/access";
import { pathTitles } from "@/lib/path/server";
import { db } from "@/lib/prisma";
import { readResults } from "@/lib/profile/server";
import { shownTitle } from "@/lib/roles/shared";
import { newestScores, readinessReport } from "@/lib/scoring";
import type { Importance, LearnerSkill } from "@/store/types";

// What a connected AI app can read. Every function takes the learner that admit() let through, and every query is limited to them.
// Fields are picked one by one: never return a whole row, a name, an email, CV text (also in LearnerSkill.evidence),
// questions, answers, or anything else a learner wrote. Skill names come only from our own list.

const NO_ROLE = { message: "The learner has not chosen a target role yet." };

async function targetRole(learnerId: string) {
  const learner = await db().learnerProfile.findUniqueOrThrow({
    where: { id: learnerId }, select: { targetRoleId: true, skillOrder: true, skills: { select: { skillId: true }, orderBy: { position: "asc" } } },
  });
  const role = learner.targetRoleId ? await db().role.findUnique({ where: { id: learner.targetRoleId }, select: { id: true, title: true } }) : null;
  return { learner, role: role && { id: role.id, title: shownTitle(role.title) } };
}

async function skillNames(ids: string[]): Promise<Map<string, string>> {
  return new Map((await db().skill.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } })).map((s) => [s.id, s.name]));
}

export async function readReadiness({ learnerId }: Admitted) {
  const { learner, role } = await targetRole(learnerId);
  if (!role) return NO_ROLE;
  const baseline = (await readResults(learnerId))[role.id]?.baseline;
  if (!baseline) return { targetRole: role.title, message: "The learner has no baseline test result for this role yet." };
  const roleSkills = (await db().roleSkill.findMany({ where: { roleId: role.id }, orderBy: { position: "asc" } })).map((r) => ({ ...r, importance: r.importance as Importance }));
  const names = await skillNames(roleSkills.map((r) => r.skillId));
  const r = readinessReport(roleSkills, learner.skills as LearnerSkill[], baseline, (id) => names.get(id) ?? id, (learner.skillOrder as Record<string, string[]> | null)?.[role.id]);
  return {
    targetRole: role.title, readinessScore: r.score, skillMatchPercent: r.cv, testScorePercent: r.assessment, testDate: baseline.takenAt,
    topGaps: r.gaps.slice(0, 3).map((g) => ({ skill: names.get(g.skillId) ?? g.skillId, score: g.score, importance: g.importance })),
    note: "Readiness is 40% skill match, which counts skills the learner confirmed themselves, and 60% test score.",
  };
}

export async function readSkills({ learnerId }: Admitted) {
  const { learner } = await targetRole(learnerId);
  const tests = Object.values(await readResults(learnerId)).flatMap((r) => [r.baseline, r.reassessment]).filter((r) => !!r);
  const scores = newestScores(tests), confirmed = new Set(learner.skills.map((s) => s.skillId));
  const ids = [...new Set([...confirmed, ...Object.keys(scores)])], names = await skillNames(ids);
  return {
    skills: ids.flatMap((id) => {
      const skill = names.get(id);
      return skill ? [{ skill, confirmedByLearner: confirmed.has(id), testScorePercent: scores[id] ?? null }] : [];
    }),
  };
}

export async function readUplift({ learnerId }: Admitted) {
  const { role } = await targetRole(learnerId);
  if (!role) return NO_ROLE;
  const report = await db().upliftReport.findUnique({ where: { learnerId_roleId: { learnerId, roleId: role.id } }, select: { before: true, after: true } });
  if (!report) return { targetRole: role.title, message: "The learner has not finished both tests for this role yet." };
  type Test = { takenAt: string; scorePct: number; bySkill: Record<string, number> };
  const before = report.before as unknown as Test, after = report.after as unknown as Test;
  const ids = [...new Set([...Object.keys(before.bySkill), ...Object.keys(after.bySkill)])], names = await skillNames(ids);
  return {
    targetRole: role.title,
    before: { date: before.takenAt, scorePercent: before.scorePct }, after: { date: after.takenAt, scorePercent: after.scorePct },
    skills: ids.flatMap((id) => (names.has(id) ? [{ skill: names.get(id), before: before.bySkill[id] ?? null, after: after.bySkill[id] ?? null }] : [])),
  };
}

export async function readPathTitles({ learnerId }: Admitted) {
  const { role } = await targetRole(learnerId);
  if (!role) return NO_ROLE;
  const path = await pathTitles(learnerId, role.id);
  return { targetRole: role.title, ...(path ?? { message: "The learner has no learning path for this role yet." }) };
}
