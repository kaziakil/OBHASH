import "server-only";
import { generateText } from "ai";
import { textForAi } from "@/lib/ai/clean-text";
import { logAiError } from "@/lib/ai/log";
import { NEMOTRON, pickModel } from "@/lib/ai/rate-limit";
import { logAiRequest } from "@/lib/ai/request-log";
import { answeredBy } from "@/lib/assessment/generate";
import { INTERVIEW_RULES, interviewPrompt } from "@/lib/interview/rules";
import { checkReply, type CheckedPoint } from "@/lib/interview/score";
import type { Learner } from "@/lib/profile/access";

// Asks the AI which checklist points an answer covers. Code then looks for each quote in the answer and counts the
// points (score.ts). Callers check for an open test, and the route runs concernIn() before that.

// Only Nemotron: in QA the backup, Flint, mostly ran out of time or tokens, so learners waited half a minute for nothing.
const MODELS = [NEMOTRON] as const;
const SLOT_WAIT_MS = 3_000;
const MARK_LIMIT_MS = 30_000;

/** The points this answer covers and one tip, or null when no model is free or its reply can't be used */
export async function markAnswer(q: { prompt: string; checklist: string[] }, answer: string, who: Learner): Promise<{ points: CheckedPoint[]; tip: string } | null> {
  // The quotes are looked up in this same text, so they never hold what was taken out of it.
  const clean = textForAi(answer, who.names).replace(/<\s*\/?\s*answer\s*>/gi, " ").trim();
  const model = await pickModel(MODELS, SLOT_WAIT_MS);
  if (!model) return null;
  const call = { feature: "interview", userId: who.userId, requestedModel: model, startedAt: Date.now() } as const;
  try {
    const { text, usage, finishReason, response, providerMetadata } = await generateText({
      model, system: INTERVIEW_RULES, prompt: interviewPrompt(q, clean),
      // One request for each answer: the free models share a small limit.
      reasoning: "none", temperature: 0, maxOutputTokens: 700, maxRetries: 0, abortSignal: AbortSignal.timeout(MARK_LIMIT_MS),
    });
    const checked = checkReply(text, clean, q.checklist, q.prompt);
    logAiRequest({ ...call, status: checked ? "ok" : "unusable", usage, finishReason, usedModel: answeredBy(response.modelId, providerMetadata) });
    return checked;
  } catch (error) {
    logAiError("[interview] marking", error);
    logAiRequest({ ...call, status: "error", error });
    return null;
  }
}
