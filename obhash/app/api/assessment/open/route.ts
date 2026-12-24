import { connection } from "next/server";
import { errorResponse, findOpenTest, headers, HttpError, learnerId } from "@/lib/assessment/session";

// Whether the learner has a test open, so the coach can lock itself in every tab and on every device.
export async function GET() {
  await connection();
  if (!process.env.DATABASE_URL) return Response.json({ open: null }, { headers }); // no database, no tests
  try {
    const { userId } = await learnerId();
    return Response.json({ open: await findOpenTest(userId) }, { headers });
  } catch (e) {
    // Signed out, or no saved profile yet: this person can't have a test open.
    if (e instanceof HttpError) return Response.json({ open: null }, { headers });
    return errorResponse(e, "open");
  }
}
