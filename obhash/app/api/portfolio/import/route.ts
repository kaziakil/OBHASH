import { importSchema, oldItemSchema } from "@/lib/portfolio/schema";
import { handle, importItems, isJson, NO_PROFILE, reply } from "@/lib/portfolio/server";
import { readJson } from "@/lib/request";

// Saves work samples that an older version kept in the browser. `saved` lists the browser ids that are now on the account.
export const POST = (req: Request) => handle(async (userId) => {
  if (!isJson(req)) return reply({ error: "Send JSON." }, 415);
  const body = importSchema.safeParse(await readJson(req, 1_000_000));
  if (!body.success) return reply({ error: "These work samples can't be saved." }, 400);
  const items = body.data.items.flatMap((i) => oldItemSchema.safeParse(i).data ?? []);
  const saved = await importItems(userId, items);
  return saved ? reply({ saved }) : reply({ error: NO_PROFILE }, 404);
});
