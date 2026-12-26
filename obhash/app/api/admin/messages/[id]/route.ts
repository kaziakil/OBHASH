import { z } from "zod";
import { adminReply, adminRoute } from "@/lib/admin/access";
import { setHandled } from "@/lib/admin/messages";
import { readJson } from "@/lib/request";

// Marks a contact message answered (handled: true) or waiting again (false).
const bodySchema = z.object({ handled: z.boolean() });
const idSchema = z.uuid();

export const PUT = (req: Request, ctx: RouteContext<"/api/admin/messages/[id]">) => adminRoute(req, async (admin) => {
  const { id } = await ctx.params;
  if (!idSchema.safeParse(id).success) return adminReply({ error: "No message with this id." }, 404);
  if (!req.headers.get("content-type")?.startsWith("application/json")) return adminReply({ error: "Invalid request." }, 415);
  const body = bodySchema.safeParse(await readJson(req, 2_000));
  if (!body.success) return adminReply({ error: "Invalid request." }, 400);
  if (!(await setHandled(admin, id, body.data.handled))) return adminReply({ error: "No message with this id." }, 404);
  return adminReply({ ok: true });
});
