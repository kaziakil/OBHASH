import "server-only";
import { after } from "next/server";
import { alertsOn, sendAlert } from "@/lib/alert-email";
import { db } from "@/lib/prisma";

// Tells the team by email when AI requests or our own emails failed too often in the last day. Started by the daily links job.
// It holds only counts, feature names and error types. Errors that our logs in the database don't hold are not counted.

const DAY_MS = 24 * 3_600_000; // about the time since the last run
/** Vercel may start a job twice: no second email this soon after the first */
const QUIET_MS = 12 * 3_600_000;
/** For all counting together, and then for one try of the email (two at most). The links job leaves time for this. */
const COUNT_LIMIT_MS = 4_000;
const SEND_LIMIT_MS = 3_000;

/** Both must be reached, for one feature or one kind of email: a few failures on a quiet day say little */
const AI_LIMIT = { failures: 10, share: 0.2 };
const EMAIL_LIMIT = { failures: 3, share: 0.2 };

const SUBJECT = "OBHASH: errors are rising";

type Row = { name: string; status: string; errorType: string | null; statusCode: number | null; count: number };

/** Names are short and plain. Anything else could be a message, so it is left out. */
const plain = (v: string | null) => (v && /^\w{1,60}$/.test(v) ? v : "");

/** One line for each name that failed too often, with its most common error types */
function rising(rows: Row[], failed: string[], limit: { failures: number; share: number }): string[] {
  return [...new Set(rows.map((r) => r.name))].sort().flatMap((name) => {
    const all = rows.filter((r) => r.name === name);
    const bad = all.filter((r) => failed.includes(r.status));
    const sum = (list: Row[]) => list.reduce((n, r) => n + r.count, 0);
    const failures = sum(bad), total = sum(all);
    if (failures < limit.failures || failures / total < limit.share) return [];
    const types = new Map<string, number>();
    for (const r of bad) {
      const type = [plain(r.errorType) || plain(r.status), r.statusCode].filter(Boolean).join(" ");
      types.set(type, (types.get(type) ?? 0) + r.count);
    }
    const top = [...types].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([type, n]) => `${type}: ${n}`).join(", ");
    return `- ${plain(name) || "other"}: ${failures} of ${total} failed (${top})`;
  });
}

async function countErrors(): Promise<string | null> {
  const now = Date.now();
  // The same as the logs save, so that a preview's errors are not mixed with the real site's
  const where = { createdAt: { gte: new Date(now - DAY_MS) }, environment: process.env.VERCEL_ENV || process.env.NODE_ENV || "development" };
  const [told, ai, emails] = await Promise.all([
    db().emailLog.count({ where: { subject: SUBJECT, status: "sent", createdAt: { gte: new Date(now - QUIET_MS) }, environment: where.environment } }),
    db().aiRequestLog.groupBy({ by: ["feature", "status", "errorType", "statusCode"], where, _count: { _all: true } }),
    db().emailLog.groupBy({ by: ["kind", "status", "errorType", "statusCode"], where, _count: { _all: true } }),
  ]);
  if (told) return null;
  // "aborted" is a learner who stopped or left, so it is no failure
  const aiLines = rising(ai.map((r) => ({ ...r, name: r.feature, count: r._count._all })), ["error", "unusable"], AI_LIMIT);
  const emailLines = rising(emails.map((r) => ({ ...r, name: r.kind, count: r._count._all })), ["failed"], EMAIL_LIMIT);
  if (!aiLines.length && !emailLines.length) return null;
  return [
    `Failures in the 24 hours before ${new Date(now).toISOString()} (UTC).`,
    ...(aiLines.length ? ["", "AI requests:", ...aiLines] : []),
    ...(emailLines.length ? ["", "Emails:", ...emailLines] : []),
    "", "Look in the logs on Vercel, and at the status pages of the suppliers.", "",
  ].join("\n");
}

/** Counts and sends after the job's answer, never changes it and never throws. At most one email for a run. */
export function alertErrorsRising(): void {
  try {
    if (!alertsOn()) return;
    after(async () => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        const tooLong = new Promise<never>((_, fail) => { timer = setTimeout(() => fail(Object.assign(new Error(), { name: "TimeoutError" })), COUNT_LIMIT_MS); });
        const text = await Promise.race([countErrors(), tooLong]);
        if (text) await sendAlert({ kind: "job_alert", subject: SUBJECT, text, limitMs: SEND_LIMIT_MS });
      } catch (e) {
        console.error("[error-alert]", (e as Error).name, (e as { code?: string }).code ?? "");
      } finally {
        clearTimeout(timer);
      }
    });
  } catch (e) {
    console.error("[error-alert]", (e as Error).name);
  }
}
