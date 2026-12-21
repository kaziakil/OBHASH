import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { after } from "next/server";
import { generate, prepState } from "@/lib/assessment/generate";
import { nextBatch } from "@/lib/assessment/plan";

// Keeps a role's question writing going on the server until both forms are full, whether or not anyone still has the
// page open. A run lasts as long as one function may (after() ends with it), so when time runs out with batches left,
// the run calls /api/assessment/[roleId]/continue on this same site, which starts a fresh run. Those calls are signed
// so nobody else can start AI work. A learner's page checking for questions also restarts a stalled run.

/** Seconds a run may use; the routes that start runs set maxDuration a little above this */
export const RUN_SECONDS = 50;

const secret = () => process.env.ASSESSMENT_JOB_SECRET || process.env.NEON_AUTH_COOKIE_SECRET || "";

export const sign = (roleId: string) => createHmac("sha256", secret()).update(`assessment:${roleId}`).digest("hex");

export function verify(roleId: string, signature: string | null): boolean {
  if (!secret() || !signature) return false;
  const a = Buffer.from(sign(roleId)), b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** The address this request came in on, so the hand-over reaches the same deployment (not production from a preview or dev) */
function origin(req: Request): string {
  return new URL(req.url).origin;
}

/** Runs after the response is sent: writes batches for this function's lifetime, then hands over if work is left. */
export function continueInBackground(roleId: string, req: Request, budgetMs = (RUN_SECONDS - 5) * 1000) {
  const base = origin(req);
  after(async () => {
    // Someone else holds the lease: they hand over when they finish, so don't start a second chain.
    if (!(await generate(roleId, { budgetMs }))) return;
    const { status, questions } = await prepState(roleId).catch(() => ({ status: "failed" as const, questions: { A: 0, B: 0 } }));
    if (status !== "generating" || !nextBatch(questions)) return;
    // The relay only has to start; it answers at once and does the work in its own after().
    await fetch(`${base}/api/assessment/${encodeURIComponent(roleId)}/continue`, {
      method: "POST",
      headers: { "x-assessment-signature": sign(roleId) },
    }).catch((e) => console.error("[assessment] hand-over failed:", (e as Error).message));
  });
}
