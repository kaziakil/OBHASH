import { fromCron } from "@/lib/cron";
import { alertJobFailed } from "@/lib/job-alert";
import { publicKey, sendDueReminders } from "@/lib/reminders/server";

// Sends due study reminders. Vercel's free plan runs a cron job only once a day, so vercel.json has one for each hour.
// Vercel starts it at any minute of that hour, may skip one or start it twice, and all are fine (lib/reminders/server.ts).

export const maxDuration = 60; // RUN_MS in lib/reminders/server.ts stays below this

const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { "cache-control": "private, no-store" } });

export async function GET(req: Request) {
  if (!fromCron(req)) return reply({ error: "Not allowed." }, 401);
  if (!process.env.DATABASE_URL || !publicKey()) {
    alertJobFailed("reminders", { type: "NotSetUp" });
    return reply({ error: "Reminders are not set up." }, 503);
  }
  try {
    const report = await sendDueReminders();
    console.log("[reminders]", JSON.stringify(report)); // counts only
    if (report.failed) alertJobFailed("reminders", { part: true, type: "SendFailed" });
    return reply(report);
  } catch (e) {
    console.error("[reminders]", (e as Error).name, (e as { code?: string }).code ?? "");
    alertJobFailed("reminders", { error: e });
    return reply({ error: "Sending failed. Reminders still due are sent by the next run." }, 500);
  }
}
