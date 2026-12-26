import "server-only";
import { after } from "next/server";
import { db } from "@/lib/prisma";
import { mayTeach, opensPath } from "@/lib/path/allowed";
import { HIDE_AFTER } from "@/lib/path/links";
import { markQuiz, quizForLearner, secondsToAdd, type CheckComing } from "@/lib/path/quiz";
import { prepareQuizzes } from "@/lib/path/quiz-write";
import { prepareLessons, prepStates } from "@/lib/path/write";
import { newestScores, rankGaps } from "@/lib/scoring";
import type { Importance, LearnerSkill, LearningPath, PathModule, PathSkill } from "@/store/types";

// A learner's path is worked out each time from their gaps; only lessons and progress are stored.

/** How many gaps one path covers */
const PATH_SKILLS = 5;
/** Share of the path's lessons that opens the re-assessment */
const UNLOCK_SHARE = 0.6;
/** Lessons are written for at most this many newly tested roles a day, so for 10 skills */
const NEW_ROLES_A_DAY = 2;
const DAY_MS = 24 * 3_600_000;
/** Reports from this many learners hide a lesson until a person looks at it */
const HIDE_AT_REPORTS = 3;

/**
 * The learner's gaps for a role, split by whether AI may teach them. Null when the role has no path.
 * They come from the baseline until the re-assessment has a result, and from the newest score of each skill after that.
 */
async function gapsFor(learnerId: string, roleId: string) {
  const [learner, roleSkills] = await Promise.all([
    db().learnerProfile.findUniqueOrThrow({
      where: { id: learnerId },
      select: { weeklyHours: true, skillOrder: true, skills: true, testResults: { select: { roleId: true, form: true, takenAt: true, bySkill: true } } },
    }),
    db().roleSkill.findMany({ where: { roleId }, orderBy: { position: "asc" }, include: { skill: { select: { name: true, kind: true, industry: true } } } }),
  ]);
  if (!opensPath(roleSkills.map((r) => r.skill))) return null;
  const weeklyHours = learner.weeklyHours || 5;
  const baselines = learner.testResults.filter((t) => t.form === "A");
  const baseline = baselines.find((t) => t.roleId === roleId);
  if (!baseline) return { weeklyHours, baseline: null };

  const order = (learner.skillOrder as Record<string, string[]> | null)?.[roleId];
  const names = new Map(roleSkills.map((r) => [r.skillId, r.label]));
  const name = (id: string) => names.get(id) ?? id;
  const allowed = new Set(roleSkills.filter((r) => mayTeach(r.skill)).map((r) => r.skillId));
  const gapsWith = (scores: Record<string, number>) => rankGaps(roleSkills.map((r) => ({ ...r, importance: r.importance as Importance })), learner.skills as LearnerSkill[], scores, name, order).map((g) => g.skillId);
  const before = baseline.bySkill as Record<string, number>;
  const mine = learner.testResults.filter((t) => t.roleId === roleId).map((t) => ({ takenAt: t.takenAt, bySkill: t.bySkill as Record<string, number> }));
  const gaps = gapsWith(newestScores(mine));
  const teachable = gaps.filter((id) => allowed.has(id));
  // Gaps the re-assessment closed. The path keeps only the lessons the learner finished for them.
  const closed = mine.length > 1 ? gapsWith(before).filter((id) => allowed.has(id) && !gaps.includes(id)) : [];

  // A skill the learner has started stays on the path when they change their skill order.
  const started = new Set((await db().lesson.findMany({
    where: { skillId: { in: teachable }, progress: { some: { learnerId, doneAt: { not: null } } } }, select: { skillId: true }, distinct: ["skillId"],
  })).map((l) => l.skillId));
  const picked = new Set([...teachable.filter((id) => started.has(id)), ...teachable.filter((id) => !started.has(id))].slice(0, PATH_SKILLS));

  const today = baselines.filter((t) => t.roleId !== roleId && t.takenAt < baseline.takenAt && t.takenAt.getTime() > Date.now() - DAY_MS);
  return {
    weeklyHours, baseline, name,
    skillIds: teachable.filter((id) => picked.has(id)),
    closed,
    noLesson: gaps.filter((id) => !allowed.has(id)),
    later: teachable.filter((id) => !picked.has(id)),
    mayStart: today.length < NEW_ROLES_A_DAY,
  };
}

