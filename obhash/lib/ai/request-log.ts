import "server-only";
import { randomUUID } from "node:crypto";
import { after } from "next/server";
import { cleanText } from "@/lib/ai/clean-text";
import { db } from "@/lib/prisma";

// One row of basic facts per AI call, plus its text when that is allowed (docs/technical/ai-logging-plan.md).
// Nothing here may slow or break the AI feature: no function throws, and a failed save is only noted in the server log.

/** `unusable`: the model answered, but we could not use the answer */
export type AiStatus = "ok" | "error" | "aborted" | "unusable";

type Facts = {
  requestedModel: string;
  /** The model that answered (`response.modelId`), if known */
  usedModel?: string;
  /** The AI SDK's usage object fits as it is */
  usage?: { inputTokens?: number; outputTokens?: number };
  /** Date.now() from just before the call */
  startedAt: number;
  status: AiStatus;
  finishReason?: string;
  /** What was thrown. Only its type and status code are saved, never its message. */
  error?: unknown;
};

/** Only the newest question and its reply: never the system prompt, learner summary or older messages. Cleaned before saving. */
export type AiText = { input: string; output: string };

export type AiLogEntry = Facts & (
  /** `name`: the sign-in name, to take out of the text */
  | { feature: "assistant"; userId: string; name: string; text?: AiText }
  /** CV text is never saved, in any form */
  | { feature: "cv"; userId: string; text?: never }
  /** Shared by all learners, so it has no user */
  | { feature: "question_writing"; userId?: never; text?: AiText }
  /** Written once and shared by all learners: the text is saved in its own table, not here. Or a role search, by anyone: never saved */
  | { feature: "lesson_writing" | "interview_writing" | "question_check" | "role_search"; userId?: never; text?: never }
  /** What a learner wrote to the coach, in an interview, in a test or in their CV is never saved here */
  | { feature: "coach" | "interview" | "cv_summary" | "test_marking"; userId: string; text?: never }
);

/** Features shared by all learners or open to anyone, so their rows have no user */
const SHARED = ["question_writing", "question_check", "lesson_writing", "interview_writing", "role_search"] as const;
const isShared = (e: AiLogEntry): e is Extract<AiLogEntry, { userId?: never }> => (SHARED as readonly string[]).includes(e.feature);

const SAVE_LIMIT_MS = 10_000;

const short = (v: unknown, max = 100) => (typeof v === "string" && v ? v.replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, max) : null);
const count = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.min(Math.round(v), 2_147_483_647) : null);

type ErrorLike = { name?: unknown; statusCode?: unknown; lastError?: unknown; cause?: unknown } | null | undefined;

/** An error's type and status code. After retries, those of the last try. */
function errorFacts(error: unknown) {
  if (error === undefined || error === null) return { errorType: null, statusCode: null };
  const err = ((error as ErrorLike)?.lastError ?? error) as ErrorLike;
  const name = err?.name;
  return {
    errorType: typeof name === "string" && /^\w{1,60}$/.test(name) ? name : "Error",
    statusCode: count(err?.statusCode ?? (err?.cause as ErrorLike)?.statusCode),
  };
}

function factsRow(e: AiLogEntry) {
  return {
    id: randomUUID(),
    feature: e.feature,
    requestedModel: short(e.requestedModel) ?? "unknown",
    usedModel: short(e.usedModel),
    inputTokens: count(e.usage?.inputTokens),
    outputTokens: count(e.usage?.outputTokens),
    durationMs: count(Date.now() - e.startedAt) ?? 0,
    status: e.status,
    finishReason: short(e.finishReason),
    ...errorFacts(e.error),
    environment: process.env.VERCEL_ENV || process.env.NODE_ENV || "development",
  };
}

/** The text, if this kind of request may save any. Checked here as well as in the types. */
function textOf(e: AiLogEntry): AiText | null {
  if (process.env.AI_LOG_TEXT !== "on") return null;
  if (e.feature !== "assistant" && e.feature !== "question_writing") return null;
  return e.text && (e.text.input || e.text.output) ? e.text : null;
}

