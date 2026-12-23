import { z } from "zod";
import { requireLearner } from "@/lib/profile/access";
import { perMinute, readJson } from "@/lib/request";
import { shareReport, stopSharing } from "@/lib/uplift/share";

const headers = { "cache-control": "private, no-store" };
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers });
const roleSchema = z.string().min(1).max(120);
const bodySchema = z.object({ name: z.enum(["initial", "none"]) });
const limited = perMinute(20);

const failed = (e: unknown, error: string) => {
  console.error("[uplift share]", (e as Error).name, (e as { code?: string }).code ?? "");
  return reply({ error }, 503);
};

// Turns the public link of the learner's own report on (PUT) and off (DELETE).
export async function PUT(req: Request, ctx: RouteContext<"/api/uplift/[roleId]/share">) {
  const who = await requireLearner();
  if (who instanceof Response) return who;
  if (limited(who.userId)) return reply({ error: "Too many changes. Wait a minute and try again." }, 429);
  const roleId = roleSchema.safeParse((await ctx.params).roleId);
  const body = bodySchema.safeParse(await readJson(req, 1_000));
  if (!roleId.success || !body.success) return reply({ error: "Invalid request." }, 400);
  try {
    const r = await shareReport(who.userId, roleId.data, body.data.name);
    if (r === "none") return reply({ error: "There is no report for this role yet." }, 404);
    return "problem" in r ? reply({ error: r.problem }, 409) : reply(r);
  } catch (e) {
    return failed(e, "We couldn't save this. Try again.");
  }
}

// Never limited: a learner must always be able to stop sharing.
export async function DELETE(_req: Request, ctx: RouteContext<"/api/uplift/[roleId]/share">) {
  const who = await requireLearner();
  if (who instanceof Response) return who;
  const roleId = roleSchema.safeParse((await ctx.params).roleId);
  if (!roleId.success) return reply({ error: "Invalid request." }, 400);
  try {
    await stopSharing(who.userId, roleId.data);
    return reply({ ok: true });
  } catch (e) {
    return failed(e, "We couldn't turn sharing off. Try again.");
  }
}
