import { fromCron } from "@/lib/cron";
import { alertErrorsRising } from "@/lib/error-alert";
import { alertJobFailed } from "@/lib/job-alert";
import { clearOldCalls } from "@/lib/agent/access";
import { checkLinks } from "@/lib/path/links";
import { reply } from "@/lib/path/respond";

// Runs every day (vercel.json): checks new learning links, and each of the others once a week.
// It deletes the calls of connected AI apps after 30 days (lib/agent/access.ts).
// Afterwards it also tells the team when AI requests or emails failed too often in the last day (lib/error-alert.ts).

export const maxDuration = 60; // RUN_MS in lib/path/links.ts stays below this

export async function GET(req: Request) {
  if (!fromCron(req)) return reply({ error: "Not allowed." }, 401);
  if (!process.env.DATABASE_URL) {
    alertJobFailed("links", { type: "NotSetUp" });
    return reply({ error: "The database is not set up." }, 503);
  }
  // Its own problem must not stop the link check.
  await clearOldCalls().catch((e) => { console.error("[agent-calls]", (e as Error).name, (e as { code?: string }).code ?? ""); alertJobFailed("links", { part: true, error: e }); });
  alertErrorsRising(); // after the answer, whether or not the check goes well
  try {
    const report = await checkLinks();
    console.log("[links]", JSON.stringify(report)); // counts only
    return reply(report);
  } catch (e) {
    console.error("[links]", (e as Error).name, (e as { code?: string }).code ?? "");
    alertJobFailed("links", { error: e });
    return reply({ error: "The check failed. The next run tries again." }, 500);
  }
}