/** Puts lessons in weeks, in order, by their minutes */
function weekOf(startMin: number, minutes: number, weeklyHours: number): string {
  const perWeek = weeklyHours * 60;
  const from = Math.floor(startMin / perWeek) + 1, to = Math.ceil((startMin + minutes) / perWeek);
  return to > from ? `${from}-${to}` : `${from}`;
}

/** The learner's path for a role, or null when the role has none. Reads only: startWriting() starts missing lessons. */
async function readPath(learnerId: string, roleId: string): Promise<{ path: LearningPath; start: string[]; noQuiz: string[] } | null> {
  const g = await gapsFor(learnerId, roleId);
  if (!g) return null;
  const empty = { roleId, weeklyHours: g.weeklyHours, skills: [], modules: [], noLesson: [], hidden: [], later: [], needed: 0, linksCheckedAt: null };
  if (!g.baseline) return { path: { ...empty, hasBaseline: false, unlocked: false }, start: [], noQuiz: [] };

  const [states, lessons, links, taken] = await Promise.all([
    prepStates(g.skillIds),
    db().lesson.findMany({
      // A finished lesson stays counted after it is hidden or replaced.
      where: { OR: [
        { skillId: { in: g.skillIds }, status: "published" },
        { skillId: { in: [...g.skillIds, ...g.closed] }, progress: { some: { learnerId, doneAt: { not: null } } } },
      ] },
      orderBy: [{ position: "asc" }, { createdAt: "asc" }], omit: { coachSteps: true },
      include: { progress: { where: { learnerId } } },
    }),
    db().resource.findMany({ where: { skillId: { in: g.skillIds }, checkedAt: { not: null }, failures: { lt: HIDE_AFTER } }, orderBy: { title: "asc" } }),
    reassessed(learnerId, roleId),
  ]);

  const skills: PathSkill[] = [], modules: (PathModule & CheckComing)[] = [], hidden: string[] = [];
  let minutes = 0;
  for (const id of [...g.skillIds, ...g.closed]) {
    const mine = lessons.filter((l) => l.skillId === id);
    const isClosed = g.closed.includes(id);
    if (isClosed && !mine.length) continue;
    const state = isClosed ? "ready" : states.get(id)!.state;
    // Its lessons were hidden, and none are left to show.
    if (state === "ready" && !mine.length) { hidden.push(g.name(id)); continue; }
    skills.push({
      id, name: g.name(id), state: state === "none" ? (g.mayStart ? "writing" : "tomorrow") : state,
      links: links.filter((l) => l.skillId === id).map(({ url, title, source, minutes }) => ({ url, title, source, minutes })),
    });
    for (const l of mine) {
      const p = l.progress[0], quiz = quizForLearner(l.quiz);
      modules.push({
        id: l.id, week: weekOf(minutes, l.minutes, g.weeklyHours), gapSkillId: id, title: l.title,
        kind: l.kind === "practice" ? "Practice task" : "Lesson", minutes: l.minutes, why: l.why, body: l.body, practice: l.practice, checklist: l.checklist,
        reviewed: !!l.reviewedAt, quiz, checkComing: !quiz && l.status === "published" && !!states.get(id)?.checksComing, passed: !!p?.passedAt, seconds: p?.seconds ?? 0, doneAt: p?.doneAt?.toISOString() ?? null, reflection: p?.reflection ?? "", reported: !!p?.reportedAt,
      });
      minutes += l.minutes;
    }
  }
  // Skills that failed have no lessons, so they are not counted.
  const needed = Math.ceil(modules.length * UNLOCK_SHARE);
  const waiting = skills.some((s) => s.state === "writing" || s.state === "tomorrow");
  const oldest = links.map((l) => l.checkedAt!.getTime()).sort((a, b) => a - b)[0];
  return {
    path: {
      ...empty, hasBaseline: true, skills, modules, noLesson: g.noLesson.map(g.name), hidden, later: g.later.map(g.name), needed,
      unlocked: taken || (!waiting && modules.filter((m) => m.doneAt).length >= needed),
      linksCheckedAt: oldest ? new Date(oldest).toISOString() : null,
    },
    start: g.skillIds.filter((id) => {
      const s = states.get(id)!;
      return !s.leased && (s.state === "writing" || s.retryable || (s.state === "none" && g.mayStart));
    }),
    // In the order of the path, so the lesson the learner reads first gets its check first
    noQuiz: g.skillIds.filter((id) => lessons.some((l) => l.skillId === id && l.status === "published" && !l.quiz)),
  };
}

