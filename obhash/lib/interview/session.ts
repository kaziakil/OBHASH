import "server-only";
import { after } from "next/server";
import { z } from "zod";
import { hasOpenTest, HttpError, headers } from "@/lib/assessment/session";
import type { InterviewSession as Row, Prisma } from "@/lib/generated/prisma/client";
import { markAnswer } from "@/lib/interview/mark";
import { pickQuestions, questionsFor } from "@/lib/interview/questions";
import { percentMet, pointsMet } from "@/lib/interview/score";
import { DAILY_INTERVIEWS, INTERVIEW_LENGTH, INTERVIEW_MODES, MAX_ANSWER, type InterviewMode } from "@/lib/interview/shared";
import type { Learner } from "@/lib/profile/access";
import { db } from "@/lib/prisma";
import { hasTest, shownTitle } from "@/lib/roles/shared";
import type { InterviewAnswerResult, InterviewList, InterviewSession } from "@/store/types";

// Practice interviews: start one, read it, mark an answer. The answer is saved as text with the points met, the
// quotes and the tip. The learner can delete the text and feedback, and the points stay. Nothing here touches a test result or a readiness score.

const DAY_MS = 24 * 3_600_000;
const LIST_SIZE = 10;

export const startSchema = z.object({ roleId: z.string().min(1).max(120), mode: z.enum(INTERVIEW_MODES) });

/** How the answer was spoken, measured by the browser. Saved and shown, but it never changes the score. */
const deliverySchema = z.object({
  seconds: z.number().min(0).max(3_600),
  words: z.number().int().min(0).max(MAX_ANSWER),
  fillers: z.number().int().min(0).max(MAX_ANSWER),
});
export const answerSchema = z.object({
  n: z.number().int().min(0).max(INTERVIEW_LENGTH - 1),
  answer: z.string().trim().min(1).max(MAX_ANSWER),
  delivery: deliverySchema.optional(),
});

/** `answer`, `quotes` and `tip` are missing in interviews from before 26 Dec 2026, and after the learner deleted them */
type Turns = Record<string, { met: boolean[]; delivery?: z.infer<typeof deliverySchema>; answer?: string; quotes?: (string | null)[]; tip?: string }>;
/** Without the learner's words and the AI's feedback */
const scoresOnly = (turns: Turns): Turns => Object.fromEntries(Object.entries(turns).map(([n, { met, delivery }]) => [n, { met, ...(delivery && { delivery }) }]));
const turnsOf = (s: Pick<Row, "turns">) => (s.turns ?? {}) as Turns;

/** The learner has used up today's interviews. `nextStartAt`: when the next one can start */
class DailyLimitError extends HttpError {
  constructor(readonly nextStartAt: string) { super(429, `You can start ${DAILY_INTERVIEWS} interviews in 24 hours. You have started all of them.`); }
}

/** No model was free, or its reply could not be used. The AI limit counts the last minute, so the page waits that long. */
class BusyError extends HttpError {
  constructor() { super(503, "The AI is busy, so this answer has no feedback yet. Wait a minute, then try again."); }
}

/** Turns what was thrown into a response. Unknown errors are logged by type only, because they can quote saved values. */
export function interviewError(e: unknown): Response {
  if (e instanceof HttpError) {
    return Response.json({ error: e.message, ...(e instanceof DailyLimitError && { nextStartAt: e.nextStartAt }) }, { status: e.status, headers: e instanceof BusyError ? { ...headers, "retry-after": "60" } : headers });
  }
  console.error("[interview]", (e as Error)?.name, (e as { code?: string })?.code ?? "");
  return Response.json({ error: "Interviews are not available right now. Try again." }, { status: 503, headers });
}

async function noOpenTest(who: Learner) {
  if (await hasOpenTest(who.userId)) throw new HttpError(403, "You have a test open. Finish it first, then practice here.");
}

/** When the learner can start another interview, or null when they can now */
async function nextStart(tx: Prisma.TransactionClient, userId: string): Promise<string | null> {
  const recent = await tx.interviewSession.findMany({
    where: { learner: { authUserId: userId }, startedAt: { gt: new Date(Date.now() - DAY_MS) } },
    orderBy: { startedAt: "desc" }, take: DAILY_INTERVIEWS, select: { startedAt: true },
  });
  return recent.length < DAILY_INTERVIEWS ? null : new Date(recent[recent.length - 1].startedAt.getTime() + DAY_MS).toISOString();
}

/** What the learner may see. A question's checklist is included only once its answer is marked. */
async function present(s: Row): Promise<InterviewSession> {
  const rows = await db().interviewQuestion.findMany({ where: { id: { in: s.questionIds } } });
  const byId = new Map(rows.map((q) => [q.id, q]));
  if (s.questionIds.some((id) => !byId.has(id))) throw new HttpError(404, "Interview not found.");
  const turns = Object.fromEntries(Object.entries(turnsOf(s)).map(([n, t]) => [n, { ...t, points: byId.get(s.questionIds[Number(n)])!.checklist }]));
  return {
    id: s.id, roleId: s.roleId, mode: s.mode as InterviewMode, scorePct: s.scorePct, turns,
    questions: s.questionIds.map((id, n) => ({ n, prompt: byId.get(id)!.prompt })),
  };
}

