import { connection } from "next/server";
import { itemSchema, MAX_ITEMS } from "@/lib/portfolio/schema";
import { addItem, handle, isJson, listItems, NO_PROFILE, reply } from "@/lib/portfolio/server";
import { readJson } from "@/lib/request";

// Lists (GET) the signed-in learner's work samples, or adds one (POST).

export async function GET() {
  await connection();
  return handle(async (userId) => {
    const items = await listItems(userId);
    return items ? reply({ items }) : reply({ error: NO_PROFILE }, 404);
  });
}

export const POST = (req: Request) => handle(async (userId) => {
  if (!isJson(req)) return reply({ error: "Send JSON." }, 415);
  const body = itemSchema.safeParse(await readJson(req));
  if (!body.success) return reply({ error: body.error.issues[0].message }, 400);
  const item = await addItem(userId, body.data);
  if (item === "no-profile") return reply({ error: NO_PROFILE }, 404);
  if (item === "full") return reply({ error: `You can keep up to ${MAX_ITEMS} work samples. Remove one to add another.` }, 409);
  return reply({ item }, 201);
});
