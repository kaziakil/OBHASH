import { connection } from "next/server";
import { auth } from "@/lib/auth/server";
import { continueInBackground, RUN_SECONDS } from "@/lib/assessment/background";
import { generate } from "@/lib/assessment/generate";
import { testInfo } from "@/lib/assessment/server";
import { isClosed } from "@/lib/profile/server";
import { perMinute } from "@/lib/request";

// Called from the dashboard after onboarding, for the learner's target role. Writes the first few questions now
// (if the role has none yet) and leaves the rest to the server in the background, so it carries on when the tab closes.
export const maxDuration = 60; // RUN_SECONDS + 10; Next needs a plain number here

const headers = { "cache-control": "private, no-store" };
const limited = perMinute(10);

export async function POST(req: Request, ctx: RouteContext<"/api/assessment/[roleId]/prepare">) {
  await connection();
  const roleId = (await ctx.params).roleId.slice(0, 120);
  try {
    const user = (await auth.getSession()).data?.user;
    if (!user) return Response.json({ error: "Sign in first." }, { status: 401, headers });
    if (await isClosed(user.id)) return Response.json({ error: "This account is closed." }, { status: 403, headers });
    if (limited(user.id)) return Response.json({ error: "Too many tries. Wait a minute and try again." }, { status: 429, headers });
    const set = await testInfo(roleId);
    if (!set) return Response.json({ error: "This role has no test." }, { status: 404, headers });
    if (set.status === "ready" || (set.status === "failed" && !set.retryable)) return Response.json({ status: set.status, questions: set.written.A }, { headers });
    const started = Date.now();
    // First batch now, so the learner can start; skipped when another request is already writing.
    if (!set.written.A) await generate(roleId, { maxBatches: 1, budgetMs: 40_000 });
    continueInBackground(roleId, req, Math.max(5_000, (RUN_SECONDS - 5) * 1000 - (Date.now() - started)));
    const after = await testInfo(roleId);
    return Response.json({ status: after?.status ?? "generating", questions: after?.written.A ?? 0 }, { headers });
  } catch (e) {
    console.error("[assessment]", (e as Error).name, (e as { code?: string }).code ?? "");
    return Response.json({ error: "We couldn't start your test. Try again." }, { status: 503, headers });
  }
}
