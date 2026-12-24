import { connection } from "next/server";
import { continueInBackground } from "@/lib/assessment/background";
import { mayStartRole, NEW_ROLES_MESSAGE } from "@/lib/assessment/limit";
import { testInfo } from "@/lib/assessment/server";
import { errorResponse, fail, headers, learnerId } from "@/lib/assessment/session";
import { perMinute } from "@/lib/request";

// How far a role's test is written: counts only. Questions are handed out one at a time by /api/assessment/session.
// If the writer has stopped (its server died), a signed-in learner's check starts it again.
export const maxDuration = 60; // RUN_SECONDS + 10; Next needs a plain number here

/** Over the limit the check is still answered, but it starts no AI work */
const limited = perMinute(10);

export async function GET(req: Request, ctx: RouteContext<"/api/assessment/[roleId]">) {
  await connection();
  const roleId = (await ctx.params).roleId.slice(0, 120);
  try {
    const learner = await learnerId();
    const info = await testInfo(roleId);
    if (!info) return Response.json({ error: "This role has no test." }, { status: 404, headers });
    const { leaseFree, retryable, started, checkDue, ...body } = info;
    if (!started && !(await mayStartRole(learner.learnerId, roleId))) return fail(429, NEW_ROLES_MESSAGE);
    if ((((body.status === "generating" || checkDue) && leaseFree) || retryable) && !limited(learner.userId)) {
      continueInBackground(roleId, req);
      // A failed role is being tried again: say so, or the page stops asking and never sees the new questions.
      if (retryable) body.status = "generating";
    }
    return Response.json(body, { headers });
  } catch (e) {
    return errorResponse(e, "status");
  }
}
