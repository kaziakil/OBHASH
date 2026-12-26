import { z } from "zod";
import { adminReply, adminRoute } from "@/lib/admin/access";
import { deleteLearner, logView, readLearner } from "@/lib/admin/learners";
import { reasonSchema } from "@/lib/admin/shared";
import { readJson } from "@/lib/request";

// One learner. Opening it is written to the log (logView). A wrong id gets the same 404 as an unknown one.
const idSchema = z.uuid();
const deleteSchema = z.object({ reason: reasonSchema });

export const GET = (req: Request, ctx: RouteContext<"/api/admin/learners/[id]">) => adminRoute(req, async (admin) => {
  const { id } = await ctx.params;
  if (!idSchema.safeParse(id).success) return adminReply({ error: "No learner with this id." }, 404);
  const learner = await readLearner(id);
  if (!learner) return adminReply({ error: "No learner with this id." }, 404);
  await logView(admin, id);
  return adminReply(learner);
});

// Deletes the learner's data, as the learner's own delete does. The sign-in account and contact messages stay.
export const DELETE = (req: Request, ctx: RouteContext<"/api/admin/learners/[id]">) => adminRoute(req, async (admin) => {
  const { id } = await ctx.params;
  if (!idSchema.safeParse(id).success) return adminReply({ error: "No learner with this id." }, 404);
  if (!req.headers.get("content-type")?.startsWith("application/json")) return adminReply({ error: "Invalid request." }, 415);
  const body = deleteSchema.safeParse(await readJson(req, 2_000));
  if (!body.success) return adminReply({ error: "Give a reason of 3 to 300 characters." }, 400);
  const done = await deleteLearner(admin, id, body.data.reason);
  if (done === "missing") return adminReply({ error: "No learner with this id." }, 404);
  if (done === "storage") return adminReply({ error: "We couldn't delete the CV files. Try again. Nothing else was deleted." }, 502);
  return adminReply({ ok: true });
});
