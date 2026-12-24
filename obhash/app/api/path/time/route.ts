import { z } from "zod";
import { asLearner, reply } from "@/lib/path/respond";
import { MAX_STEP_SECONDS } from "@/lib/path/quiz";
import { addTime } from "@/lib/path/server";
import { readJson } from "@/lib/request";

const bodySchema = z.object({ lessonId: z.uuid(), seconds: z.number().int().min(1).max(MAX_STEP_SECONDS) });

/** Adds the seconds a lesson was open and in use */
export const POST = (req: Request) => asLearner(async (userId) => {
  const body = bodySchema.safeParse(await readJson(req));
  if (!body.success) return reply({ error: "This time can't be saved." }, 400);
  return (await addTime(userId, body.data.lessonId, body.data.seconds)) ? reply({ ok: true }) : reply({ error: "This lesson is no longer available." }, 404);
});
