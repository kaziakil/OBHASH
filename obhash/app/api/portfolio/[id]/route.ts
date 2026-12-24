import { changeSchema } from "@/lib/portfolio/schema";
import { changeItem, handle, NEWER, NO_ITEM, removeItem, reply } from "@/lib/portfolio/server";
import { readJson } from "@/lib/request";

// Changes (PUT) or removes (DELETE) one of the signed-in learner's work samples. Another learner's item answers 404.
// A change to an item that has a newer version answers 409 with that version.

type Context = RouteContext<"/api/portfolio/[id]">;

export const PUT = (req: Request, ctx: Context) => handle(async (userId) => {
  const body = changeSchema.safeParse(await readJson(req));
  if (!body.success) return reply({ error: body.error.issues[0].message }, 400);
  const { updatedAt, ...data } = body.data;
  const result = await changeItem(userId, (await ctx.params).id, data, updatedAt);
  if (!result) return reply({ error: NO_ITEM }, 404);
  return "newer" in result ? reply({ error: NEWER, item: result.newer }, 409) : reply(result);
});

export const DELETE = (_req: Request, ctx: Context) => handle(async (userId) =>
  (await removeItem(userId, (await ctx.params).id)) ? reply({ removed: true }) : reply({ error: NO_ITEM }, 404));
