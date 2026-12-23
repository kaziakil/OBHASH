import { z } from "zod";
import { asLearner, reply } from "@/lib/path/respond";
import { reportLesson } from "@/lib/path/server";
import { readJson } from "@/lib/request";

const bodySchema = z.object({ lessonId: z.uuid() });

/** Reports a problem with a lesson. A second report from the same learner changes nothing. */
export const POST = (req: Request) => asLearner(async (userId) => {
  const body = bodySchema.safeParse(await readJson(req));
  if (!body.success) return reply({ error: "This report can't be sent." }, 400);
  return (await reportLesson(userId, body.data.lessonId)) ? reply({ ok: true }) : reply({ error: "This lesson is no longer available." }, 404);
});