/** Whether the learner has started or finished this role's re-assessment. New lessons must never lock them out of it. */
async function reassessed(learnerId: string, roleId: string): Promise<boolean> {
  const where = { learnerId, roleId, form: "B" };
  const [session, result] = await Promise.all([db().testSession.findFirst({ where, select: { id: true } }), db().testResult.findFirst({ where, select: { id: true } })]);
  return !!session || !!result;
}

const learnerIdOf = async (authUserId: string) => (await db().learnerProfile.findUnique({ where: { authUserId }, select: { id: true } }))?.id ?? null;

/** The learner's path. Lessons that are missing are started after the response. */
export async function pathFor(authUserId: string, roleId: string): Promise<LearningPath | null> {
  const learnerId = await learnerIdOf(authUserId);
  const found = learnerId && (await readPath(learnerId, roleId));
  if (!found) return null;
  // The quick checks wait until no lessons have to be written: those matter more.
  if (found.start.length) after(() => prepareLessons(found.start));
  else if (found.noQuiz.length) after(() => prepareQuizzes(found.noQuiz));
  return found.path;
}

/** Lesson titles for a connected AI app. Unlike pathFor() it starts no lesson writing, so an app can't use up our AI limit. */
export async function pathTitles(learnerId: string, roleId: string) {
  const path = (await readPath(learnerId, roleId))?.path;
  if (!path?.hasBaseline) return null;
  const names = new Map(path.skills.map((s) => [s.id, s.name]));
  return { lessonsNeededForReassessment: path.needed, lessons: path.modules.map((m) => ({ title: m.title, skill: names.get(m.gapSkillId) ?? null, done: !!m.doneAt })) };
}

/** Starts the lessons a learner needs, right after their baseline is saved. The learner never waits for it. */
export function startLessons(learnerId: string, roleId: string): void {
  after(async () => {
    const found = await readPath(learnerId, roleId).catch(() => null);
    if (found?.start.length) await prepareLessons(found.start);
  });
}

/** Why the learner can't start the re-assessment yet, or null when they can. A role without a path needs only the baseline. */
export async function reassessLock(learnerId: string, roleId: string): Promise<string | null> {
  if (await reassessed(learnerId, roleId)) return null;
  const path = (await readPath(learnerId, roleId))?.path;
  if (path ? !path.hasBaseline : !(await db().testResult.findFirst({ where: { learnerId, roleId, form: "A" }, select: { id: true } }))) return "Take the baseline test first.";
  if (!path || path.unlocked) return null;
  const left = path.needed - path.modules.filter((m) => m.doneAt).length;
  return left > 0
    ? `Finish ${left} more ${left === 1 ? "lesson" : "lessons"} on your learning path first.`
    : "Some of your lessons are still being written. The re-assessment opens after that.";
}

export type Progress = { lessonId: string; done?: boolean; reflection?: string };

