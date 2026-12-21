import { connection } from "next/server";
import { errorResponse, fail, headers, questionAt } from "@/lib/assessment/session";

// One question of the sitting. Only questions the learner has reached are ever sent.
export const maxDuration = 60;

export async function GET(req: Request, ctx: RouteContext<"/api/assessment/session/[id]/question/[n]">) {
  await connection();
  const { id, n: raw } = await ctx.params;
  if (!/^\d{1,3}$/.test(raw)) return fail(400, "Invalid request.");
  try {
    const r = await questionAt(id, Number(raw), req);
    if (r.waiting) return Response.json({ waiting: true, ...r.state }, { status: 202, headers });
    return Response.json({ ...r.served, ...r.state }, { headers });
  } catch (e) {
    return errorResponse(e, "question");
  }
}
