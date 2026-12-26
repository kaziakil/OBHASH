import "server-only";
import { randomInt } from "node:crypto";
import { after } from "next/server";
import { SAFE_REPLY } from "@/lib/ai/safety";
import { auth } from "@/lib/auth/server";
import { continueInBackground } from "@/lib/assessment/background";
import { countedQuestions, nextUp, readyToServe } from "@/lib/assessment/blind-check";
import { firstMarks, hasBaseline, leftOutAnswers, markBaselineAgain, markSession, mayReplace, resultOf, staleBaselines, waitingTests, type Marker } from "@/lib/assessment/mark";
import { mayStartRole, NEW_ROLES_MESSAGE } from "@/lib/assessment/limit";
import { fullQuestions, testInfo, type StoredQuestion } from "@/lib/assessment/server";
import { deadlineAt, GRACE_MS, maySave, PAUSED, SAVE_CLASH, TIME_UP } from "@/lib/assessment/session-rules";
import { DURATION_MINUTES, EXTEND_MINUTES, FORM_SIZE, NO_BASELINE, OLD_BASELINE, type Form, type PrepStatus } from "@/lib/assessment/plan";
import { reassessLock, startLessons } from "@/lib/path/server";
import { db } from "@/lib/prisma";
import type { Prisma, TestSession } from "@/lib/generated/prisma/client";
import { lockProfile, readResults, saveTestResult } from "@/lib/profile/server";
import { testsFinished } from "@/lib/uplift/server";
import type { AssessmentAnswers, AssessmentResult, OpenTest, Question, SubmitReply, TestResults } from "@/store/types";

// A test sitting run by the server: it keeps the clock, hands out one question at a time in a per-learner
// shuffled order (with shuffled options), stores the answers and scores on submit. AI checks written answers after that (mark.ts).

export const headers = { "cache-control": "private, no-store" };

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export const fail = (status: number, error: string) => Response.json({ error }, { status, headers });

/** Turns thrown HttpErrors into their response; anything else is logged by type only and becomes a 503 */
export function errorResponse(e: unknown, what: string): Response {
  if (e instanceof HttpError) return fail(e.status, e.message);
  // Database errors can quote saved values, so only their type is logged; mistakes in our own code are safe to show.
  const err = e as Error & { code?: string };
  const ours = e instanceof TypeError || e instanceof ReferenceError || e instanceof RangeError;
  console.error(`[assessment] ${what}`, err?.name, err?.code ?? "", ours ? err.message.slice(0, 200) : "");
  return fail(503, "The test is not available right now.");
}

/** The signed-in learner's profile id and names, or throws 401 */
export async function learnerId(): Promise<Marker & { ageConfirmed: boolean }> {
  const user = (await auth.getSession()).data?.user;
  if (!user) throw new HttpError(401, "Sign in first.");
  const p = await db().learnerProfile.findUnique({ where: { authUserId: user.id }, select: { id: true, name: true, deletionRequestedAt: true, blockedAt: true, ageConfirmedAt: true } });
  if (!p) throw new HttpError(403, "Save your profile first.");
  if (p.blockedAt) throw new HttpError(403, "This account is blocked. Contact us if you think this is a mistake.");
  if (p.deletionRequestedAt) throw new HttpError(403, "This account is closed.");
  return { userId: user.id, learnerId: p.id, names: [...new Set([user.name, p.name].filter((n) => !!n) as string[])], ageConfirmed: !!p.ageConfirmedAt };
}

/** A session of this learner, or 404 (also for someone else's) */
export async function ownSession(id: string, learner: string): Promise<TestSession> {
  const uuid = /^[0-9a-f-]{36}$/i.test(id);
  const s = uuid ? await db().testSession.findUnique({ where: { id } }) : null;
  if (!s || s.learnerId !== learner) throw new HttpError(404, "Test not found.");
  return s;
}

export type SessionState = {
  sessionId: string; roleId: string; form: Form; total: number; deadline: string; serverNow: string;
  unlocked: number; answered: number[]; expired: boolean; status: PrepStatus;
  /** The next question is still being written: the clock stands still and answers can't be changed */
  paused: boolean;
};

const BEING_MARKED = "You handed in this test. Your written answers are being checked, and your result comes by itself.";

