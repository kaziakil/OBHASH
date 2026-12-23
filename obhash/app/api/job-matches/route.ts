import { connection } from "next/server";
import { currentJobs } from "@/lib/jobs/list";
import { jobsOpen } from "@/lib/jobs/open";
import { requireLearner } from "@/lib/profile/access";

// Current job adverts with the skills we found in them. The browser ranks them, so no learner data is sent here.

const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { "cache-control": "private, no-store" } });

export async function GET() {
  await connection();
  if (!jobsOpen) return reply({ error: "Not found." }, 404);
  if (!process.env.DATABASE_URL) return reply({ error: "The database is not set up." }, 503);
  const who = await requireLearner();
  if (who instanceof Response) return who;
  try {
    return reply(await currentJobs());
  } catch (e) {
    console.error("[job-matches]", (e as Error).name, (e as { code?: string }).code ?? "");
    return reply({ error: "We couldn't load jobs. Try again." }, 500);
  }
}
