import { connection } from "next/server";
import { errorResponse, extendSession, headers } from "@/lib/assessment/session";

// Adds more time to a running test (WCAG 2.2.1: a time limit the learner can extend).
export async function POST(_req: Request, ctx: RouteContext<"/api/assessment/session/[id]/extend">) {
  await connection();
  const { id } = await ctx.params;
  try {
    return Response.json(await extendSession(id), { headers });
  } catch (e) {
    return errorResponse(e, "extend");
  }
}
