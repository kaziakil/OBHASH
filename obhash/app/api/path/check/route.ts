import { z } from "zod";
import { asLearner, reply } from "@/lib/path/respond";
import { answerCheck } from "@/lib/path/server";
import { readJson } from "@/lib/request";

const bodySchema = z.object({ lessonId: z.uuid(), answers: z.array(z.number().int().min(0).max(3)).min(1).max(5) });

/** Marks a lesson's quick check: which answers are right, and whether the lesson is done now */
export const POST = (req: Request) => asLearner(async (userId) => {
  const body = bodySchema.safeParse(await readJson(req));
  if (!body.success) return reply({ error: "Choose an answer for every question." }, 400);
  const result = await answerCheck(userId, body.data.lessonId, body.data.answers);
  return result ? reply(result) : reply({ error: "This quick check has changed. Reload the page and try again." }, 409);
});
