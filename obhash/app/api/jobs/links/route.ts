import { fromCron } from "@/lib/cron";
import { checkLinks } from "@/lib/path/links";
import { reply } from "@/lib/path/respond";

// Runs every day (vercel.json): checks new learning links, and each of the others once a week

export const maxDuration = 60; // RUN_MS in lib/path/links.ts stays below this

export async function GET(req: Request) {
  if (!fromCron(req)) return reply({ error: "Not allowed." }, 401);
  if (!process.env.DATABASE_URL) return reply({ error: "The database is not set up." }, 503);
  try {
    const report = await checkLinks();
    console.log("[links]", JSON.stringify(report)); // counts only
    return reply(report);
  } catch (e) {
    console.error("[links]", (e as Error).name, (e as { code?: string }).code ?? "");
    return reply({ error: "The check failed. The next run tries again." }, 500);
  }
}
