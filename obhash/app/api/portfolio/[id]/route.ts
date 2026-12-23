import { itemSchema } from "@/lib/portfolio/schema";
import { changeItem, handle, NO_ITEM, removeItem, reply } from "@/lib/portfolio/server";
import { readJson } from "@/lib/request";

// Changes (PUT) or removes (DELETE) one of the signed-in learner's work samples. Another learner's item answers 404.

type Context = RouteContext<"/api/portfolio/[id]">;

export const PUT = (req: Request, ctx: Context) => handle(async (userId) => {
  const body = itemSchema.safeParse(await readJson(req));
  if (!body.success) return reply({ error: body.error.issues[0].message }, 400);
  const item = await changeItem(userId, (await ctx.params).id, body.data);
  return item ? reply({ item }) : reply({ error: NO_ITEM }, 404);
});

export const DELETE = (_req: Request, ctx: Context) => handle(async (userId) =>
  (await removeItem(userId, (await ctx.params).id)) ? reply({ removed: true }) : reply({ error: NO_ITEM }, 404));