type Answers = Record<string, string | number>;
const answersOf = (s: TestSession) => (s.answers ?? {}) as Answers;
const orderOf = (s: TestSession) => (s.optionOrder ?? {}) as Record<string, number[]>;

async function formQuestions(roleId: string, form: Form): Promise<StoredQuestion[]> {
  return (await fullQuestions(roleId))[form];
}

/** Writing status for the role; restarts a stalled writer when a request is at hand. `starter`: the learner who may be the first to ask for this role. */
async function roleStatus(roleId: string, req?: Request, starter?: string): Promise<{ status: PrepStatus; total: Record<Form, number>; written: Record<Form, number> } | null> {
  const info = await testInfo(roleId);
  if (!info) return null;
  if (starter && !info.started && !(await mayStartRole(starter, roleId))) throw new HttpError(429, NEW_ROLES_MESSAGE);
  let status = info.status;
  if (req && (((status === "generating" || info.checkDue) && info.leaseFree) || info.retryable)) {
    continueInBackground(roleId, req);
    if (info.retryable) status = "generating";
  }
  return { status, total: info.expected, written: info.written };
}

const deadlineOf = (s: TestSession, now = Date.now()): number => deadlineAt(s, now);

export async function stateOf(s: TestSession, req?: Request): Promise<SessionState> {
  const r = await roleStatus(s.roleId, req);
  const form = s.form as Form;
  const answers = answersOf(s);
  const now = new Date(), deadline = deadlineOf(s, now.getTime());
  return {
    sessionId: s.id, roleId: s.roleId, form, total: r?.total[form] ?? s.questionIds.length,
    deadline: new Date(deadline).toISOString(), serverNow: now.toISOString(), unlocked: s.unlocked,
    answered: s.questionIds.flatMap((q, n) => (q in answers ? [n] : [])),
    expired: !s.submittedAt && now.getTime() > deadline,
    // Of this form only: the re-test is often still being written while someone takes the baseline.
    status: !r ? "failed" : r.written[form] >= r.total[form] ? "ready" : r.status,
    paused: !!s.waitingSince,
  };
}

