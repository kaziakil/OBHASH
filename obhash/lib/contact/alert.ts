import "server-only";
import { TOPICS } from "@/lib/contact/schema";
import { logEmail } from "@/lib/email-log";
import { db } from "@/lib/prisma";

// Tells the team by email that a contact message has arrived. It holds only the topic: no name, address or message, so the
// email company gets no personal data. Off until RESEND_API_KEY and ALERT_EMAIL_TO are set.

/** Alerts an hour. Few, so that someone who floods the form can't use up the daily emails. Security reports count apart. */
const MAX_SECURITY = 5, MAX_OTHER = 1;

const subjectOf = (topic: keyof typeof TOPICS) => (topic === "security" ? "OBHASH: new security report" : "OBHASH: new contact message");

const send = (key: string, to: string[], topic: keyof typeof TOPICS) => fetch("https://api.resend.com/emails", {
  method: "POST",
  headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
  body: JSON.stringify({
    // Resend's own address can only write to the owner of the Resend account
    from: process.env.ALERT_EMAIL_FROM || "OBHASH <onboarding@resend.dev>",
    to,
    subject: subjectOf(topic),
    text: `Topic: ${TOPICS[topic]}\n\nRead it in the ContactMessage table of the database, where handledAt is empty.\n`
      + (topic === "security" ? "We promise a reply within 3 working days.\n" : "")
      + "More messages in the next hour may come without an email, so look for those too.\n",
  }),
  signal: AbortSignal.timeout(8_000),
});

/** Call it once the message is saved, inside after(). Never throws: the message is safe in the database either way. */
export async function alertTeam(topic: keyof typeof TOPICS): Promise<void> {
  const key = process.env.RESEND_API_KEY, to = (process.env.ALERT_EMAIL_TO ?? "").split(",").map((a) => a.trim()).filter(Boolean);
  if (!key || !to.length) return;
  try {
    const security = topic === "security";
    const lastHour = await db().contactMessage.count({ where: { topic: security ? "security" : { not: "security" }, createdAt: { gt: new Date(Date.now() - 3_600_000) } } });
    if (lastHour > (security ? MAX_SECURITY : MAX_OTHER)) return;
    const facts = { kind: "contact_alert", subject: subjectOf(topic), recipients: to.length } as const;
    let tries = 1;
    try {
      let res = await send(key, to, topic).catch(() => null);
      if (!res || res.status >= 500) { tries = 2; res = await send(key, to, topic); }
      if (!res.ok) console.error("[contact] alert not sent:", res.status);
      const id = res.ok ? ((await res.json().catch(() => null)) as { id?: unknown } | null)?.id : undefined;
      await logEmail({ ...facts, tries, status: res.ok ? "sent" : "failed", statusCode: res.status, providerId: typeof id === "string" ? id : undefined });
    } catch (e) {
      console.error("[contact] alert not sent:", (e as Error).name);
      await logEmail({ ...facts, tries, status: "failed", errorType: (e as Error).name });
    }
  } catch (e) {
    console.error("[contact] alert not sent:", (e as Error).name);
  }
}
