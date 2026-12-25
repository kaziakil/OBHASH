import { connection } from "next/server";
import { headers } from "@/lib/assessment/session";
import { interviewError, readInterview } from "@/lib/interview/session";
import { requireLearner } from "@/lib/profile/access";

/** One interview of this learner, to go on with it. Answers, quotes and tips are missing if the learner deleted them. */
export async function GET(_req: Request, ctx: RouteContext<"/api/interview/[id]">) {
  await connection();
  const who = await requireLearner();
  if (who instanceof Response) return who;
  try {
    return Response.json(await readInterview(who, (await ctx.params).id), { headers });
  } catch (e) {
    return interviewError(e);
  }
}
