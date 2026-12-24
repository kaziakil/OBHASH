import "server-only";
import { generateText } from "ai";
import { NEMOTRON, pickModel } from "@/lib/ai/rate-limit";
import { logAiRequest } from "@/lib/ai/request-log";
import { Prisma } from "@/lib/generated/prisma/client";
import type { Lesson } from "@/lib/generated/prisma/client";
import { objectsIn, placeRight, readQuiz, type QuizQuestion } from "@/lib/path/quiz";
import { db } from "@/lib/prisma";

// Writes the quick checks for lessons that have none, once, for every learner. Then the AI has to answer them from the lesson
// without seeing the key: a question it answers differently is left out. Until a lesson has its check, or when writing
// it failed 3 times, the learner can mark it done without one, so nobody is ever stuck.

const CALL_MS = 25_000;
/** Longer than a request, so two servers never write the same checks */
const LEASE_MS = 65_000;
const RETRY_MS = 60_000;
export const MAX_QUIZ_FAILURES = 3;
/** Learners who wait for a score or a reply come first */
const KEEP_FREE = 2;
const MIN_QUESTIONS = 2;

const WRITE = `You write a quick check for short self-study lessons: 3 easy multiple-choice questions for each lesson, to see if the learner read and understood it.
- Each question can be answered from its own lesson alone. For a practice task, ask for a result or decision that only someone who did the task knows.
- Give one right option and two wrong ones. The wrong ones are clearly wrong to someone who understood the lesson. Options are short and about equally long.
- Never use "all of the above" or "none of the above". Plain English, no links.
- "lesson" is the n of the lesson. Never use curly brackets or double quotes inside a text.
Reply with one JSON list only, with every question in it: [{"lesson":1,"prompt":"...","right":"...","wrong1":"...","wrong2":"..."}]`;
const ANSWER = `Answer multiple-choice questions about the lessons you are given. Use only the lessons. Options are numbered from 0. If no option is right, or more than one is, answer -1.
Reply with one JSON list only: [{"q":1,"option":0}]`;

const lessonText = (l: Lesson, n: number) => `<lesson n="${n}">\n${l.title}\n${[l.body, l.practice && `Task: ${l.practice}`, l.practice && `Worked answer: ${explained(l)}`].filter(Boolean).join("\n\n")}\n</lesson>`;
const explained = (l: Lesson) => ((l.coachSteps ?? []) as { level?: string; text?: string }[]).find((s) => s.level === "explain")?.text ?? "";

async function ask(system: string, prompt: string, maxOutputTokens: number): Promise<Record<string, unknown>[]> {
  const call = { feature: "lesson_writing", requestedModel: NEMOTRON, startedAt: Date.now() } as const;
  try {
    const { text, usage, finishReason, response } = await generateText({ model: NEMOTRON, system, prompt, reasoning: "none", temperature: 0.2, maxOutputTokens, maxRetries: 0, abortSignal: AbortSignal.timeout(CALL_MS) });
    const o = objectsIn(text);
    logAiRequest({ ...call, status: o.length ? "ok" : "unusable", usage, finishReason, usedModel: response.modelId });
    return o;
  } catch (error) {
    logAiRequest({ ...call, status: "error", error });
    throw error;
  }
}

/** Writes the missing checks of one skill, if nobody else is on it. Never throws: run it after the response. */
export async function prepareQuizzes(skillId: string): Promise<void> {
  try {
    const now = new Date();
    const { count } = await db().lessonPrep.updateMany({
      where: { skillId, status: "ready", quizFailures: { lt: MAX_QUIZ_FAILURES }, OR: [{ quizAfter: null }, { quizAfter: { lt: now } }] },
      data: { quizAfter: new Date(now.getTime() + LEASE_MS) },
    });
    if (!count) return;
    const lessons = await db().lesson.findMany({ where: { skillId, status: "published", quiz: { equals: Prisma.DbNull } }, orderBy: { position: "asc" }, take: 3 });
    if (!lessons.length || !(await pickModel([NEMOTRON], 0, KEEP_FREE))) return;

    // One request in each run: first the questions are written and kept as a draft, the next run lets the AI answer them.
    // So a busy model in between loses nothing.
    const texts = lessons.map((l, i) => lessonText(l, i + 1)).join("\n\n");
    const prep = await db().lessonPrep.findUniqueOrThrow({ where: { skillId }, select: { quizDraft: true } });
    const draft = lessons.flatMap((l) => readQuiz((prep.quizDraft as Record<string, unknown> | null)?.[l.id]).map((q) => ({ lesson: l.id, q })));
    const done = (data: Prisma.LessonPrepUpdateInput) => db().lessonPrep.update({ where: { skillId }, data });
    const again = { quizAfter: new Date(Date.now() + RETRY_MS) }, failed = { ...again, quizDraft: Prisma.DbNull, quizFailures: { increment: 1 } };
    try {
      if (!draft.length) {
        const written = await ask(WRITE, texts, 2_500);
        const sets = lessons.map((l, i) => [l.id, readQuiz(written.filter((q) => Number(q.lesson) === i + 1).map((q) => placeRight(q, Math.floor(Math.random() * 3))))] as const);
        await done(sets.some(([, q]) => q.length >= MIN_QUESTIONS) ? { quizDraft: Object.fromEntries(sets), quizAfter: null } : failed);
        return;
      }
      const list = draft.map(({ q }, i) => `Question ${i + 1}: ${q.prompt}\n${q.options.map((o, k) => `${k}. ${o}`).join("\n")}`).join("\n\n");
      const answers = await ask(ANSWER, `${texts}\n\n${list}`, 600);
      const agreed = draft.filter(({ q }, i) => answers.some((a) => Number(a.q) === i + 1 && String(a.option) === String(q.answerIndex)));
      let saved = 0;
      for (const l of lessons) {
        const quiz: QuizQuestion[] = agreed.filter((a) => a.lesson === l.id).map((a) => a.q).slice(0, 3);
        if (quiz.length < MIN_QUESTIONS) continue;
        saved += (await db().lesson.updateMany({ where: { id: l.id, quiz: { equals: Prisma.DbNull } }, data: { quiz } })).count;
      }
      // Lessons that are still without one are written again. It only counts as a failure when nothing was saved.
      await done(saved ? { quizDraft: Prisma.DbNull, quizAfter: null } : failed);
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      console.error("[lesson-checks] writing failed:", (e as Error).name, code ?? "");
      await done(code === 429 ? again : failed); // a busy model is not the lesson's fault
    }
  } catch (e) {
    console.error("[lesson-checks]", (e as Error).name, (e as { code?: string }).code ?? "");
  }
}
