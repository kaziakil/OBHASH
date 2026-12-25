import "server-only";
import { generateText } from "ai";
import { NEMOTRON, pickModel } from "@/lib/ai/rate-limit";
import { logAiRequest } from "@/lib/ai/request-log";
import { Prisma } from "@/lib/generated/prisma/client";
import type { Lesson } from "@/lib/generated/prisma/client";
import { choicesIn, howMany, objectsIn, placeRight, questionList, QUIZ_ANSWER, QUIZ_WRITE, readQuiz, worthAsking, type QuizQuestion } from "@/lib/path/quiz";
import { MAX_QUIZ_FAILURES } from "@/lib/path/write";
import { db } from "@/lib/prisma";

// Writes the quick checks for lessons that have none, once, for every learner. Then the AI has to answer them from the lesson
// without seeing the key: a question it answers differently, or whose right option does not answer it, is left out. Until a
// lesson has its check, the learner can mark it done without one, so nobody is ever stuck.

const CALL_MS = 25_000;
/** Answering takes only a few seconds */
const ANSWER_MS = 15_000;
/** Everything one run does, with the wait for a model, stays below the 60 seconds a function may run */
const RUN_MS = 50_000;
/** Longer than a run, so two servers never write the same checks */
const LEASE_MS = 65_000;
const RETRY_MS = 60_000;
/** After MAX_QUIZ_FAILURES a skill rests this long before each new try, so it can't use up the free models */
const REST_MS = 60 * 60_000;
/** Learners who wait for a score or a reply come first */
const KEEP_FREE = 2;
const MIN_QUESTIONS = 2;

const lessonText = (l: Lesson, n: number) => `<lesson n="${n}">\n${l.title}\n${[l.body, l.practice && `Task: ${l.practice}`, l.practice && `Worked answer: ${explained(l)}`].filter(Boolean).join("\n\n")}\n</lesson>`;
const explained = (l: Lesson) => ((l.coachSteps ?? []) as { level?: string; text?: string }[]).find((s) => s.level === "explain")?.text ?? "";

/** One request. `read` takes what we need from the reply; an empty reply counts as unusable */
async function ask<T extends { length: number } | { size: number }>(system: string, prompt: string, maxOutputTokens: number, limitMs: number, read: (reply: string) => T): Promise<T> {
  const call = { feature: "lesson_writing", requestedModel: NEMOTRON, startedAt: Date.now() } as const;
  try {
    const { text, usage, finishReason, response } = await generateText({ model: NEMOTRON, system, prompt, reasoning: "none", temperature: 0.2, maxOutputTokens, maxRetries: 0, abortSignal: AbortSignal.timeout(limitMs) });
    const o = read(text);
    logAiRequest({ ...call, status: ("size" in o ? o.size : o.length) ? "ok" : "unusable", usage, finishReason, usedModel: response.modelId });
    return o;
  } catch (error) {
    logAiRequest({ ...call, status: "error", error });
    throw error;
  }
}

/** Writes the missing checks of these skills, the first one first, until the time is up. Never throws: run it after the response. */
export async function prepareQuizzes(skillIds: string[]): Promise<void> {
  const end = Date.now() + RUN_MS;
  try {
    for (const id of skillIds) if (!(await prepareSkill(id, end))) return;
  } catch (e) {
    console.error("[lesson-checks]", (e as Error).name, (e as { code?: string }).code ?? "");
  }
}

/** Waits for a free model as long as a call of `ms` still fits in the run */
const free = async (ms: number, end: number) => end - Date.now() >= ms && !!(await pickModel([NEMOTRON], end - Date.now() - ms, KEEP_FREE));

