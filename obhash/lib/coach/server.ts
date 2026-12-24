import "server-only";
import { db } from "@/lib/prisma";
import { DAILY_LIMIT, highest, isTry, levelFor, utcDay, type Ask } from "@/lib/coach/level";
import { exampleIn } from "@/lib/coach/solution";
import { HIDE_AFTER } from "@/lib/path/links";
import type { AssistLevel, CoachStep, CoachTask, CoachUsage, PathLink } from "@/store/types";

// Loads a practice task and records how much help a learner used. What they write is never saved.

export type CoachLesson = {
  id: string; title: string; practice: string; checklist: string[]; links: PathLink[];
  /** Written in advance. The hint is sent only when its level is open, or when AI can't read an answer */
  steps: { question: string; hint: string };
  /** The saved `explain` step: this task worked out. Only for finding it in an AI reply: never send it and never put it in a prompt */
  solution: string;
  /** The worked example of a lesson on the same skill, with other data. Null when no lesson has one */
  example: { lesson: string; text: string } | null;
};

/** Whether coach replies may use AI. COACH_AI=off leaves only the prepared steps. */
export const coachAiOn = () => process.env.COACH_AI !== "off" && !!(process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN);

/** A published practice task with all three prepared steps, or null */
export async function coachLesson(id: string): Promise<CoachLesson | null> {
  const l = await db().lesson.findFirst({ where: { id, status: "published", kind: "practice" } });
  const saved = Array.isArray(l?.coachSteps) ? (l.coachSteps as unknown as CoachStep[]) : [];
  const step = (level: AssistLevel) => saved.find((s) => s?.level === level)?.text ?? "";
  const steps = { question: step("question"), hint: step("hint") }, solution = step("explain");
  if (!l?.practice || !steps.question || !steps.hint || !solution) return null;
  const [links, lessons] = await Promise.all([
    db().resource.findMany({
      where: { skillId: l.skillId, checkedAt: { not: null }, failures: { lt: HIDE_AFTER } },
      orderBy: { title: "asc" }, select: { url: true, title: true, source: true, minutes: true },
    }),
    // The last lesson is the closest to the task.
    db().lesson.findMany({ where: { skillId: l.skillId, status: "published", kind: "learn" }, orderBy: { position: "desc" }, select: { title: true, body: true } }),
  ]);
  const example = lessons.flatMap((x) => { const text = exampleIn(x.body); return text ? [{ lesson: x.title, text }] : []; })[0] ?? null;
  return { id: l.id, title: l.title, practice: l.practice, checklist: l.checklist, links, steps, solution, example };
}

/** What the page shows when a task opens */
export async function coachTask(authUserId: string, l: CoachLesson): Promise<CoachTask> {
  const [use, today] = await Promise.all([
    db().coachUse.findFirst({ where: { lessonId: l.id, learner: { authUserId } } }),
    db().coachUse.aggregate({ where: { day: utcDay(), learner: { authUserId } }, _sum: { messagesToday: true } }),
  ]);
  return {
    id: l.id, title: l.title, practice: l.practice, links: l.links, question: l.steps.question,
    usage: {
      highest: highest(use?.highestLevel, "question"), tries: use?.tries ?? 0,
      left: coachAiOn() ? Math.max(0, DAILY_LIMIT - (today._sum.messagesToday ?? 0)) : null,
    },
  };
}

export type Turn = { level: AssistLevel; usage: CoachUsage; useAi: boolean; /** asked for the explanation before any try */ early: boolean; /** where this message was counted */ counted: { learnerId: string; lessonId: string; day: Date } };

/** Counts one message and decides the help it gets. Null without a saved profile. */
export async function takeTurn(authUserId: string, lessonId: string, ask: Ask, text: string): Promise<Turn | null> {
  const ai = coachAiOn();
  return db().$transaction(async (tx) => {
    // One message at a time for each learner, so two tabs can't both take the last one.
    const [learner] = await tx.$queryRaw<{ id: string }[]>`SELECT "id" FROM "LearnerProfile" WHERE "authUserId" = ${authUserId} FOR UPDATE`;
    if (!learner) return null;
    const learnerId = learner.id, day = utcDay(), key = { learnerId_lessonId: { learnerId, lessonId } };
    const was = await tx.coachUse.findUnique({ where: key });
    const sum = await tx.coachUse.aggregate({ where: { learnerId, day }, _sum: { messagesToday: true } });
    const used = sum._sum.messagesToday ?? 0;
    // Only messages that may use AI count towards the limit.
    const useAi = ai && used < DAILY_LIMIT;

    const tries = (was?.tries ?? 0) + (ask === "answer" && isTry(text) ? 1 : 0);
    const level = levelFor(ask, tries);
    const data = {
      tries, highestLevel: highest(was?.highestLevel, level), day,
      messagesToday: (was?.day.getTime() === day.getTime() ? was.messagesToday : 0) + (useAi ? 1 : 0),
    };
    await tx.coachUse.upsert({ where: key, create: { learnerId, lessonId, ...data }, update: data });
    return {
      level, useAi, early: ask === "explain" && level !== "explain", counted: { learnerId, lessonId, day },
      usage: { highest: data.highestLevel, tries, left: ai ? DAILY_LIMIT - used - (useAi ? 1 : 0) : null },
    };
  });
}

/**
 * Gives one AI reply back when the AI was busy or failed, and returns the usage with the new number left. One UPDATE with its
 * own check, so two tabs can't take the count below 0. After midnight (UTC) the row has a new day and nothing changes.
 */
export async function giveBack({ counted: { learnerId, lessonId, day }, usage }: Turn): Promise<CoachUsage> {
  try {
    await db().coachUse.updateMany({ where: { learnerId, lessonId, day, messagesToday: { gt: 0 } }, data: { messagesToday: { decrement: 1 } } });
    // Counted again, because another tab may have used one meanwhile.
    const sum = await db().coachUse.aggregate({ where: { learnerId, day }, _sum: { messagesToday: true } });
    return { ...usage, left: Math.max(0, DAILY_LIMIT - (sum._sum.messagesToday ?? 0)) };
  } catch (e) {
    console.error("[coach] reply not given back:", (e as Error).name, (e as { code?: string }).code ?? "");
    return usage;
  }
}
