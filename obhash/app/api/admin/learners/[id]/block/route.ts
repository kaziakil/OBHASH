import { z } from "zod";
import { adminReply, adminRoute } from "@/lib/admin/access";
import { setBlocked } from "@/lib/admin/learners";
import { reasonSchema } from "@/lib/admin/shared";
import { readJson } from "@/lib/request";

// Blocks (blocked: true) or unblocks (false) a learner. The reason is written to the log.
const bodySchema = z.object({ blocked: z.boolean(), reason: reasonSchema });
const idSchema = z.uuid();

export const PUT = (req: Request, ctx: RouteContext<"/api/admin/learners/[id]/block">) => adminRoute(req, async (admin) => {
  const { id } = await ctx.params;
  if (!idSchema.safeParse(id).success) return adminReply({ error: "No learner with this id." }, 404);
  if (!req.headers.get("content-type")?.startsWith("application/json")) return adminReply({ error: "Invalid request." }, 415);
  const body = bodySchema.safeParse(await readJson(req, 2_000));
  if (!body.success) return adminReply({ error: "Give a reason of 3 to 300 characters." }, 400);
  if (!(await setBlocked(admin, id, body.data.blocked, body.data.reason))) return adminReply({ error: "No learner with this id." }, 404);
  return adminReply({ ok: true });
});
