import { connection } from "next/server";
import { requireLearner } from "@/lib/profile/access";
import { readJson } from "@/lib/request";
import { scheduleSchema } from "@/lib/reminders/schedule";
import { deviceSchema, publicKey, readReminder, saveReminder, stopReminder } from "@/lib/reminders/server";

// Reads (GET), turns on or changes (PUT) or turns off (DELETE) the signed-in learner's study reminders.
// PUT and not POST: see ../account/close/route.ts.

const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { "cache-control": "private, no-store" } });
const putSchema = scheduleSchema.extend({ device: deviceSchema.optional() });

async function handle(work: (userId: string) => Promise<Response>): Promise<Response> {
  if (!process.env.DATABASE_URL) return reply({ error: "The database is not set up." }, 503);
  const who = await requireLearner();
  if (who instanceof Response) return who;
  try {
    return await work(who.userId);
  } catch (e) {
    // Prisma errors can quote saved values, so only the error's type is logged.
    console.error("[reminders]", (e as Error).name, (e as { code?: string }).code ?? "");
    return reply({ error: "We couldn't reach your account. Try again." }, 500);
  }
}

export async function GET() {
  await connection();
  return handle(async (id) => reply(await readReminder(id)));
}

export const PUT = (req: Request) => handle(async (id) => {
  const body = putSchema.safeParse(await readJson(req));
  if (!body.success) return reply({ error: "These reminder settings can't be used." }, 400);
  if (!publicKey()) return reply({ error: "Reminders are not set up yet." }, 503);
  const { device, ...schedule } = body.data;
  return (await saveReminder(id, schedule, device)) ? reply(await readReminder(id)) : reply({ error: "No saved profile." }, 404);
});

export const DELETE = () => handle(async (id) => {
  await stopReminder(id);
  return reply(await readReminder(id));
});
