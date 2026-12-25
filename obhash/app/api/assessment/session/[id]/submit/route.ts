import { connection } from "next/server";
import { z } from "zod";
import { errorResponse, fail, headers, submitSession } from "@/lib/assessment/session";
import { readJson } from "@/lib/request";

// Ends the sitting: scores the answers stored on the server and saves the result, or answers "waiting" while AI checks written answers.
// Pages opened before the webcam value was dropped still send it; it is left out here.
export const maxDuration = 120; // marking (RUN_MS in lib/assessment/mark.ts), and then the first lessons (lib/path/write.ts)

/** Cut instead of refused: a wrong count must never stop a learner from handing in a test. */
const count = z.number().int().min(0).transform((n) => Math.min(n, 9_999));
const bodySchema = z.object({
  integrity: z.object({ tabSwitches: count, pastes: count }),
});

export async function POST(req: Request, ctx: RouteContext<"/api/assessment/session/[id]/submit">) {
  await connection();
  const { id } = await ctx.params;
  const parsed = bodySchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(400, "Invalid request.");
  try {
    return Response.json(await submitSession(id, parsed.data.integrity, req), { headers });
  } catch (e) {
    return errorResponse(e, "submit");
  }
}
