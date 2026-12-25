import { copyAiText } from "@/lib/bigquery/copy";
import { fromCron } from "@/lib/cron";
import { alertJobFailed } from "@/lib/job-alert";

// Daily job, started by Vercel (vercel.json): copies waiting AI text to BigQuery and erases what learners asked to erase.
// Vercel may skip a day or start it twice, and both are fine (lib/bigquery/copy.ts).

export const maxDuration = 60; // RUN_MS in lib/bigquery/copy.ts stays below this

const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { "cache-control": "private, no-store" } });

export async function GET(req: Request) {
  if (!fromCron(req)) return reply({ error: "Not allowed." }, 401);
  if (!process.env.DATABASE_URL) {
    alertJobFailed("ai-logs", { type: "NotSetUp" });
    return reply({ error: "The database is not set up." }, 503);
  }
  try {
    const report = await copyAiText();
    console.log("[ai-logs]", JSON.stringify(report)); // counts, setting names and error types only
    if (report.status === "not_set_up") {
      alertJobFailed("ai-logs", { type: "NotSetUp" });
      return reply({ error: "BigQuery is not set up. The text stays in the database.", ...report }, 503);
    }
    const [problem] = report.problems ?? [];
    if (problem) alertJobFailed("ai-logs", { part: true, error: { name: problem.type, code: problem.code } });
    return reply(report, report.problems?.length ? 500 : 200); // 500 so that it shows as failed on Vercel
  } catch (e) {
    console.error("[ai-logs]", (e as Error).name, (e as { code?: string }).code ?? "");
    alertJobFailed("ai-logs", { error: e });
    return reply({ error: "The copy failed. The text stays in the database." }, 500);
  }
}
