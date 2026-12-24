import "server-only";
import { createUIMessageStream, createUIMessageStreamResponse, smoothStream, streamText, type ModelMessage } from "ai";
import { answeredBy } from "@/lib/assessment/generate";
import { logAiError } from "@/lib/ai/log";
import { NEMOTRON, pickModel } from "@/lib/ai/rate-limit";
import { logAiRequest } from "@/lib/ai/request-log";
import { cleanReply, coachPrompt, preparedReply, tryFirst } from "@/lib/coach/prompt";
import type { CoachLesson, Turn } from "@/lib/coach/server";
import type { CoachMessage, CoachMessageInfo } from "@/lib/coach/message";

// Only Nemotron. Flint thinks before it writes: in our tests it gave no text within 15 seconds, so when Nemotron is busy
// or fails, a prepared step at once helps more.
const MODELS = [NEMOTRON] as const;
const SLOT_WAIT_MS = 3_000;
/** Without any text by then, the learner gets the prepared step */
const FIRST_TEXT_MS = 10_000;
const WHOLE_REPLY_MS = 24_000;

type Send = (text: string) => void;

function respond(run: (send: Send, info: (i: CoachMessageInfo) => void, fail: () => void) => Promise<void>): Response {
  return createUIMessageStreamResponse({
    headers: { "cache-control": "private, no-store" },
    stream: createUIMessageStream<CoachMessage>({
      onError: (e) => { logAiError("[coach]", e); return "stopped"; },
      execute: async ({ writer }) => {
        let open = false;
        await run(
          (delta) => {
            if (!open) writer.write({ type: "text-start", id: "reply" });
            open = true;
            writer.write({ type: "text-delta", id: "reply", delta });
          },
          (messageMetadata) => writer.write({ type: "message-metadata", messageMetadata }),
          () => writer.write({ type: "error", errorText: "stopped" }),
        );
        if (open) writer.write({ type: "text-end", id: "reply" });
      },
    }),
  });
}

/** A fixed reply for someone who may be in danger or asks for something harmful. No AI, no count. */
export const safeReply = (text: string) => respond(async (send, info) => { info({ kind: "safe" }); send(text); });

/** Streams the AI's reply, or the prepared step when AI is off, busy or fails before its first word. */
export function coachReply(lesson: CoachLesson, turn: Turn, messages: ModelMessage[], userId: string, signal: AbortSignal): Response {
  const { level, usage, useAi, early } = turn;
  return respond(async (send, info, fail) => {
    const model = useAi && !signal.aborted ? await pickModel(MODELS, SLOT_WAIT_MS) : null;
    if (signal.aborted) return; // the learner left during the wait: no AI call
    const outcome = model ? await fromAi(model) : "nothing";
    if (outcome === "nothing" && !signal.aborted) {
      info({ kind: "coach", level, usage, prepared: true });
      const text = preparedReply(lesson, level, useAi);
      send(early ? tryFirst(text) : text);
    } else if (outcome === "stopped") fail();

    async function fromAi(model: string): Promise<"done" | "nothing" | "stopped"> {
      const call = { feature: "coach", userId, requestedModel: model, startedAt: Date.now() } as const;
      const late = new AbortController();
      const first = setTimeout(() => late.abort(), FIRST_TEXT_MS), whole = setTimeout(() => late.abort(), WHOLE_REPLY_MS);
      let started = false, error: unknown;
      const facts: { usage?: { inputTokens?: number; outputTokens?: number }; finishReason?: string; usedModel?: string } = {};
      try {
        const result = streamText({
          model, system: coachPrompt(lesson, level), messages,
          abortSignal: AbortSignal.any([signal, late.signal]),
          temperature: 0.4, reasoning: "none", maxOutputTokens: 250, maxRetries: 0,
          // A sentence at a time, so cleanReply sees whole links.
          experimental_transform: smoothStream({ delayInMs: null, chunking: /[^.!?\n]*(?:[.!?]+(?=\s)|\n)\s*/ }),
          // The default handler would log the whole error, with the messages in it.
          onError: () => {},
        });
        for await (const part of result.stream) {
          if (part.type === "text-delta" && (started || part.text.trim())) {
            if (!started) {
              started = true;
              clearTimeout(first);
              info({ kind: "coach", level, usage, prepared: false });
              if (early) send(tryFirst(""));
            }
            send(cleanReply(part.text));
          } else if (part.type === "error") error ??= part.error;
          else if (part.type === "finish-step") Object.assign(facts, { usage: part.usage, finishReason: part.finishReason, usedModel: answeredBy(part.response.modelId, part.providerMetadata) });
        }
      } catch (e) {
        error ??= e;
      } finally {
        clearTimeout(first);
        clearTimeout(whole);
      }
      const tooLate = late.signal.aborted && !facts.finishReason;
      if (tooLate) error ??= Object.assign(new Error(), { name: "Timeout" });
      const left = signal.aborted && !facts.finishReason;
      if (error && !left) logAiError("[coach]", error);
      logAiRequest({ ...call, ...facts, ...(left ? {} : { error }), status: left ? "aborted" : error ? "error" : started ? "ok" : "unusable" });
      return !started ? "nothing" : error && !left ? "stopped" : "done";
    }
  });
}
