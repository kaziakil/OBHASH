import { z } from "zod";
import { requireLearner } from "@/lib/profile/access";
import { readReport } from "@/lib/uplift/server";

const headers = { "cache-control": "private, no-store" };
const roleSchema = z.string().min(1).max(120);

// The learner's own before-and-after report for a role. It is found by who is signed in, never by a report id.
export async function GET(_req: Request, ctx: RouteContext<"/api/uplift/[roleId]">) {
  const who = await requireLearner();
  if (who instanceof Response) return who;
  const roleId = roleSchema.safeParse((await ctx.params).roleId);
  if (!roleId.success) return Response.json({ error: "Invalid request." }, { status: 400, headers });
  try {
    const report = await readReport(who.userId, roleId.data);
    return report ? Response.json(report, { headers }) : Response.json({ error: "There is no report for this role yet." }, { status: 404, headers });
  } catch (e) {
    console.error("[uplift]", (e as Error).name, (e as { code?: string }).code ?? "");
    return Response.json({ error: "We couldn't load your report. Try again." }, { status: 503, headers });
  }
}
