import { z } from "zod";
import { asLearner, reply } from "@/lib/path/respond";
import { saveProgress } from "@/lib/path/server";
import { readJson } from "@/lib/request";

const bodySchema = z.object({ lessonId: z.uuid(), done: z.boolean().optional(), reflection: z.string().max(1000).optional() })
  .refine((b) => b.done !== undefined || b.reflection !== undefined);

/** Marks a lesson done or not done, or saves a reflection on it */
export const PUT = (req: Request) => asLearner(async (userId) => {
  const body = bodySchema.safeParse(await readJson(req));
  if (!body.success) return reply({ error: "This can't be saved. A reflection can have up to 1,000 characters." }, 400);
  const saved = await saveProgress(userId, body.data);
  if (saved === "check") return reply({ error: "Answer the quick check first. It is at the end of the lesson." }, 409);
  return saved ? reply({ ok: true }) : reply({ error: "This lesson is no longer available." }, 404);
});
