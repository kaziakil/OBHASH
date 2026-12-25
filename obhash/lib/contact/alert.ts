import "server-only";
import { alertsOn, sendAlert } from "@/lib/alert-email";
import { TOPICS } from "@/lib/contact/schema";
import { db } from "@/lib/prisma";

// Tells the team by email that a contact message has arrived. It holds only the topic: no name, address or message, so the
// email company gets no personal data. Off until its settings are there (lib/alert-email.ts).

/** Alerts an hour. Few, so that someone who floods the form can't use up the daily emails. Security reports count apart. */
const MAX_SECURITY = 5, MAX_OTHER = 1;

const subjectOf = (topic: keyof typeof TOPICS) => (topic === "security" ? "OBHASH: new security report" : "OBHASH: new contact message");

const textOf = (topic: keyof typeof TOPICS) => `Topic: ${TOPICS[topic]}\n\nRead it in the ContactMessage table of the database, where handledAt is empty.\n`
  + (topic === "security" ? "We promise a reply within 3 working days.\n" : "")
  + "More messages in the next hour may come without an email, so look for those too.\n";

/** Call it once the message is saved, inside after(). Never throws: the message is safe in the database either way. */
export async function alertTeam(topic: keyof typeof TOPICS): Promise<void> {
  if (!alertsOn()) return;
  try {
    const security = topic === "security";
    const lastHour = await db().contactMessage.count({ where: { topic: security ? "security" : { not: "security" }, createdAt: { gt: new Date(Date.now() - 3_600_000) } } });
    if (lastHour > (security ? MAX_SECURITY : MAX_OTHER)) return;
    await sendAlert({ kind: "contact_alert", subject: subjectOf(topic), text: textOf(topic), limitMs: 8_000 });
  } catch (e) {
    console.error("[contact] alert not sent:", (e as Error).name);
  }
}
