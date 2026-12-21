import { connection } from "next/server";
import { auth } from "@/lib/auth/server";
import { continueInBackground } from "@/lib/assessment/background";
import { publicAssessment } from "@/lib/assessment/server";

// A role's test as far as it is written (no answers). The test page asks every few seconds while questions are
// still being written; if the writer has stopped (its server died), a signed-in learner's check starts it again.
export const maxDuration = 60; // RUN_SECONDS + 10; Next needs a plain number here

const headers = { "cache-control": "private, no-store" };

export async function GET(req: Request, ctx: RouteContext<"/api/assessment/[roleId]">) {
  await connection();
  const roleId = (await ctx.params).roleId.slice(0, 120);
  try {
    const set = await publicAssessment(roleId);
    if (!set) return Response.json({ error: "This role has no test." }, { status: 404, headers });
    const { leaseFree, retryable, ...body } = set;
    const stalled = (body.status === "generating" && leaseFree) || retryable;
    const signedIn = stalled && !!(await auth.getSession()).data?.user;
    if (stalled && !signedIn) console.warn(`[assessment] ${roleId} needs writing (${body.status}), but the request is not signed in, so it was not started`);
    if (signedIn) {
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
