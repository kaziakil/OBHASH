import { createHash, timingSafeEqual } from "node:crypto";
import { copyAiText } from "@/lib/bigquery/copy";

// Daily job, started by Vercel (vercel.json): copies waiting AI text to BigQuery and erases what learners asked to erase.
// Vercel may skip a day or start it twice, and both are fine (lib/bigquery/copy.ts).

export const maxDuration = 60; // RUN_MS in lib/bigquery/copy.ts stays below this

const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { "cache-control": "private, no-store" } });
const hash = (s: string) => createHash("sha256").update(s).digest();

/** Vercel sends CRON_SECRET as a bearer token. Hashes have one length, so the comparison takes the same time for any guess. */
function allowed(req: Request): boolean {
  const secret = process.env.CRON_SECRET ?? "";
  const given = hash(req.headers.get("authorization") ?? "");
  return timingSafeEqual(given, hash(`Bearer ${secret}`)) && secret.length >= 16;
}

export async function GET(req: Request) {
  if (!allowed(req)) return reply({ error: "Not allowed." }, 401);
  if (!process.env.DATABASE_URL) return reply({ error: "The database is not set up." }, 503);
  try {
    const report = await copyAiText();
    console.log("[ai-logs]", JSON.stringify(report)); // counts, setting names and error types only
    if (report.status === "not_set_up") return reply({ error: "BigQuery is not set up. The text stays in the database.", ...report }, 503);
    return reply(report, report.problems?.length ? 500 : 200); // 500 so that it shows as failed on Vercel
  } catch (e) {
    console.error("[ai-logs]", (e as Error).name, (e as { code?: string }).code ?? "");
    return reply({ error: "The copy failed. The text stays in the database." }, 500);
  }
}
