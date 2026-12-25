// What part of a chat goes with each request. Used by the chat, so a long chat still fits, and again by the server.
import { concernIn, HIDDEN_MESSAGE, type Concern } from "../ai/safety.ts";

export const MAX_MESSAGES = 12; // recent turns are enough; older ones cost tokens on every request
export const MAX_TEXT = 2_000;

type Part = { type: string; text?: unknown };
type Message = { role: string; parts: Part[] };

export const textOf = (m: Message | undefined) => (m?.parts ?? []).map((p) => (p.type === "text" && typeof p.text === "string" ? p.text : "")).join(" ");

const SCAN = 100_000;
/** The safety check for a message of any length. Of a huge one it reads the first and last 100,000 characters: all of it could keep the server busy for seconds. */
export const concernInLong = (text: string): Concern | null =>
  concernIn(text.length > 2 * SCAN ? `${text.slice(0, SCAN)} ${text.slice(-SCAN)}` : text);

const isEmpty = (m: Message) => m.role === "assistant" && !m.parts.some((p) => p.type.startsWith("tool-") || (p.type === "text" && typeof p.text === "string" && p.text.trim()));

/** Leaves out earlier questions that got no reply, and the empty replies: the model answered the old question instead of the new one.
 *  One about self-harm stays, so that the next reply can still be kind about it. */
export function withoutUnanswered<M extends Message>(messages: M[]): M[] {
  const said = messages.filter((m, i) => i === messages.length - 1 || !isEmpty(m));
  return said.filter((m, i) => m.role !== "user" || said[i + 1]?.role !== "user" || concernInLong(textOf(m)) !== null);
}

/** The recent messages, with long older ones cut short. An older message about self-harm or the like is replaced, so it never goes to an AI.
 *  A new question stays whole: the safety check must read all of it, and the server refuses one that is too long. */
export function recentHistory<M extends Message>(messages: M[]): M[] {
  return withoutUnanswered(messages).slice(-MAX_MESSAGES).map((m, i, all) => {
    if (m.role === "user") {
      if (i === all.length - 1) return m;
      const concern = concernInLong(textOf(m)); // before the cut, which could remove the words it looks for
      if (concern) return { ...m, parts: [{ type: "text", text: HIDDEN_MESSAGE[concern] }] };
    }
    return { ...m, parts: m.parts.map((p) => (p.type === "text" && typeof p.text === "string" && p.text.length > MAX_TEXT ? { ...p, text: p.text.slice(0, MAX_TEXT) } : p)) };
  });
}
