import { connection } from "next/server";
import { z } from "zod";
import { errorResponse, fail, headers, saveAnswer } from "@/lib/assessment/session";

// Stores one answer (null skips) and unlocks the next question.
const bodySchema = z.object({
  n: z.number().int().min(0).max(999),
  answer: z.union([z.string().max(20_000), z.number().int(), z.null()]),
});

export async function PUT(req: Request, ctx: RouteContext<"/api/assessment/session/[id]/answer">) {
  await connection();
  const { id } = await ctx.params;
  const raw = await req.text();
  if (raw.length > 100_000) return fail(413, "Too large.");
  let parsed;
  try { parsed = bodySchema.safeParse(JSON.parse(raw)); } catch { parsed = null; }
  if (!parsed?.success) return fail(400, "Invalid request.");
  try {
    return Response.json(await saveAnswer(id, parsed.data.n, parsed.data.answer), { headers });
  } catch (e) {
    return errorResponse(e, "answer");
  }
}
