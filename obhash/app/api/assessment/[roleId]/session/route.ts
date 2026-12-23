import { connection } from "next/server";
import { z } from "zod";
import { errorResponse, fail, headers, openSession } from "@/lib/assessment/session";
import { readJson } from "@/lib/request";

// Starts or resumes the learner's sitting of a role's test. The server holds the clock and the questions.
export const maxDuration = 60;

const bodySchema = z.object({ form: z.enum(["A", "B"]) });

export async function POST(req: Request, ctx: RouteContext<"/api/assessment/[roleId]/session">) {
  await connection();
  const roleId = (await ctx.params).roleId.slice(0, 120);
  const parsed = bodySchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(400, "Invalid request.");
  try {
    return Response.json(await openSession(roleId, parsed.data.form, req), { headers });
  } catch (e) {
    return errorResponse(e, "session");
  }
}
