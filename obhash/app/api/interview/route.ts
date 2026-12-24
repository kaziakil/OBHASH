import { connection } from "next/server";
import { headers } from "@/lib/assessment/session";
import { interviewError, listInterviews, startInterview, startSchema } from "@/lib/interview/session";
import { requireLearner } from "@/lib/profile/access";
import { perMinute, readJson } from "@/lib/request";

// The first interview for a role waits while its questions are written.
export const maxDuration = 60;

const tooMany = perMinute(6);

/** Starts a practice interview for a role */
export async function POST(req: Request) {
  await connection();
  const who = await requireLearner();
  if (who instanceof Response) return who;
  const body = startSchema.safeParse(await readJson(req, 1_000));
  if (!body.success) return Response.json({ error: "Invalid request." }, { status: 400, headers });
  if (tooMany(who.userId)) return Response.json({ error: "Too many tries. Wait a minute and try again." }, { status: 429, headers });
  try {
    return Response.json(await startInterview(who, body.data.roleId, body.data.mode), { headers });
  } catch (e) {
    return interviewError(e);
  }
}

/** The learner's last interviews, and when they can start the next one */
export async function GET() {
  await connection();
  const who = await requireLearner();
  if (who instanceof Response) return who;
  try {
    return Response.json(await listInterviews(who), { headers });
  } catch (e) {
    return interviewError(e);
  }
}
