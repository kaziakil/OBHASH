import { connection } from "next/server";
import { auth } from "@/lib/auth/server";
import { continueInBackground } from "@/lib/assessment/background";
import { publicAssessment } from "@/lib/assessment/server";
import { db } from "@/lib/prisma";
import { hasStaticTest } from "@/lib/roles/shared";

// A role's test as far as it is written (no answers). The test page asks every few seconds while questions are
// still being written; if the writer has stopped (its server died), a signed-in learner's check starts it again.
export const maxDuration = 60; // RUN_SECONDS + 10; Next needs a plain number here

const headers = { "cache-control": "private, no-store" };

export async function GET(req: Request, ctx: RouteContext<"/api/assessment/[roleId]">) {
  await connection();
  const roleId = (await ctx.params).roleId.slice(0, 120);
  const form = new URL(req.url).searchParams.get("form") ?? "A";
  if (form !== "A" && form !== "B") return Response.json({ error: "Unknown form." }, { status: 400, headers });
  try {
    const session = (await auth.getSession()).data;
    // The re-assessment is only sent once the learner has a saved baseline for this role.
    if (form === "B" && !hasStaticTest(roleId)) {
      const userId = session?.user?.id;
      const baseline = userId ? await db().testResult.findFirst({ where: { roleId, form: "A", learner: { authUserId: userId } }, select: { id: true } }) : null;
      if (!baseline) return Response.json({ error: "Take the baseline test first." }, { status: 403, headers });
    }
    const set = await publicAssessment(roleId, form);
    if (!set) return Response.json({ error: "This role has no test." }, { status: 404, headers });
    const { leaseFree, retryable, ...body } = set;
    const stalled = (body.status === "generating" && leaseFree) || retryable;
    const signedIn = stalled && !!session?.user;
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