/** POST /session: resume the open sitting for role+form, or start one */
export async function openSession(roleId: string, form: Form, req: Request): Promise<SessionState> {
  const { learnerId: learner, ageConfirmed } = await learnerId();
  const r = await roleStatus(roleId, req, learner);
  if (!r) throw new HttpError(404, "This role has no test.");
  if (r.status === "failed" && !r.written[form]) throw new HttpError(404, "This test could not be written. Try again later.");
  if (form === "B") {
    const base = await db().testResult.findFirst({ where: { roleId, form: "A", learnerId: learner }, select: { id: true } });
    if (!base) throw new HttpError(403, NO_BASELINE);
    const locked = await reassessLock(learner, roleId);
    if (locked) throw new HttpError(403, locked);
    // Marked again now, so that both tests are ready to compare when this one ends. A test already started goes on.
    if (!(await markBaselineAgain(learner, roleId)) && !(await db().testSession.count({ where: { learnerId: learner, roleId, form } }))) {
      throw new HttpError(403, OLD_BASELINE);
    }
  }
  // Locked per learner+role+form, so two requests at once (a page mounting twice) can't both create a session.
  const session = await db().$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`session:${learner}:${roleId}:${form}`}))`;
    const open = await tx.testSession.findFirst({ where: { learnerId: learner, roleId, form, submittedAt: null }, orderBy: { startedAt: "desc" } });
    // After the search above, so a re-test submitted a moment ago is seen here.
    if (await testsFinished(tx, learner, roleId)) {
      throw new HttpError(409, form === "B" ? "You already took the re-assessment for this role. You can take it once." : "You finished both tests for this role, so you can't take the baseline again.");
    }
    // Its result is on the way. A second try now could replace it.
    if (!open && (await tx.testSession.count({ where: { learnerId: learner, roleId, form, marking: "waiting" } }))) throw new HttpError(409, BEING_MARKED);
    if (!open && form === "A" && (await hasBaseline(tx, learner, roleId))) throw new HttpError(409, "You already took the baseline for this role, and your result is saved. You can take it once.");
    // Past its deadline it is still returned (expired: true) so the browser submits it.
    if (open) return open;
    // Only when starting: a test already running is never interrupted, also after a reload.
    if (!ageConfirmed) throw new HttpError(403, "Confirm that you are 16 or older first. Go to your dashboard to answer.");
    return tx.testSession.create({
      data: { learnerId: learner, roleId, form, deadline: new Date(Date.now() + DURATION_MINUTES * 60_000), questionIds: [] },
    });
  });
  return stateOf(session);
}

function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = randomInt(i + 1); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

type Served = { n: number; question: Omit<Question, "answerIndex" | "rubric"> & { reported?: boolean }; answer: string | number | null };

/** The learner-facing question at position n, mcq options in this learner's order */
function present(s: TestSession, q: Question, n: number): Served {
  const order = orderOf(s)[q.id];
  const options = q.options && (order ?? q.options.map((_, i) => i)).map((i) => q.options![i]);
  const raw = answersOf(s)[q.id];
  const answer = raw === undefined ? null : q.type === "mcq" && typeof raw === "number" ? (order ? order.indexOf(raw) : raw) : raw;
  return { n, question: { id: q.id, skillId: q.skillId, type: q.type, prompt: q.prompt, points: q.points, ...(options && { options }) }, answer };
}

/** GET /question/n: serves an assigned question, assigns a new one, or says to wait */
export async function questionAt(id: string, n: number, req: Request): Promise<{ waiting: true; state: SessionState } | { waiting: false; served: Served; state: SessionState }> {
  const { learnerId: learner } = await learnerId();
  for (let attempt = 0; attempt < 4; attempt++) {
    const s = await ownSession(id, learner);
    const form = s.form as Form;
    const questions = await formQuestions(s.roleId, form);
    const r = await roleStatus(s.roleId);
    const total = r?.total[form] ?? questions.length;
    if (!Number.isInteger(n) || n < 0 || n >= s.unlocked || n >= total) throw new HttpError(403, "Answer the current question first.");
    const byId = new Map(questions.map((q) => [q.id, q]));
    if (n < s.questionIds.length) {
      const q = byId.get(s.questionIds[n]);
      if (!q) throw new HttpError(404, "Question not found.");
      const served = present(s, q, n);
      served.question.reported = !!(await db().questionReport.findUnique({ where: { learnerId_questionId: { learnerId: learner, questionId: q.id } }, select: { learnerId: true } }));
      return { waiting: false, served, state: await stateOf(s) };
    }
    // Positions are assigned in order; unlocked never runs ahead of questionIds by more than one.
    if (n > s.questionIds.length) throw new HttpError(403, "Answer the current question first.");
    // A test that was handed in keeps the questions it was scored with.
    if (s.submittedAt) throw new HttpError(TIME_UP, "This test was already submitted.");
    const used = new Set(s.questionIds);
    const last = n === total - 1;
    const open = questions.filter((q) => !q.retired && !used.has(q.id));
    const complete = (r?.written[form] ?? 0) >= total;
    const pool = readyToServe(nextUp(open, last, complete), Date.now());
    if (!pool.length) {
      const waitingSince = s.waitingSince ?? new Date();
      if (!s.waitingSince) await db().testSession.updateMany({ where: { id: s.id, submittedAt: null, waitingSince: null }, data: { waitingSince } });
      return { waiting: true, state: await stateOf({ ...s, waitingSince }, req) };
    }
    const q = pool[randomInt(pool.length)];
    const optionOrder = { ...orderOf(s) };
    if (q.type === "mcq" && q.options) optionOrder[q.id] = shuffle(q.options.map((_, i) => i));
    const now = Date.now();
    const deadline = s.waitingSince ? new Date(s.deadline.getTime() + (now - s.waitingSince.getTime())) : s.deadline;
    // Conditional on the served list and deadline being unchanged, so two requests can't both assign position n
    // and time added meanwhile (extendSession) is not overwritten.
    const { count } = await db().testSession.updateMany({
      where: { id: s.id, submittedAt: null, questionIds: { equals: s.questionIds }, deadline: s.deadline },
      data: { questionIds: [...s.questionIds, q.id], optionOrder: optionOrder as Prisma.InputJsonObject, deadline, waitingSince: null },
    });
    if (count) {
      const next = { ...s, questionIds: [...s.questionIds, q.id], optionOrder, deadline, waitingSince: null };
      return { waiting: false, served: present(next, q, n), state: await stateOf(next) };
    }
  }
  throw new HttpError(409, "Try again.");
}

/** PUT /answer: stores (or clears, for null) the answer at n and unlocks the next question. Refused while the clock is paused. */
export async function saveAnswer(id: string, n: number, answer: string | number | null): Promise<SessionState> {
  const { learnerId: learner } = await learnerId();
  for (let attempt = 0; attempt < 4; attempt++) {
    const s = await ownSession(id, learner);
    const may = maySave(s, Date.now());
    if (may === "over") throw new HttpError(TIME_UP, "Time is up.");
    if (may === "paused") throw new HttpError(PAUSED, "The clock is paused, so answers can't be changed now.");
    if (n >= s.unlocked || n >= s.questionIds.length) throw new HttpError(403, "Answer the current question first.");
    const qid = s.questionIds[n];
    const q = (await formQuestions(s.roleId, s.form as Form)).find((x) => x.id === qid);
    if (!q) throw new HttpError(404, "Question not found.");
    const answers = { ...answersOf(s) };
    if (answer === null) delete answers[qid];
    else if (q.type === "mcq") {
      const order = orderOf(s)[qid] ?? (q.options ?? []).map((_, i) => i);
      if (typeof answer !== "number" || !Number.isInteger(answer) || answer < 0 || answer >= order.length) throw new HttpError(400, "Invalid answer.");
      answers[qid] = order[answer];
    } else {
      if (typeof answer !== "string") throw new HttpError(400, "Invalid answer.");
      answers[qid] = answer;
    }
    const total = (await testInfo(s.roleId))?.expected[s.form as Form] ?? s.questionIds.length;
    const unlocked = Math.min(Math.max(s.unlocked, n + 2), total);
    // Conditional on the stored answers being unchanged, so concurrent saves don't overwrite each other,
    // and on the clock still running (or paused) as it was checked above.
    const { count } = await db().testSession.updateMany({
      where: { id: s.id, submittedAt: null, unlocked: s.unlocked, waitingSince: s.waitingSince, answers: { equals: s.answers as Prisma.InputJsonValue } },
      data: { answers: answers as Prisma.InputJsonObject, unlocked },
    });
    if (count) return stateOf({ ...s, answers, unlocked });
  }
  // Never TIME_UP: the browser hands in the test on that.
  throw new HttpError(SAVE_CLASH, "Your answer is not saved yet. Try again.");
}

/** POST /extend: adds time near the end of a running test. There is no limit on how often, and it is not shown on the result. */
export async function extendSession(id: string): Promise<SessionState> {
  const { learnerId: learner } = await learnerId();
  const s = await ownSession(id, learner);
  const now = Date.now();
  if (s.submittedAt || now > deadlineOf(s, now) + GRACE_MS) throw new HttpError(409, "Time is up.");
  // While a question is being written the clock is paused, so time left counts from when the wait began.
  const left = s.deadline.getTime() - (s.waitingSince?.getTime() ?? now);
  if (left > EXTEND_MINUTES * 60_000 + GRACE_MS) return stateOf(s);
  const deadline = new Date(s.deadline.getTime() + EXTEND_MINUTES * 60_000);
  // Conditional on the deadline being unchanged, so a double click adds time once.
  await db().testSession.updateMany({ where: { id: s.id, submittedAt: null, deadline: s.deadline }, data: { deadline } });
  return stateOf(await ownSession(id, learner));
}

/** A test left at an unwritten question keeps its clock paused. After this long it no longer keeps the assistant off. */
const PAUSED_LOCK_MS = 24 * 3_600_000;

/** Whether the learner has a test open that can still take answers. AI help is off until it ends, on every page and device. */
export const hasOpenTest = async (authUserId: string): Promise<boolean> => {
  const open = await findOpenTest(authUserId);
  return !!open && !open.timeUp;
};

/** The newest open test, so a page can lead the learner back to it. Without one, a test whose time ran out before it was handed in (`timeUp`). */
export async function findOpenTest(authUserId: string): Promise<OpenTest | null> {
  const now = Date.now();
  const open = await db().testSession.findFirst({
    orderBy: { startedAt: "desc" },
    where: {
      learner: { authUserId }, submittedAt: null,
      OR: [{ deadline: { gte: new Date(now - GRACE_MS) } }, { waitingSince: { gte: new Date(now - PAUSED_LOCK_MS) } }],
    },
    select: { roleId: true, form: true },
  });
  if (open) return { roleId: open.roleId, form: open.form as Form };
  const over = await db().testSession.findFirst({
    where: { learner: { authUserId }, submittedAt: null, waitingSince: null }, orderBy: { startedAt: "desc" }, select: { roleId: true, form: true },
  });
  return over && { roleId: over.roleId, form: over.form as Form, timeUp: true };
}

/**
 * POST /submit: closes the test. Multiple choice is scored at once. When there are written answers, the test waits until AI
 * has checked them, which starts right after the response, and gets its result then.
 */
export async function submitSession(id: string, integrity: AssessmentResult["integrity"], req: Request): Promise<SubmitReply> {
  const who = await learnerId();
  for (let attempt = 0; attempt < 4; attempt++) {
    const s = await ownSession(id, who.learnerId);
    // Sent twice, or again after the first response got lost: it is safely handed in.
    if (s.marking === "waiting") return { waiting: true };
    if (s.submittedAt) throw new HttpError(409, "This test was already submitted.");
    // Before its time is up, a test ends only when all its questions are written. Otherwise handing in after two easy
    // questions would give a score made from those two. A gap that a removed question left does not matter to someone who
    // already got all theirs.
    const form = s.form as Form, r = await roleStatus(s.roleId, req);
    if (r?.status === "generating" && r.written[form] < r.total[form] && s.questionIds.length < r.total[form] && Date.now() < deadlineOf(s)) {
      throw new HttpError(409, "Some questions of this test are still being written. You can submit in a few minutes. Your answers are saved.");
    }
    // Every question of the form counts, not only the ones served: a question never reached scores zero.
    // (Only when time is up or writing failed can one be missing here. There is nothing to score it against, so it is left out.)
    // A question that failed a later check does not count.
    const { sheet, crisis } = firstMarks(countedQuestions(await formQuestions(s.roleId, form), s.questionIds, r?.total[form] ?? FORM_SIZE[form]), answersOf(s) as AssessmentAnswers);
    const submittedAt = new Date(), replace = await mayReplace(s);
    const result = resultOf({ ...s, submittedAt, integrity }, sheet);
    // Together: if saving fails, the test stays open and the learner can submit it again.
    const done = await db().$transaction(async (tx) => {
      await lockProfile(tx, who.userId); // first, as deleting one does
      // Only with the answers that were scored above, so an answer saved meanwhile is not lost.
      const { count } = await tx.testSession.updateMany({
        where: { id: s.id, submittedAt: null, answers: { equals: s.answers as Prisma.InputJsonValue } },
        data: { submittedAt, integrity, sheet: sheet as unknown as Prisma.InputJsonObject, marking: result ? "done" : "waiting" },
      });
      return count ? { saved: !!result && (await saveTestResult(tx, who.userId, s.roleId, result, replace)) } : null;
    });
    if (!done) continue;
    if (s.form === "B") await markBaselineAgain(who.learnerId, s.roleId).catch(() => false); // for a re-test started before scoring changed
    after(() => markWaiting(who));
    const reply = crisis ? { reply: SAFE_REPLY.crisis } : {};
    if (!result) return { waiting: true, ...reply };
    if (done.saved && s.form === "A") startLessons(who.learnerId, s.roleId);
    return { ...result, ...done, ...reply };
  }
  throw new HttpError(409, "Your last answer was still being saved. Try again.");
}

/** Marks everything of this learner that waits */
const markWaiting = async (who: Marker) => { await Promise.all((await waitingTests(who.learnerId)).map((t) => markSession(t.id, who))); };

/** GET /results: the saved results, and which tests still wait for marks. Asking also tries to mark those again. */
export async function testResults(): Promise<TestResults> {
  const who = await learnerId();
  // First the waiting ones: a test marked between these two reads is then still named as waiting, and asked for again.
  const waiting = await waitingTests(who.learnerId);
  if (waiting.length) after(() => markWaiting(who));
  const results = await readResults(who.learnerId);
  const [retake, leftOut] = await Promise.all([staleBaselines(who.learnerId, results), leftOutAnswers(who.learnerId, results)]);
  return { waiting: waiting.map((t) => ({ roleId: t.roleId, form: t.form as Form })), results, retake, leftOut };
}
