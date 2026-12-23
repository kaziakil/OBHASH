import { connection } from "next/server";
import { auth } from "@/lib/auth/server";
import { continueInBackground } from "@/lib/assessment/background";
import { testInfo } from "@/lib/assessment/server";
import { perMinute } from "@/lib/request";

// How far a role's test is written: counts only. Questions are handed out one at a time by /api/assessment/session.
// If the writer has stopped (its server died), a signed-in learner's check starts it again.
export const maxDuration = 60; // RUN_SECONDS + 10; Next needs a plain number here

const headers = { "cache-control": "private, no-store" };
/** Over the limit the check is still answered, but it starts no AI work */
const limited = perMinute(10);

export async function GET(req: Request, ctx: RouteContext<"/api/assessment/[roleId]">) {
  await connection();
  const roleId = (await ctx.params).roleId.slice(0, 120);
  try {
    const user = (await auth.getSession()).data?.user;
    if (!user) return Response.json({ error: "Sign in first." }, { status: 401, headers });
    const info = await testInfo(roleId);
    if (!info) return Response.json({ error: "This role has no test." }, { status: 404, headers });
    const { leaseFree, retryable, ...body } = info;
    if (((body.status === "generating" && leaseFree) || retryable) && !limited(user.id)) {
      continueInBackground(roleId, req);
      // A failed role is being tried again: say so, or the page stops asking and never sees the new questions.
      if (retryable) body.status = "generating";
    }
    return Response.json(body, { headers });
  } catch (e) {
    console.error("[assessment]", (e as Error).name, (e as { code?: string }).code ?? "");
    return Response.json({ error: "The test is not available right now." }, { status: 503, headers });
  }
}
