import { connection } from "next/server";
import { z } from "zod";
import { reportQuestion } from "@/lib/assessment/report";
import { errorResponse, fail, headers } from "@/lib/assessment/session";
import { readJson } from "@/lib/request";

// "Report this question" in a test. The answer is always the same, so it says nothing about the question.
export const maxDuration = 60; // the new AI check runs after the response

const bodySchema = z.object({ n: z.number().int().min(0).max(999) });

export async function POST(req: Request, ctx: RouteContext<"/api/assessment/session/[id]/report">) {
  await connection();
  const { id } = await ctx.params;
  const parsed = bodySchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(400, "Invalid request.");
  try {
    await reportQuestion(id, parsed.data.n, req);
    return Response.json({ ok: true }, { headers });
  } catch (e) {
    return errorResponse(e, "report");
  }
}
