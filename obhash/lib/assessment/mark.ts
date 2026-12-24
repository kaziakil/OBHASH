import "server-only";
import { generateText } from "ai";
import { textForAi } from "@/lib/ai/clean-text";
import { logAiError } from "@/lib/ai/log";
import { NEMOTRON, pickModel } from "@/lib/ai/rate-limit";
import { logAiRequest } from "@/lib/ai/request-log";
import { concernIn } from "@/lib/ai/safety";
import { countedQuestions } from "@/lib/assessment/blind-check";
import { afterFailure, askNext, failures, notTheAnswer, TOGETHER_TRIES } from "@/lib/assessment/marking-rules";
import { FORM_SIZE } from "@/lib/assessment/plan";
import { fullQuestions } from "@/lib/assessment/server";
import { forMarking, MARKING_RULES, markingPrompt, markingTokens, readMarks, rubricPoints, type ToMark } from "@/lib/assessment/written";
import type { Prisma } from "@/lib/generated/prisma/client";
import { startLessons } from "@/lib/path/server";
import type { SavedResults } from "@/lib/profile/schema";
import { db } from "@/lib/prisma";
import { saveTestResult } from "@/lib/profile/server";
import { addMarks, countLeftOut, leaveOut, notMarked, SCORING_VERSION, scoreSheet, startSheet, type ScoreSheet } from "@/lib/scoring";
import type { AssessmentAnswers, AssessmentResult, Question } from "@/store/types";

// Marks the written answers of a submitted test. The AI only says which points of the scoring notes an answer covers and
// quotes it; code checks the quotes and works out the score (written.ts, lib/scoring.ts).
// A test stays "waiting" until every answer is marked, and only then gets a result: there is never a half-marked score.
// It is tried right after the test is submitted, and again whenever the learner has a page open (the browser asks
// /api/assessment/results), so nobody has to do anything when the free models are busy.

/** Only this one. The other free model (Flint) mostly timed out, also as a fallback, so a test waits for a free slot instead. */
const MODEL = NEMOTRON;
/** One run. The routes that start it allow 120 seconds, because the first lessons are written after it */
const RUN_MS = 50_000;
const REQUEST_MS = 30_000;
/** Requests one run may send: the free models are shared by the whole app */
const RUN_REQUESTS = 2;
/** Longer than a run, so two runs never mark the same test. After it, another run takes over from one that died. */
const LEASE_MS = 70_000;
const RETRY_BUSY_MS = 15_000;
/** After this many replies without one usable decision, the answers still open are left out of the score. Failed requests are counted for each answer (marking-rules.ts). */
const MAX_UNUSABLE = 6;

/** names: taken out of the answers before an AI sees them */
export type Marker = { userId: string; learnerId: string; names: string[] };

/** One request for all these answers. "busy": no model was free, or it was not the answers' fault. "failed": the request did not work. */
async function askMarks(asked: ToMark[], userId: string, waitMs: number): Promise<Record<string, boolean[]> | "busy" | "failed"> {
  if (!(await pickModel([MODEL], waitMs))) return "busy";
  const call = { feature: "test_marking", userId, requestedModel: MODEL, startedAt: Date.now() } as const;
  try {
    const { text, usage, finishReason, response } = await generateText({
      model: MODEL, system: MARKING_RULES, prompt: markingPrompt(asked),
      reasoning: "none", temperature: 0, maxOutputTokens: markingTokens(asked),
      maxRetries: 0, abortSignal: AbortSignal.timeout(REQUEST_MS),
    });
    const marks = readMarks(text, asked);
    logAiRequest({ ...call, status: Object.keys(marks).length ? "ok" : "unusable", usage, finishReason, usedModel: response.modelId });
    return marks;
  } catch (error) {
    logAiError("[assessment] marking", error);
    logAiRequest({ ...call, status: "error", error });
    return notTheAnswer(error) ? "busy" : "failed";
  }
}

const json = (sheet: ScoreSheet) => sheet as unknown as Prisma.InputJsonObject;

/**
 * The first marks of a submitted test, made without AI. An answer that says someone is in danger never goes to an AI
 * company and is left out of the score (`crisis`: show the helplines). One that asks for something harmful earns nothing.
 */
export function firstMarks(questions: Question[], answers: AssessmentAnswers): { sheet: ScoreSheet; crisis: boolean } {
  const crisis = new Set<string>(), harmful: Record<string, boolean[]> = {};
  for (const q of questions) {
    const concern = q.type === "mcq" ? null : concernIn(String(answers[q.id] ?? ""));
    if (concern === "crisis") crisis.add(q.id);
    if (concern === "harmful") harmful[q.id] = [false];
  }
  return { sheet: addMarks(startSheet(questions, answers, crisis), harmful), crisis: crisis.size > 0 };
}

