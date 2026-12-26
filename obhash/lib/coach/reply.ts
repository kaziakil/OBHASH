import "server-only";
import { createUIMessageStream, createUIMessageStreamResponse, streamText, type ModelMessage } from "ai";
import { answeredBy } from "@/lib/assessment/generate";
import { logAiError } from "@/lib/ai/log";
import { NEMOTRON, pickModel } from "@/lib/ai/rate-limit";
import { logAiRequest } from "@/lib/ai/request-log";
import { cleanReply, coachPrompt, preparedReply, tryFirst, type NoReply } from "@/lib/coach/prompt";
import { giveBack, type CoachLesson, type Turn } from "@/lib/coach/server";
import { fullSentences, leakedSolution, usesExample, withoutPoints, withoutResults } from "@/lib/coach/solution";
import type { CoachMessage, CoachMessageInfo } from "@/lib/coach/message";

// Only Nemotron. Flint thinks before it writes: in our tests it gave no text within 15 seconds, so when Nemotron is busy
// or fails, a prepared step at once helps more.
const MODELS = [NEMOTRON] as const;
const SLOT_WAIT_MS = 3_000;
/** Without any text by then, or without the whole reply, the learner gets the prepared step */
const FIRST_TEXT_MS = 10_000;
const WHOLE_REPLY_MS = 20_000;
/** Judging an answer needs the last question and the answer. With older ones the model repeats itself, and calls a corrected answer wrong. */
const JUDGED = 3;

type Send = (text: string) => void;

function respond(run: (send: Send, info: (i: CoachMessageInfo) => void) => Promise<void>): Response {
  return createUIMessageStreamResponse({
    headers: { "cache-control": "private, no-store" },
    stream: createUIMessageStream<CoachMessage>({
      onError: (e) => { logAiError("[coach]", e); return "stopped"; },
      execute: ({ writer }) => run(
        (delta) => {
          writer.write({ type: "text-start", id: "reply" });
          writer.write({ type: "text-delta", id: "reply", delta });
          writer.write({ type: "text-end", id: "reply" });
        },
        (messageMetadata) => writer.write({ type: "message-metadata", messageMetadata }),
      ),
    }),
  });
}

/** A fixed reply for someone who may be in danger or asks for something harmful. No AI, no count. */
export const safeReply = (text: string) => respond(async (send, info) => { info({ kind: "safe" }); send(text); });

/**
 * Sends the AI's reply, or the prepared step when AI is off, busy, fails or gives the solution away. The reply is short, so it
 * is read whole before it is sent: text that is already on the page can't be taken back.
 */
export function coachReply(lesson: CoachLesson, turn: Turn, messages: ModelMessage[], userId: string, signal: AbortSignal): Response {
  const { level, usage, useAi, early } = turn;
  return respond(async (send, info) => {
    const model = useAi && !signal.aborted ? await pickModel(MODELS, SLOT_WAIT_MS) : null;
    if (signal.aborted) { // the learner left during the wait: no AI call, so it does not count
      if (useAi) await giveBack(turn);
      return;
    }
    const answer: { text: string } | NoReply = model ? await fromAi(model) : useAi ? "busy" : "off";
    if (signal.aborted) return;
    const prepared = typeof answer === "string";
    const text = prepared ? preparedReply(lesson, level, answer) : answer.text;
    info({ kind: "coach", level, usage, prepared });
    send(early ? tryFirst(text) : text);
    // No AI reply came, so it does not count. A refused one did come: giving that back would make trying for the solution free.
    if (answer === "busy") info({ kind: "coach", level, usage: await giveBack(turn), prepared });

    async function fromAi(model: string): Promise<{ text: string } | "busy" | "refused"> {
      const call = { feature: "coach", userId, requestedModel: model, startedAt: Date.now() } as const;
      const late = new AbortController();
      const first = setTimeout(() => late.abort(), FIRST_TEXT_MS), whole = setTimeout(() => late.abort(), WHOLE_REPLY_MS);
      let raw = "", error: unknown;
      const facts: { usage?: { inputTokens?: number; outputTokens?: number }; finishReason?: string; usedModel?: string } = {};
      try {
        const result = streamText({
          model, system: coachPrompt(lesson, level),
          // An explanation from the lesson's example leaves the chat out too: it holds the task's data (see coachPrompt).
          messages: level === "explain" && lesson.example ? messages.slice(-1) : level === "question" ? messages.slice(-JUDGED) : messages,
          abortSignal: AbortSignal.any([signal, late.signal]),
          temperature: 0.4, reasoning: "none", maxOutputTokens: 1500, maxRetries: 0,
          // The default handler would log the whole error, with the messages in it.
          onError: () => {},
        });
        for await (const part of result.stream) {
          if (part.type === "text-delta") {
            raw += part.text;
            if (raw.trim()) clearTimeout(first);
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
      const said = cleanReply(facts.finishReason === "length" ? fullSentences(raw) : raw.trim());
      // The learner's own words count as known: saying their right result back to them gives nothing away.
      const known = [lesson.title, lesson.practice, lesson.steps.question, lesson.steps.hint, lesson.example?.text ?? "", ...messages.flatMap((m) => (m.role === "user" && typeof m.content === "string" ? [m.content] : []))];
      const counted = level === "explain" ? said : withoutResults(said, known, level === "question");
      // When the whole reply gives a point away, the opening question sends them back to the task instead.
      const text = counted && level === "question" ? withoutPoints(counted, lesson.checklist, known) ?? `There is more to find. Read the task once more, then think about this: ${lesson.steps.question}` : counted;
      // An explanation without the example's data is only general talk: the example itself helps more.
      const general = level === "explain" && !!lesson.example && !usesExample(said, lesson.example.text);
      const refused = !error && !!said && (!text || leakedSolution(text, lesson.solution, known) !== null);
      logAiRequest({ ...call, ...facts, ...(left ? {} : { error }), status: left ? "aborted" : error ? "error" : text && !refused && !general ? "ok" : "unusable" });
      return refused ? "refused" : error || !text || general ? "busy" : { text };
    }
  });
}
