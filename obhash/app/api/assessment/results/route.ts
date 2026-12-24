import { connection } from "next/server";
import { errorResponse, headers, HttpError, testResults } from "@/lib/assessment/session";

// The learner's test results, and which submitted tests still wait for AI to check written answers. A page that waits asks
// again every few seconds, and each time marking is tried again after the response, unless a run is already on it.
export const maxDuration = 120; // marking (RUN_MS in lib/assessment/mark.ts), and then the first lessons (lib/path/write.ts)

export async function GET() {
  await connection();
  if (!process.env.DATABASE_URL) return Response.json({ waiting: [], results: {} }, { headers }); // no database, no tests
  try {
    return Response.json(await testResults(), { headers });
  } catch (e) {
    // Signed out, or no saved profile yet: this person has no results.
    if (e instanceof HttpError) return Response.json({ waiting: [], results: {} }, { headers });
    return errorResponse(e, "results");
  }
}
