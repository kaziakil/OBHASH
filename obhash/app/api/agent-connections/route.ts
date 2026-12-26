import { connection } from "next/server";
import { z } from "zod";
import { agentAccessOpen, allowApp, listApps, switchApp } from "@/lib/agent/access";
import { PERMISSION_IDS } from "@/lib/agent/shared";
import { requireLearner } from "@/lib/profile/access";
import { readJson } from "@/lib/request";

// The signed-in learner's connected AI apps: list them (GET), allow one from the consent page (PUT), remove one or allow it again (PATCH).
// This uses the sign-in cookie. An AI app's token does not work here, so an app can't give itself permissions.

const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { "cache-control": "private, no-store" } });
const allowSchema = z.object({
  clientId: z.string().min(1).max(500),
  // Shown as text only. Line breaks and hidden characters could make a false name look like something else.
  appName: z.string().max(200).transform((v) => v.replace(/[\p{C}\p{Z}]+/gu, " ").trim().slice(0, 80) || "Unnamed app"),
  permissions: z.array(z.enum(PERMISSION_IDS)).max(PERMISSION_IDS.length).transform((v) => [...new Set(v)]),
});
const switchSchema = z.object({ id: z.string().min(1).max(60), allowed: z.boolean() });

async function handle(work: (userId: string) => Promise<Response>): Promise<Response> {
  if (!agentAccessOpen()) return reply({ error: "Not found." }, 404);
  if (!process.env.DATABASE_URL) return reply({ error: "The database is not set up." }, 503);
  const who = await requireLearner();
  if (who instanceof Response) return who;
  try {
    return await work(who.userId);
  } catch (e) {
    // Prisma errors can quote saved values, so only the error's type is logged.
    console.error("[agent-connections]", (e as Error).name, (e as { code?: string }).code ?? "");
    return reply({ error: "We couldn't reach your account. Try again." }, 500);
  }
}

export async function GET() {
  await connection();
  return handle(async (id) => reply(await listApps(id)));
}

export const PUT = (req: Request) => handle(async (id) => {
  const body = allowSchema.safeParse(await readJson(req));
  if (!body.success) return reply({ error: "This app can't be allowed." }, 400);
  return (await allowApp(id, body.data)) ? reply({ ok: true }) : reply({ error: "No saved profile." }, 404);
});

export const PATCH = (req: Request) => handle(async (id) => {
  const body = switchSchema.safeParse(await readJson(req));
  if (!body.success) return reply({ error: "This change can't be made." }, 400);
  return (await switchApp(id, body.data.id, body.data.allowed)) ? reply(await listApps(id)) : reply({ error: "This app was not found." }, 404);
});
