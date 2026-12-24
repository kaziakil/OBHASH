import { fromCron } from "@/lib/cron";
import { finishQuestions } from "@/lib/assessment/finish";

// Checks test questions that still wait for the second AI, and finishes tests whose writing stopped, once a day (vercel.json)

export const maxDuration = 60; // RUN_MS in lib/assessment/finish.ts stays below this

const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { "cache-control": "private, no-store" } });

export async function GET(req: Request) {
  if (!fromCron(req)) return reply({ error: "Not allowed." }, 401);
  if (!process.env.DATABASE_URL) return reply({ error: "The database is not set up." }, 503);
  try {
    const report = await finishQuestions();
    console.log("[questions]", JSON.stringify(report)); // counts only
    return reply(report);
  } catch (e) {
    console.error("[questions]", (e as Error).name, (e as { code?: string }).code ?? "");
    return reply({ error: "The job failed. The next run tries again." }, 500);
  }
}
