import { changeSchema, removeSchema } from "@/lib/portfolio/schema";
import { changeItem, handle, NEWER, NEWER_KEPT, NO_ITEM, removeItem, reply } from "@/lib/portfolio/server";
import { readJson } from "@/lib/request";

// Changes (PUT) or removes (DELETE) one of the signed-in learner's work samples. Another learner's item answers 404.
// When the item has a newer version than the one the learner saw, both answer 409 with that version and leave it as it is.

type Context = RouteContext<"/api/portfolio/[id]">;

export const PUT = (req: Request, ctx: Context) => handle(async (userId) => {
  const body = changeSchema.safeParse(await readJson(req));
  if (!body.success) return reply({ error: body.error.issues[0].message }, 400);
  const { updatedAt, ...data } = body.data;
  const result = await changeItem(userId, (await ctx.params).id, data, updatedAt);
  if (!result) return reply({ error: NO_ITEM }, 404);
  return "newer" in result ? reply({ error: NEWER, item: result.newer }, 409) : reply(result);
});

export const DELETE = (req: Request, ctx: Context) => handle(async (userId) => {
  const body = removeSchema.safeParse(await readJson(req));
  if (!body.success) return reply({ error: body.error.issues[0].message }, 400);
  const result = await removeItem(userId, (await ctx.params).id, body.data?.updatedAt);
  if (!result) return reply({ error: NO_ITEM }, 404);
  return "newer" in result ? reply({ error: NEWER_KEPT, item: result.newer }, 409) : reply(result);
});
