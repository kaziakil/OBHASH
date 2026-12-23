import type { ModelMessage } from "ai";
import { connection } from "next/server";
import { z } from "zod";
import { textForAi } from "@/lib/ai/clean-text";
import { concernIn, HIDDEN_MESSAGE, SAFE_REPLY } from "@/lib/ai/safety";
import { hasOpenTest } from "@/lib/assessment/session";
import { ASKS, MAX_MESSAGES, MAX_TEXT } from "@/lib/coach/level";
import { coachReply, safeReply } from "@/lib/coach/reply";
import { coachLesson, coachTask, takeTurn } from "@/lib/coach/server";
import { reply } from "@/lib/path/respond";
import { requireLearner } from "@/lib/profile/access";
import { perMinute } from "@/lib/request";

export const maxDuration = 30;

const MAX_BODY = 40_000;
const LOCKED = "You have a test open. The coach comes back when you submit it.";
const NO_LESSON = "This practice task is not available. Choose another one.";
const DOWN = "We couldn't reach the coach. Try again.";

const lessonId = z.string().min(1).max(64);
// The browser sends its own chat. The level and the counts never come from it.
const bodySchema = z.object({
  lessonId,
  ask: z.enum(ASKS),
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().trim().min(1).max(MAX_TEXT) })).min(1).max(MAX_MESSAGES)
    .refine((m) => m.at(-1)?.role === "user", "The last message must be the learner's"),
});

const tooMany = perMinute(10);

/** Database errors can quote saved values, so only their type is logged. */
function down(e: unknown) {
  console.error("[coach]", (e as Error).name, (e as { code?: string }).code ?? "");
  return reply({ error: DOWN }, 503);
}

/** A practice task, its first question, and how much help this learner used on it */
export async function GET(req: Request) {
  await connection();
  const who = await requireLearner();
  if (who instanceof Response) return who;
  const id = lessonId.safeParse(new URL(req.url).searchParams.get("lesson"));
  if (!id.success) return reply({ error: NO_LESSON }, 404);
  try {
    if (await hasOpenTest(who.userId)) return reply({ error: LOCKED }, 403);
    const lesson = await coachLesson(id.data);
    return lesson ? reply(await coachTask(who.userId, lesson)) : reply({ error: NO_LESSON }, 404);
  } catch (e) {
    return down(e);
  }
}

/** One coach reply, streamed */
export async function POST(req: Request) {
  await connection();
  const who = await requireLearner();
  if (who instanceof Response) return who;
  const raw = await req.text().catch(() => "");
  if (raw.length > MAX_BODY) return reply({ error: "Your message is too long. Make it shorter." }, 413);
  let json: unknown;
  try { json = JSON.parse(raw); } catch { return reply({ error: "Invalid request." }, 400); }
  const body = bodySchema.safeParse(json);
  if (!body.success) return reply({ error: "Invalid request." }, 400);
  const { ask, messages } = body.data;
  const newest = messages[messages.length - 1].text;

  // Before every other check: someone in danger must always get this. It holds no help with a test, and nothing is sent to an AI or saved.
  const concern = concernIn(newest);
  if (concern) return safeReply(SAFE_REPLY[concern]);
  if (tooMany(who.userId)) return reply({ error: "Too many messages. Wait a minute and try again." }, 429);

  try {
    // Decided here and not only on the page. If this check fails, there is no reply.
    if (await hasOpenTest(who.userId)) return reply({ error: LOCKED }, 403);
    const lesson = await coachLesson(body.data.lessonId);
    if (!lesson) return reply({ error: NO_LESSON }, 404);
    const turn = await takeTurn(who.userId, lesson.id, ask, newest);
    if (!turn) return reply({ error: "Save your profile first, then come back to the coach." }, 403);

    const clean = messages.map((m): ModelMessage => {
      const c = m.role === "user" ? concernIn(m.text) : null;
      return { role: m.role, content: c ? HIDDEN_MESSAGE[c] : textForAi(m.text, who.names) };
    });
    // Models expect the learner to speak first; the opening question is in the instructions.
    return coachReply(lesson, turn, clean.slice(clean.findIndex((m) => m.role === "user")), who.userId, req.signal);
  } catch (e) {
    return down(e);
  }
}
