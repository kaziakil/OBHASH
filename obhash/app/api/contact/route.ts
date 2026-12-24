import { checkBotId } from "botid/server";
import { after } from "next/server";
import { alertTeam } from "@/lib/contact/alert";
import { contactSchema } from "@/lib/contact/schema";
import { db } from "@/lib/prisma";

// Saves a contact form message. Anyone can send one, signed in or not, so there are limits per address and overall.

const MAX_BODY = 20_000;
const PER_EMAIL = 5; // an hour
const OVERALL = 100; // an hour
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { "cache-control": "private, no-store" } });

/** Vercel's bot check. Always false on a local machine. If the check itself fails, the limits below still apply. */
async function isBot(): Promise<boolean> {
  try {
    return (await checkBotId({ advancedOptions: { checkLevel: "basic" } })).isBot; // same level as instrumentation-client.ts
  } catch (e) {
    console.error("[contact] bot check failed:", (e as Error).name);
    return false;
  }
}

export async function POST(req: Request) {
  // Browsers only let our own pages send JSON here, so other sites can't post the form for a visitor.
  if (!req.headers.get("content-type")?.startsWith("application/json")) return reply({ error: "Invalid request." }, 415);
  if (Number(req.headers.get("content-length")) > MAX_BODY) return reply({ error: "That message is too long." }, 413);
  const raw = await req.text();
  if (raw.length > MAX_BODY) return reply({ error: "That message is too long." }, 413);
  let body: unknown;
  try { body = JSON.parse(raw); } catch { return reply({ error: "Invalid request." }, 400); }
  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) return reply({ error: "Check your name, email and message, then try again." }, 400);
  const { website, ...message } = parsed.data;
  if (website) return reply({ ok: true }); // a bot: say yes, save nothing

  if (await isBot()) return reply({ error: "We couldn't confirm that you are a person. Reload the page and try again." }, 403);

  if (!process.env.DATABASE_URL) return reply({ error: "The database is not set up." }, 503);
  try {
    const since = { gt: new Date(Date.now() - 3_600_000) };
    const [mine, all] = await Promise.all([
      db().contactMessage.count({ where: { email: message.email, createdAt: since } }),
      db().contactMessage.count({ where: { createdAt: since } }),
    ]);
    if (mine >= PER_EMAIL || all >= OVERALL) return reply({ error: "Too many messages right now. Try again in an hour." }, 429);
    await db().contactMessage.create({ data: message });
    after(() => alertTeam(message.topic));
    return reply({ ok: true });
  } catch (e) {
    // Prisma errors can quote the values being saved, so only the error's type is logged.
    console.error("[contact]", (e as Error).name, (e as { code?: string }).code ?? "");
    return reply({ error: "We couldn't save your message. Try again." }, 500);
  }
}
