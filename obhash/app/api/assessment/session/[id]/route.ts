import { connection } from "next/server";
import { errorResponse, headers, learnerId, ownSession, stateOf } from "@/lib/assessment/session";

// The sitting's clock and progress, for polling while a question is still being written.
export const maxDuration = 60;

export async function GET(req: Request, ctx: RouteContext<"/api/assessment/session/[id]">) {
  await connection();
  const { id } = await ctx.params;
  try {
    const s = await ownSession(id, (await learnerId()).learnerId);
    return Response.json(await stateOf(s, req), { headers });
  } catch (e) {
    return errorResponse(e, "session state");
  }
}
