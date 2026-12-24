import "server-only";
import { generateText } from "ai";
import { db } from "@/lib/prisma";
import { FLINT, NEMOTRON, pickModel } from "@/lib/ai/rate-limit";
import { logAiRequest } from "@/lib/ai/request-log";
import { answeredBy } from "@/lib/assessment/answered-by";
import { CHECK_SYSTEM, checkPrompt, checkSpeed, isFlint, PENDING, removedPosition, verdicts, type CheckSpeed, type Verdict } from "@/lib/assessment/blind-check";

// AI answers each multiple-choice question again without the key, and looks at each written task. A question it answers
// differently, or calls ambiguous or unsafe, is taken out of use, and the writer (lib/assessment/generate.ts) fills the gap. Nothing is ever deleted: an open test
// or a saved result can already point at the question. Runs under the role's writing lease.
//
// There are two checks, because the models differ. Nemotron answers 10 questions in 5 seconds, but it also writes the
// questions. Flint is another model, but always thinks first: one question can take half a minute. So Nemotron checks each
// batch before learners get it (quick), and Flint goes over the finished test afterwards (slow).

const CHECKS = {
  quick: { model: NEMOTRON, batch: 10, waitMs: 10_000, answerMs: 20_000, tokens: 120, retryMs: 30_000 },
  slow: { model: FLINT, batch: 1, waitMs: 3_000, answerMs: 40_000, tokens: 1500, retryMs: 10 * 60_000 },
} as const;

/**
 * Checks one batch of the role's questions with one request. Null when the AI could not do it: the questions keep their
 * mark, and the role says when to try again. The counts are only of questions checked for the first time.
 */
export async function checkQuestions(roleId: string, speed: CheckSpeed): Promise<{ agreed: number; removed: number } | null> {
  const { model, batch: size, waitMs, answerMs, tokens, retryMs } = CHECKS[speed];
  const pending = await db().assessmentQuestion.findMany({
    where: { roleId, retiredAt: null, checkState: { in: [...PENDING] } },
    orderBy: [{ form: "asc" }, { position: "asc" }],
  });
  const mine = pending.filter((q) => checkSpeed(q.checkState, q.checkedBy) === speed);
  // Reported ones first when it is slow: a learner found something. New ones first when it is quick: a learner may be waiting.
  const first = speed === "slow" ? "reported" : "waiting";
  const batch = [...mine.filter((q) => q.checkState === first), ...mine.filter((q) => q.checkState !== first)].slice(0, size);
  if (!batch.length) return { agreed: 0, removed: 0 };

  let list: Verdict[] = [], by: string = model;
  if (await pickModel([model], waitMs)) {
    const call = { feature: "question_check", requestedModel: model, startedAt: Date.now() } as const;
    try {
      const { text, usage, finishReason, response, providerMetadata } = await generateText({
        model, system: CHECK_SYSTEM, prompt: checkPrompt(batch), reasoning: "none", temperature: 0,
        maxOutputTokens: tokens * batch.length + 200,
        maxRetries: 0, // a retry would be a request the shared limit does not know about
        abortSignal: AbortSignal.timeout(answerMs),
      });
      list = verdicts(batch, text);
      by = answeredBy(response.modelId, providerMetadata) ?? model;
      logAiRequest({ ...call, status: list.some((v) => v !== "missing") ? "ok" : "unusable", usage, finishReason, usedModel: by });
    } catch (error) {
      logAiRequest({ ...call, status: "error", error });
    }
  }
  if (!list.some((v) => v !== "missing")) {
    console.warn(`[question-check] ${speed}: not possible now, ${batch.length} waiting`);
    const again = new Date(Date.now() + retryMs);
    await db().assessmentPrep.updateMany({ where: { roleId }, data: speed === "quick" ? { checkAfter: again } : { slowCheckAfter: again } });
    return null;
  }

  const checked = { checkedAt: new Date(), checkedBy: by.slice(0, 100) };
  const agreed = batch.filter((_, i) => list[i] === "agreed");
  const failed = batch.flatMap((q, i) => (list[i] !== "agreed" && list[i] !== "missing" ? [{ q, state: list[i] }] : []));
  // The writer's own model agreeing with itself is not the last word on an answer key.
  const sameModel = agreed.filter((q) => q.type === "mcq" && q.checkState === "waiting" && isFlint(q.writtenBy) === isFlint(by)).map((q) => q.id);
  await db().$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"assessment:" + roleId}))`;
    await tx.assessmentQuestion.updateMany({ where: { id: { in: agreed.map((q) => q.id) } }, data: { ...checked, checkState: "agreed" } });
    if (sameModel.length) await tx.assessmentQuestion.updateMany({ where: { id: { in: sameModel } }, data: { checkState: "once" } });
    for (const { q, state } of failed) {
      const taken = await tx.assessmentQuestion.findMany({ where: { roleId, form: q.form, position: { lt: 0 } }, select: { position: true } });
      await tx.assessmentQuestion.update({ where: { id: q.id }, data: { ...checked, checkState: state, retiredAt: new Date(), position: removedPosition(q.position, taken.map((t) => t.position)) } });
    }
    // "generating" lets the writer fill the gaps, also in a test that was complete.
    await tx.assessmentPrep.updateMany({
      where: { roleId },
      data: { ...(speed === "quick" ? { checkAfter: null } : { slowCheckAfter: null }), ...(failed.length && { status: "generating" }) },
    });
  });
  // Counts only: the questions and their keys stay out of the server log.
  const count = (v: Verdict) => list.filter((x) => x === v).length;
  console.log("[question-check]", JSON.stringify({ speed, asked: batch.length, agreed: agreed.length, disputed: count("disputed"), ambiguous: count("ambiguous"), unsafe: count("unsafe") }));
  const isNew = (q: { checkState: string | null }) => q.checkState === "waiting";
  return { agreed: agreed.filter(isNew).length, removed: failed.filter((f) => isNew(f.q)).length };
}
