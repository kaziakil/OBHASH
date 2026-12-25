import { connection } from "next/server";
import { headers } from "@/lib/assessment/session";
import { answerInterview, answerSchema, deleteSavedAnswers, interviewError } from "@/lib/interview/session";
import { requireLearner } from "@/lib/profile/access";
import { perMinute, readJson } from "@/lib/request";
import { concernIn, SAFE_REPLY } from "@/lib/ai/safety";
import type { InterviewAnswerResult } from "@/store/types";

export const maxDuration = 45;

const tooMany = perMinute(10);

/** Marks one answer. The answer is saved with its feedback, except a serious message. */
export async function POST(req: Request, ctx: RouteContext<"/api/interview/[id]/answer">) {
  await connection();
  const who = await requireLearner();
  if (who instanceof Response) return who;
  const body = answerSchema.safeParse(await readJson(req, 10_000));
  if (!body.success) return Response.json({ error: "Invalid request." }, { status: 400, headers });
  // Before every other check, also during a test: someone in danger must always get this. Never sent to an AI company, scored or saved.
  const concern = concernIn(body.data.answer);
  if (concern) return Response.json({ n: body.data.n, concern: true, reply: SAFE_REPLY[concern] } satisfies InterviewAnswerResult, { headers });
  if (tooMany(who.userId)) return Response.json({ error: "Too many tries. Wait a minute and try again." }, { status: 429, headers: { ...headers, "retry-after": "60" } });
  try {
    return Response.json(await answerInterview(who, (await ctx.params).id, body.data), { headers });
  } catch (e) {
    return interviewError(e);
  }
}

/** Deletes the answers and feedback saved in this learner's interview. The scores stay. */
export async function DELETE(_req: Request, ctx: RouteContext<"/api/interview/[id]/answer">) {
  await connection();
  const who = await requireLearner();
  if (who instanceof Response) return who;
  try {
    await deleteSavedAnswers(who, (await ctx.params).id);
    return Response.json({ ok: true }, { headers });
  } catch (e) {
    return interviewError(e);
  }
}