/** The learner's own interview, or 404 (also for someone else's) */
async function ownInterview(who: Learner, id: string): Promise<Row> {
  const s = z.uuid().safeParse(id).success ? await db().interviewSession.findFirst({ where: { id, learner: { authUserId: who.userId } } }) : null;
  if (!s) throw new HttpError(404, "Interview not found.");
  return s;
}

export async function startInterview(who: Learner, roleId: string, mode: InterviewMode): Promise<InterviewSession> {
  if (!hasTest(roleId) || !(await db().role.findUnique({ where: { id: roleId }, select: { id: true } }))) throw new HttpError(404, "This role has no interview.");
  await noOpenTest(who);
  // Checked before writing questions, so a learner over the limit can't start AI work. Checked again when saving.
  const wait = await nextStart(db(), who.userId);
  if (wait) throw new DailyLimitError(wait);

  const writing = questionsFor(roleId);
  after(writing.catch(() => null)); // the set is finished and saved even if the learner leaves
  const all = await writing;
  if (!all) throw new HttpError(503, "We couldn't write the questions right now. Try again in a minute.");

  const session = await db().$transaction(async (tx) => {
    // One start at a time for each learner, so two tabs can't both take the last one.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"interviews:" + who.userId}))`;
    const full = await nextStart(tx, who.userId);
    if (full) throw new DailyLimitError(full);
    const before = await tx.interviewSession.findMany({ where: { learner: { authUserId: who.userId }, roleId }, orderBy: { startedAt: "desc" }, take: 1, select: { questionIds: true } });
    const questionIds = pickQuestions(all, new Set(before.flatMap((s) => s.questionIds))).map((q) => q.id);
    return tx.interviewSession.create({ data: { learner: { connect: { authUserId: who.userId } }, roleId, mode, questionIds } });
  });
  return present(session);
}

export async function readInterview(who: Learner, id: string): Promise<InterviewSession> {
  const s = await ownInterview(who, id);
  // Saved feedback is AI help, so it stays closed while a test is open.
  return present(await hasOpenTest(who.userId) ? { ...s, turns: scoresOnly(turnsOf(s)) } : s);
}

/** Deletes the saved answers and feedback of one interview. The points and scores stay. */
export async function deleteSavedAnswers(who: Learner, id: string): Promise<void> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const now = await ownInterview(who, id);
    const { count } = await db().interviewSession.updateMany({
      where: { id, turns: { equals: now.turns as Prisma.InputJsonValue } },
      data: { turns: scoresOnly(turnsOf(now)) as Prisma.InputJsonObject },
    });
    if (count) return;
  }
  throw new HttpError(503, "Your saved answers could not be deleted. Try again.");
}

/** The last 10 interviews, newest first */
export async function listInterviews(who: Learner): Promise<InterviewList> {
  const [rows, nextStartAt] = await Promise.all([
    db().interviewSession.findMany({ where: { learner: { authUserId: who.userId } }, orderBy: { startedAt: "desc" }, take: LIST_SIZE }),
    nextStart(db(), who.userId),
  ]);
  const roles = await db().role.findMany({ where: { id: { in: rows.map((s) => s.roleId) } }, select: { id: true, title: true } });
  const titles = new Map(roles.map((r) => [r.id, shownTitle(r.title)]));
  return {
    nextStartAt,
    interviews: rows.map((s) => ({
      id: s.id, roleId: s.roleId, roleTitle: titles.get(s.roleId) ?? "Earlier role", mode: s.mode as InterviewMode,
      startedAt: s.startedAt.toISOString(), marked: Object.keys(turnsOf(s)).length, total: s.questionIds.length, scorePct: s.scorePct,
    })),
  };
}

/** Marks one answer. The route runs concernIn() first. */
export async function answerInterview(who: Learner, id: string, { n, answer, delivery }: z.infer<typeof answerSchema>): Promise<InterviewAnswerResult> {
  const s = await ownInterview(who, id);
  if (n >= s.questionIds.length) throw new HttpError(404, "Question not found.");
  if (turnsOf(s)[n]) throw new HttpError(409, "This answer is already marked.");
  await noOpenTest(who);

  const question = await db().interviewQuestion.findUnique({ where: { id: s.questionIds[n] } });
  if (!question) throw new HttpError(404, "Question not found.");
  const marked = await markAnswer(question, answer, who);
  if (!marked) throw new BusyError();

  const met = marked.points.map((p) => p.met);
  for (let attempt = 0; attempt < 4; attempt++) {
    const now = await ownInterview(who, id);
    if (turnsOf(now)[n]) throw new HttpError(409, "This answer is already marked.");
    const turns: Turns = { ...turnsOf(now), [n]: { met, ...(delivery && { delivery }), answer, quotes: marked.points.map((p) => p.quote), tip: marked.tip } };
    const done = Object.keys(turns).length === now.questionIds.length;
    const scorePct = done ? percentMet(Object.values(turns).map((t) => t.met)) : null;
    // Saved only if no other answer was saved meanwhile, so two tabs can't overwrite each other.
    const { count } = await db().interviewSession.updateMany({
      where: { id, turns: { equals: now.turns as Prisma.InputJsonValue } },
      data: { turns: turns as Prisma.InputJsonObject, ...(done && { scorePct, finishedAt: new Date() }) },
    });
    if (count) return { n, points: marked.points, tip: marked.tip, score: pointsMet(met), scorePct };
  }
  throw new HttpError(503, "This answer could not be saved. Try again.");
}