/** Saves what the learner did with a lesson. False when there is no such lesson or no saved profile. "check": its quick check comes first. */
export async function saveProgress(authUserId: string, { lessonId, done, reflection }: Progress): Promise<boolean | "check"> {
  const learnerId = await learnerIdOf(authUserId);
  if (!learnerId) return false;
  const key = { learnerId_lessonId: { learnerId, lessonId } };
  const [lesson, was] = await Promise.all([
    db().lesson.findUnique({ where: { id: lessonId }, select: { status: true, quiz: true } }),
    db().lessonProgress.findUnique({ where: key, select: { doneAt: true, passedAt: true } }),
  ]);
  if (!lesson || (lesson.status !== "published" && !was)) return false;
  if (done && !was?.doneAt && !was?.passedAt && quizForLearner(lesson.quiz)) return "check";
  const data = {
    ...(done !== undefined && { doneAt: done ? was?.doneAt ?? new Date() : null }),
    ...(reflection !== undefined && { reflection: reflection.trim() || null }),
  };
  await db().lessonProgress.upsert({ where: key, create: { learnerId, lessonId, ...data }, update: data });
  return true;
}

/** Marks the quick check. When every answer is right, the lesson is done. Null when the lesson has no such check. */
export async function answerCheck(authUserId: string, lessonId: string, answers: number[]): Promise<{ right: boolean[]; passed: boolean } | null> {
  const learnerId = await learnerIdOf(authUserId);
  const lesson = learnerId && (await db().lesson.findUnique({ where: { id: lessonId }, select: { status: true, quiz: true } }));
  const right = lesson && lesson.status === "published" ? markQuiz(lesson.quiz, answers) : null;
  if (!learnerId || !right) return null;
  const passed = right.every(Boolean);
  if (passed) {
    const key = { learnerId_lessonId: { learnerId, lessonId } }, now = new Date();
    const was = await db().lessonProgress.findUnique({ where: key, select: { doneAt: true, passedAt: true } });
    // Passing it again keeps the first dates.
    const dates = { doneAt: was?.doneAt ?? now, passedAt: was?.passedAt ?? now };
    await db().lessonProgress.upsert({ where: key, create: { learnerId, lessonId, ...dates }, update: dates });
  }
  return { right, passed };
}

/** Adds time the lesson was open and in use. The server decides how much of it counts. */
export async function addTime(authUserId: string, lessonId: string, seconds: number): Promise<boolean> {
  const learnerId = await learnerIdOf(authUserId);
  const lesson = learnerId && (await db().lesson.findUnique({ where: { id: lessonId }, select: { status: true, minutes: true } }));
  if (!learnerId || !lesson) return false;
  const key = { learnerId_lessonId: { learnerId, lessonId } };
  const was = await db().lessonProgress.findUnique({ where: key, select: { seconds: true, timedAt: true } });
  if (!was && lesson.status !== "published") return false;
  const now = new Date();
  const add = secondsToAdd(seconds, was?.timedAt ? now.getTime() - was.timedAt.getTime() : null, was?.seconds ?? 0, lesson.minutes);
  if (!add) return true;
  if (!was) await db().lessonProgress.upsert({ where: key, create: { learnerId, lessonId, seconds: add, timedAt: now }, update: {} });
  // Only when nobody added time meanwhile, so two open tabs don't count twice.
  else await db().lessonProgress.updateMany({ where: { learnerId, lessonId, timedAt: was.timedAt }, data: { seconds: { increment: add }, timedAt: now } });
  return true;
}

/** Saves the learner's report, once, and hides the lesson when enough learners reported it since a person last read it. */
export async function reportLesson(authUserId: string, lessonId: string): Promise<boolean> {
  const learnerId = await learnerIdOf(authUserId);
  const lesson = learnerId && (await db().lesson.findUnique({ where: { id: lessonId }, select: { reviewedAt: true, status: true } }));
  if (!learnerId || !lesson || lesson.status !== "published") return false;
  const key = { learnerId_lessonId: { learnerId, lessonId } };
  const was = await db().lessonProgress.findUnique({ where: key, select: { reportedAt: true } });
  if (!was?.reportedAt) await db().lessonProgress.upsert({ where: key, create: { learnerId, lessonId, reportedAt: new Date() }, update: { reportedAt: new Date() } });
  const reports = await db().lessonProgress.count({ where: { lessonId, reportedAt: lesson.reviewedAt ? { gt: lesson.reviewedAt } : { not: null } } });
  if (reports >= HIDE_AT_REPORTS) await db().lesson.updateMany({ where: { id: lessonId, status: "published" }, data: { status: "hidden" } });
  return true;
}

