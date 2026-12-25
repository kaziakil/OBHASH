import "server-only";
import { logEmail } from "@/lib/email-log";

// Sends a short email to the team through Resend. Off until RESEND_API_KEY and ALERT_EMAIL_TO are set.
// Used for contact messages (lib/contact/alert.ts), failed jobs (lib/job-alert.ts) and rising errors (lib/error-alert.ts). Never put personal data in it.

type AlertEmail = { kind: "contact_alert" | "job_alert"; subject: string; text: string; /** For one try. There are at most two. */ limitMs: number };

const settings = () => ({ key: process.env.RESEND_API_KEY, to: (process.env.ALERT_EMAIL_TO ?? "").split(",").map((a) => a.trim()).filter(Boolean) });

export const alertsOn = () => { const { key, to } = settings(); return !!key && to.length > 0; };

/** Never throws. A server error or no answer is tried once more. */
export async function sendAlert({ kind, subject, text, limitMs }: AlertEmail): Promise<void> {
  const { key, to } = settings();
  if (!key || !to.length) return;
  const send = () => fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    // Resend's own address can only write to the owner of the Resend account
    body: JSON.stringify({ from: process.env.ALERT_EMAIL_FROM || "OBHASH <onboarding@resend.dev>", to, subject, text }),
    signal: AbortSignal.timeout(limitMs),
  });
  const facts = { kind, subject, recipients: to.length };
  let tries = 1;
  try {
    let res = await send().catch(() => null);
    if (!res || res.status >= 500) { tries = 2; res = await send(); }
    if (!res.ok) console.error(`[${kind}] not sent:`, res.status);
    const id = res.ok ? ((await res.json().catch(() => null)) as { id?: unknown } | null)?.id : undefined;
    await logEmail({ ...facts, tries, status: res.ok ? "sent" : "failed", statusCode: res.status, providerId: typeof id === "string" ? id : undefined });
  } catch (e) {
    console.error(`[${kind}] not sent:`, (e as Error).name);
    await logEmail({ ...facts, tries, status: "failed", errorType: (e as Error).name });
  }
}
