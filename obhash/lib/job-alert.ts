import "server-only";
import { after } from "next/server";
import { alertsOn, sendAlert } from "@/lib/alert-email";

// Tells the team by email that a daily or hourly job (vercel.json) failed. It holds the job's name, the time and the error's
// type, never its message: messages can quote saved values. A job that never starts, or is stopped at maxDuration, can't tell anyone.

/** For one try, and there are two at most: a job may run 48 of its 60 seconds before this */
const LIMIT_MS = 4_000;

type Failure = { /** Only some of the work failed */ part?: boolean } & ({ error: unknown } | { type: string });

/** Names and codes are short and plain. Anything else could be a message, so it is left out. */
const plain = (v: unknown) => (typeof v === "string" && /^[\w: ]{1,60}$/.test(v) ? v : "");

/** Call it once for a run, just before the answer. It sends after the answer, never changes it and never throws. */
export function alertJobFailed(job: string, failure: Failure): void {
  try {
    if (!alertsOn()) return;
    const at = new Date().toISOString();
    const { name, code } = ("error" in failure ? failure.error ?? {} : { name: failure.type }) as { name?: unknown; code?: unknown };
    const type = [plain(name) || "Error", plain(code)].filter(Boolean).join(" ");
    after(() => sendAlert({
      kind: "job_alert", limitMs: LIMIT_MS,
      subject: `OBHASH: job ${job} ${failure.part ? "partly failed" : "failed"}`,
      text: `Job: ${job}\nTime: ${at} (UTC)\nError type: ${type}\n\n${failure.part ? "Some of its work failed. The rest was done." : "The job did not finish."}\nLook for [${job}] in the logs on Vercel.\n`,
    }));
  } catch (e) {
    console.error("[job_alert] not sent:", (e as Error).name);
  }
}
