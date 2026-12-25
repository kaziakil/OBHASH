import "server-only";
import { db } from "@/lib/prisma";

// Keeps one row for each email the app tried to send (EmailLog), so a lost one can be found. No text and no addresses.

type Entry = { kind: "contact_alert" | "job_alert"; subject: string; recipients: number; status: "sent" | "failed"; tries: number; providerId?: string; statusCode?: number; errorType?: string };

/** Never throws: a missing log row must not look like an email that failed. */
export async function logEmail(entry: Entry): Promise<void> {
  try {
    await db().emailLog.create({ data: { ...entry, environment: process.env.VERCEL_ENV ?? "development" } });
  } catch (e) {
    console.error("[email-log]", (e as Error).name, (e as { code?: string }).code ?? "");
  }
}
