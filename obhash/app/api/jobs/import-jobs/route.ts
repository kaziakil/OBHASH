import { fromCron } from "@/lib/cron";
import { alertJobFailed } from "@/lib/job-alert";
import { importJobs } from "@/lib/jobs/import";
import { jobsOpen } from "@/lib/jobs/open";

// Daily job, started by Vercel (vercel.json): imports job adverts from the approved sources.
// While no source is approved (JOB_SOURCE is empty) it does nothing.

export const maxDuration = 60;

const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { "cache-control": "private, no-store" } });

export async function GET(req: Request) {
  if (!fromCron(req)) return reply({ error: "Not allowed." }, 401);
  if (jobsOpen && !process.env.DATABASE_URL) {
    alertJobFailed("import-jobs", { type: "NotSetUp" });
    return reply({ error: "The database is not set up." }, 503);
  }
  try {
    const report = await importJobs();
    console.log("[import-jobs]", JSON.stringify(report)); // counts only
    if (report.status === "failed") alertJobFailed("import-jobs", { type: report.problem?.includes(";") ? "several sources failed" : report.problem ?? "Error", part: report.part });
    return reply(report, report.status === "failed" ? 500 : 200); // 500 so that it shows as failed on Vercel
  } catch (e) {
    console.error("[import-jobs]", (e as Error).name, (e as { code?: string }).code ?? "");
    alertJobFailed("import-jobs", { error: e });
    return reply({ error: "The import failed. The next run tries again." }, 500);
  }
}