/** Marks one waiting test, if no other run is on it. Never throws: what is not finished is tried again later. */
export async function markSession(id: string, who: Marker): Promise<void> {
  const end = Date.now() + RUN_MS;
  const later = (ms: number) => new Date(Date.now() + ms);
  const waiting = { id, learnerId: who.learnerId, marking: "waiting" };
  try {
    const s = await db().testSession.findFirst({ where: waiting });
    if (!s) return;
    const { count } = await db().testSession.updateMany({
      where: { ...waiting, markAfter: s.markAfter, OR: [{ markAfter: null }, { markAfter: { lt: new Date() } }] }, data: { markAfter: later(LEASE_MS) },
    });
    if (!count) return;
    const answers = (s.answers ?? {}) as AssessmentAnswers;
    const questions = new Map((await fullQuestions(s.roleId))[s.form as "A" | "B"].map((q) => [q.id, q]));
    let sheet = s.sheet as unknown as ScoreSheet, tries = s.markTries;

    // A question that was deleted meanwhile has no scoring notes left to mark against.
    sheet = leaveOut(sheet, notMarked(sheet).filter((q) => !questions.has(q)));
    for (let sent = 0; notMarked(sheet).length; ) {
      const ids = askNext(sheet, notMarked(sheet)), alone = ids.some((q) => failures(sheet, q) >= TOGETHER_TRIES);
      const asked = ids.map((q): ToMark => ({
        id: q, prompt: questions.get(q)!.prompt, points: rubricPoints(q, questions.get(q)!.rubric ?? ""),
        answer: forMarking(textForAi(String(answers[q]), who.names)),
      }));
      // Nothing is left of an answer that only spoke to the marker, so no AI is needed.
      const none = asked.filter((a) => !a.answer);
      if (none.length) { sheet = addMarks(sheet, Object.fromEntries(none.map((a) => [a.id, a.points.map(() => false)]))); continue; }

      const left = end - Date.now() - REQUEST_MS;
      const marks = left < 0 || sent++ >= RUN_REQUESTS ? "busy" : await askMarks(asked, who.userId, Math.min(left, RETRY_BUSY_MS));
      const unusable = typeof marks === "object" && !Object.keys(marks).length;
      let pauseMs = marks === "busy" ? RETRY_BUSY_MS : 0;
      // Once answers are asked about one at a time, an unusable reply is also that answer's own failure.
      if (marks === "failed" || (alone && unusable)) {
        const after = afterFailure(sheet, ids);
        // Left out, never a zero: nobody has judged this answer.
        sheet = leaveOut(after.sheet, after.giveUp);
        if (!after.giveUp.length) pauseMs = after.pauseMs;
      }
      if (pauseMs) {
        await db().testSession.updateMany({ where: waiting, data: { sheet: json(sheet), markTries: tries, markAfter: later(pauseMs) } });
        return;
      }
      if (typeof marks === "string") continue;
      sheet = addMarks(sheet, marks);
      if (unusable && !alone && ++tries >= MAX_UNUSABLE) sheet = leaveOut(sheet, notMarked(sheet));
    }

    const replace = await mayReplace(s);
    const saved = await db().$transaction(async (tx) => {
      const ok = await saveTestResult(tx, who.userId, s.roleId, resultOf(s, sheet)!, replace); // first: it locks the profile, as deleting one does
      const done = await tx.testSession.updateMany({ where: waiting, data: { marking: "done", sheet: json(sheet), markTries: tries, markAfter: null } });
      if (!done.count) throw Object.assign(new Error(), { name: "AlreadyMarked" }); // undoes the save
      return ok;
    });
    if (saved && s.form === "A") startLessons(who.learnerId, s.roleId);
  } catch (e) {
    // Database errors can quote saved values, so only their type is logged. The lease runs out, then it is tried again.
    console.error("[assessment] marking stopped:", (e as Error).name, (e as { code?: string }).code ?? "");
  }
}

/** The result of a submitted test, or null while a written answer waits to be marked */
export function resultOf(s: { form: string; submittedAt: Date | null; answers: unknown; integrity: unknown }, sheet: ScoreSheet): AssessmentResult | null {
  const score = scoreSheet(sheet);
  return score && {
    form: s.form as "A" | "B", takenAt: (s.submittedAt ?? new Date()).toISOString(), answers: (s.answers ?? {}) as AssessmentAnswers,
    ...score, integrity: s.integrity as AssessmentResult["integrity"], scoringVersion: SCORING_VERSION,
  };
}

/** The learner's submitted tests that still wait for marks */
export const waitingTests = (learnerId: string) =>
  db().testSession.findMany({ where: { learnerId, marking: "waiting" }, orderBy: { submittedAt: "asc" }, select: { id: true, roleId: true, form: true } });