async function write(e: AiLogEntry, facts: ReturnType<typeof factsRow>) {
  const text = textOf(e);
  try {
    await db().$transaction(async (tx) => {
      let authUserId: string | null = null;
      let names: string[] | null = isShared(e) ? [] : null; // null: save no text
      if (!isShared(e)) {
        // The lock makes this save and a switch-off or delete wait for each other. If the save is first, its rows are there
        // for the erase that follows the switch; if it is second, it sees the switch. So those must change the profile
        // BEFORE they erase text or empty authUserId.
        const [learner] = await tx.$queryRaw<{ name: string; textOff: boolean; optedOut: boolean }[]>`
          SELECT "name", ("deletionRequestedAt" IS NOT NULL OR "aiTextOptOutAt" IS NOT NULL) AS "textOff",
            "aiTextOptOutAt" IS NOT NULL AS "optedOut"
          FROM "LearnerProfile" WHERE "authUserId" = ${e.userId} FOR SHARE`;
        // Without a profile the row gets no user: a save that ends after "Delete my CV and data" must not bring the ID back.
        // Nor for someone who switched saving off: their requests are counted, but not linked to them.
        if (learner && !learner.optedOut) authUserId = e.userId;
        // People who switched off before that rule still have linked rows. Their chats were already erased then.
        if (learner?.optedOut) await tx.aiRequestLog.updateMany({ where: { authUserId: e.userId }, data: { authUserId: null } });
        if (learner && !learner.textOff && e.feature === "assistant") names = [e.name, learner.name];
      }
      await tx.aiRequestLog.create({ data: { ...facts, authUserId }, select: { id: true } });
      if (text && names) {
        await tx.aiRequestText.create({
          data: { requestId: facts.id, input: cleanText(text.input, names), output: cleanText(text.output, names) },
          select: { requestId: true },
        });
      }
    }, { maxWait: 3_000, timeout: 4_000 });
  } catch (error) {
    report(error);
    // The facts are still worth keeping, without text or a user. Skipped if the first try did get through.
    await db().aiRequestLog.createMany({ data: [facts], skipDuplicates: true });
  }
}

/** Type and code only: a database error can hold the values that were being saved. */
function report(error: unknown) {
  const err = error as { name?: string; code?: string } | null;
  console.error("[ai-log] not saved in full:", err?.name ?? "Error", err?.code ?? "");
}

/** Never rejects, and gives up waiting after SAVE_LIMIT_MS: a database that does not answer must not hold the caller. */
async function save(prepare: () => Promise<void>): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const limit = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(Object.assign(new Error(), { name: "Timeout" })), SAVE_LIMIT_MS);
    });
    await Promise.race([prepare(), limit]);
  } catch (error) {
    report(error);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Saves one AI call now. Await it only in work the learner is not waiting for; it never rejects.
 * Request handlers use logAiRequest.
 */
export async function saveAiRequest(entry: AiLogEntry): Promise<void> {
  if (!process.env.DATABASE_URL) return;
  await save(async () => write(entry, factsRow(entry)));
}

/**
 * Saves one AI call without making the caller wait. Call it once per AI call, as soon as that call ends.
 * Works in route handlers, in stream callbacks and inside another after().
 */
export function logAiRequest(entry: AiLogEntry): void {
  if (!process.env.DATABASE_URL) return;
  try {
    const facts = factsRow(entry); // now, so the duration is right
    // after() gets a promise, not a function: it then keeps the server alive for this save even when a stream ends
    // after the response has closed. setImmediate lets the caller go on first.
    const saved = new Promise<void>((resolve) => setImmediate(resolve)).then(() => save(() => write(entry, facts)));
    try {
      after(saved);
    } catch {
      // Outside a request there is nothing to keep alive, and the save has already started.
    }
  } catch (error) {
    report(error);
  }
}
