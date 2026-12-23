import type { UIMessage } from "ai";
import type { Ask } from "@/lib/coach/level";
import type { AssistLevel, CoachUsage } from "@/store/types";

/** What travels with a message: what the learner asked for, or what the server decided to send */
export type CoachMessageInfo =
  | { kind: "ask"; ask: Ask }
  | { kind: "coach"; level: AssistLevel; usage: CoachUsage; /** written in advance, not by AI */ prepared: boolean }
  | { kind: "safe" };

export type CoachMessage = UIMessage<CoachMessageInfo>;

export const textOf = (m: CoachMessage): string => m.parts.map((p) => (p.type === "text" ? p.text : "")).join("");