/** One skill, if nobody else is on it and it is not resting. False when the run has to stop: no time or no free model is left. */
async function prepareSkill(skillId: string, end: number): Promise<boolean> {
  const now = new Date();
  const { count } = await db().lessonPrep.updateMany({
    where: { skillId, status: "ready", OR: [{ quizAfter: null }, { quizAfter: { lt: now } }] },
    data: { quizAfter: new Date(now.getTime() + LEASE_MS) },
  });
  if (!count) return true;
  const done = (data: Prisma.LessonPrepUpdateInput) => db().lessonPrep.update({ where: { skillId }, data });
  try {
    const [lessons, prep] = await Promise.all([
      db().lesson.findMany({ where: { skillId, status: "published", quiz: { equals: Prisma.DbNull } }, orderBy: { position: "asc" }, take: 3 }),
      db().lessonPrep.findUniqueOrThrow({ where: { skillId }, select: { quizDraft: true, quizFailures: true } }),
    ]);
    if (!lessons.length) { await done({ quizAfter: null }); return true; }
    const failed = () => done({
      quizDraft: Prisma.DbNull, quizFailures: { increment: 1 },
      quizAfter: new Date(Date.now() + (prep.quizFailures + 1 >= MAX_QUIZ_FAILURES ? REST_MS : RETRY_MS)),
    });

    // Two requests: the questions are written and kept as a draft, then the AI answers them. When there is no time or
    // no free model for the second one, the next run does it, so nothing is lost.
    const texts = lessons.map((l, i) => lessonText(l, i + 1)).join("\n\n");
    const kept = prep.quizDraft as Record<string, unknown> | null;
    const usable = (raw: unknown, i: number) => readQuiz(raw).filter((q) => worthAsking(q, `${lessons[i].body}\n${lessons[i].practice ?? ""}`));
    let sets = lessons.map((l, i) => usable(kept?.[l.id], i));
    if (!sets.some((q) => q.length)) {
      if (!(await free(CALL_MS, end))) { await done({ quizAfter: null }); return false; }
      const written = await ask(QUIZ_WRITE, `${texts}\n\n${howMany(lessons.length)}`, 2_500, CALL_MS, objectsIn);
      sets = lessons.map((_, i) => usable(written.filter((q) => Number(q.lesson) === i + 1).map((q) => placeRight(q, Math.floor(Math.random() * 3))), i));
      if (!sets.some((q) => q.length >= MIN_QUESTIONS)) { await failed(); return true; }
      await done({ quizDraft: Object.fromEntries(lessons.map((l, i) => [l.id, sets[i]])) });
    }
    if (!(await free(ANSWER_MS, end))) { await done({ quizAfter: null }); return false; }
    const draft = lessons.flatMap((l, i) => sets[i].map((q) => ({ lesson: l.id, q })));
    const chosen = await ask(QUIZ_ANSWER, `${texts}\n\n${questionList(draft.map((d) => d.q))}`, 900, ANSWER_MS, choicesIn);
    const agreed = draft.filter(({ q }, i) => chosen.get(i + 1) === q.answerIndex);
    let saved = 0;
    for (const l of lessons) {
      const quiz: QuizQuestion[] = agreed.filter((a) => a.lesson === l.id).map((a) => a.q).slice(0, 3);
      if (quiz.length < MIN_QUESTIONS) continue;
      saved += (await db().lesson.updateMany({ where: { id: l.id, quiz: { equals: Prisma.DbNull } }, data: { quiz } })).count;
    }
    // Lessons that are still without one are written again. It only counts as a failure when nothing was saved.
    if (saved) await done({ quizDraft: Prisma.DbNull, quizAfter: null, quizFailures: 0 });
    else await failed();
    return true;
  } catch (e) {
    const code = (e as { statusCode?: number }).statusCode;
    console.error("[lesson-checks] writing failed:", (e as Error).name, code ?? "");
    // A model over its limit is not the lesson's fault, and it would refuse the next skill too. A draft that is there is kept.
    if (code === 429) { await done({ quizAfter: new Date(Date.now() + RETRY_MS) }); return false; }
    const { quizFailures } = await done({ quizFailures: { increment: 1 }, quizAfter: new Date(Date.now() + RETRY_MS) });
    if (quizFailures >= MAX_QUIZ_FAILURES) await done({ quizDraft: Prisma.DbNull, quizAfter: new Date(Date.now() + REST_MS) });
    return true;
  }
}