/** For each saved result that has any: how many answers were left out of its score. The learner is told, as nobody judged those. */
export async function leftOutAnswers(learnerId: string, results: SavedResults): Promise<Record<string, { A?: number; B?: number }>> {
  const found: Record<string, { A?: number; B?: number }> = {};
  const sittings = await db().testSession.findMany({ where: { learnerId, marking: "done" }, select: { roleId: true, form: true, submittedAt: true, sheet: true } });
  for (const { roleId, form, submittedAt, sheet } of sittings) {
    const result = results[roleId]?.[form === "A" ? "baseline" : "reassessment"];
    // An older sitting whose result was replaced says nothing about the saved one.
    if (!sheet || !submittedAt || !result || Math.abs(submittedAt.getTime() - Date.parse(result.takenAt)) > 60_000) continue;
    const count = countLeftOut(sheet as unknown as ScoreSheet);
    if (count) found[roleId] = { ...found[roleId], [form]: count };
  }
  return found;
}

type Tx = Prisma.TransactionClient;

/**
 * The learner's saved baseline for a role, or null. `sitting`: the test it came from. `stale`: it was scored in an older
 * way and can't be marked again, because that test or its questions are gone. Only a stale baseline may be taken again.
 */
async function savedBaseline(tx: Tx, learnerId: string, roleId: string) {
  const where = { learnerId, roleId, form: "A" };
  const base = await tx.testResult.findFirst({ where, select: { scoringVersion: true, integrity: true, takenAt: true } });
  if (!base) return null;
  // A result and its test were always saved together, the test a moment later. Any other sitting is not this baseline.
  const sitting = await tx.testSession.findFirst({
    where: { ...where, submittedAt: { gte: base.takenAt, lte: new Date(base.takenAt.getTime() + 60_000) } }, orderBy: { submittedAt: "asc" },
  });
  const old = base.scoringVersion < SCORING_VERSION;
  const ids = sitting?.questionIds ?? [];
  const kept = old && ids.length ? await tx.assessmentQuestion.count({ where: { roleId, form: "A", id: { in: ids } } }) : 0;
  return { ...base, sitting, old, stale: old && (!ids.length || kept < ids.length) };
}

/** Whether a new baseline must be refused: one is saved, and it can still be compared with a re-test */
export async function hasBaseline(tx: Tx, learnerId: string, roleId: string): Promise<boolean> {
  const base = await savedBaseline(tx, learnerId, roleId);
  return !!base && !base.stale;
}

/** Roles whose saved baseline can't be compared with a re-test any more, so it has to be taken again. Not once the re-test has started.
 * Takes the results already read, so it costs nothing for the many learners without an old baseline: open pages ask often. */
export async function staleBaselines(learnerId: string, results: SavedResults): Promise<string[]> {
  const old = Object.keys(results).filter((id) => {
    const { baseline, reassessment } = results[id];
    return !!baseline && !reassessment && (baseline.scoringVersion ?? 1) < SCORING_VERSION;
  });
  const stale = await Promise.all(old.map(async (roleId) =>
    !(await db().testSession.count({ where: { learnerId, roleId, form: "B" } })) && !!(await savedBaseline(db(), learnerId, roleId))?.stale));
  return old.filter((_, i) => stale[i]);
}

/** Whether this sitting's result may take the place of a saved baseline: the same test marked again, or the baseline is stale */
export async function mayReplace(s: { id: string; learnerId: string; roleId: string; form: string }): Promise<boolean> {
  const base = s.form === "A" ? await savedBaseline(db(), s.learnerId, s.roleId) : null;
  return !!base && (base.stale || (base.old && base.sitting?.id === s.id));
}

/**
 * Scores from different versions must not be compared. So before a re-test, a baseline scored in an older way is queued to
 * be marked again from its saved answers. Until then it keeps its old result. False when that can't be done: then only a
 * new baseline can be compared with the re-test.
 */
export async function markBaselineAgain(learnerId: string, roleId: string): Promise<boolean> {
  const base = await savedBaseline(db(), learnerId, roleId);
  if (!base?.old || (await db().testSession.count({ where: { learnerId, roleId, form: "A", marking: "waiting" } }))) return true;
  const s = base.sitting;
  if (base.stale || !s?.submittedAt) return false;
  const [{ A: questions }, dates] = await Promise.all([
    fullQuestions(roleId), db().assessmentQuestion.findMany({ where: { roleId, form: "A" }, select: { id: true, createdAt: true } }),
  ]);
  // Questions AI wrote after the learner had submitted don't count. Loaded ones (their ids are not random) were always there.
  const at = s.submittedAt, late = new Set(dates.filter((d) => d.createdAt > at && /^[0-9a-f-]{36}$/.test(d.id)).map((d) => d.id));
  const { sheet } = firstMarks(countedQuestions(questions.filter((q) => !late.has(q.id) || s.questionIds.includes(q.id)), s.questionIds, FORM_SIZE.A), s.answers as AssessmentAnswers);
  await db().testSession.updateMany({
    where: { id: s.id, OR: [{ marking: null }, { marking: "done" }] },
    data: { marking: "waiting", sheet: json(sheet), integrity: base.integrity as Prisma.InputJsonObject, markAfter: null, markTries: 0 },
  });
  return true;
}
