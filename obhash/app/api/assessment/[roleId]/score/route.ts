import { connection } from "next/server";
import { z } from "zod";
import { fullQuestions } from "@/lib/assessment/server";
import { scoreAssessment } from "@/lib/scoring";

// Scores a finished test on the server, where the answer keys are. The browser keeps the result, as before.

const bodySchema = z.object({
  form: z.enum(["A", "B"]),
  answers: z.record(z.string().max(80), z.union([z.string().max(20_000), z.number().int()])),
  /** The questions the learner was shown. Questions written after the test ended don't count against them. */
  shown: z.array(z.string().max(80)).max(200),
  integrity: z.object({ tabSwitches: z.number().int().min(0), pastes: z.number().int().min(0), webcam: z.enum(["passed", "not used"]) }),
});

const headers = { "cache-control": "private, no-store" };

export async function POST(req: Request, ctx: RouteContext<"/api/assessment/[roleId]/score">) {
  await connection();
  const roleId = (await ctx.params).roleId.slice(0, 120);
  const raw = await req.text();
  if (raw.length > 400_000) return Response.json({ error: "Too large." }, { status: 413, headers });
  let parsed;
  try { parsed = bodySchema.safeParse(JSON.parse(raw)); } catch { parsed = null; }
  if (!parsed?.success) return Response.json({ error: "Invalid request." }, { status: 400, headers });
  try {
    const questions = (await fullQuestions(roleId))[parsed.data.form];
    if (!questions.length) return Response.json({ error: "This role has no test." }, { status: 404, headers });
    const shown = new Set(parsed.data.shown);
    const scored = questions.filter((q) => shown.has(q.id));
    if (!scored.length) return Response.json({ error: "Those questions are not part of this test." }, { status: 400, headers });
    const result = scoreAssessment(parsed.data.form, scored, parsed.data.answers, parsed.data.integrity);
    return Response.json(result, { headers });
  } catch (e) {
    console.error("[assessment] score", (e as Error).name, (e as { code?: string }).code ?? "");
    return Response.json({ error: "We couldn't score your test. Try again." }, { status: 503, headers });
  }
}
