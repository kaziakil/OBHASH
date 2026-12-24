import { connection } from "next/server";
import { continueInBackground, RUN_SECONDS } from "@/lib/assessment/background";
import { generate } from "@/lib/assessment/generate";
import { mayStartRole, NEW_ROLES_MESSAGE } from "@/lib/assessment/limit";
import { testInfo } from "@/lib/assessment/server";
import { errorResponse, fail, headers, learnerId } from "@/lib/assessment/session";
import { perMinute } from "@/lib/request";

// Called from the dashboard after onboarding, for the learner's target role. Writes the first few questions now
// (if the role has none yet) and leaves the rest to the server in the background, so it carries on when the tab closes.
export const maxDuration = 60; // RUN_SECONDS + 10; Next needs a plain number here

const limited = perMinute(10);

export async function POST(req: Request, ctx: RouteContext<"/api/assessment/[roleId]/prepare">) {
  await connection();
  const roleId = (await ctx.params).roleId.slice(0, 120);
  try {
    const learner = await learnerId(); // also says no to a closed account
    if (limited(learner.userId)) return fail(429, "Too many tries. Wait a minute and try again.");
    const set = await testInfo(roleId);
    if (!set) return Response.json({ error: "This role has no test." }, { status: 404, headers });
    if (!set.started && !(await mayStartRole(learner.learnerId, roleId))) return fail(429, NEW_ROLES_MESSAGE);
    if ((set.status === "ready" && !set.checkDue) || (set.status === "failed" && !set.retryable)) return Response.json({ status: set.status, questions: set.written.A }, { headers });
    const started = Date.now();
    // First batch now, so the learner can start; skipped when another request is already writing.
    if (!set.written.A) await generate(roleId, { maxBatches: 1, budgetMs: 40_000 });
    continueInBackground(roleId, req, Math.max(5_000, (RUN_SECONDS - 5) * 1000 - (Date.now() - started)));
    const after = await testInfo(roleId);
    return Response.json({ status: after?.status ?? "generating", questions: after?.written.A ?? 0 }, { headers });
  } catch (e) {
    return errorResponse(e, "prepare");
  }
}
