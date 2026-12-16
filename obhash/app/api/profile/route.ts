import { del } from "@vercel/blob";
import { auth } from "@/lib/auth/server";
import { profileSchema } from "@/lib/profile/schema";
import { deleteProfile, readProfile, saveProfile } from "@/lib/profile/server";

// The signed-in learner's own profile. The user always comes from the session, never from the request.

const MAX_BODY = 300_000;
const headers = { "cache-control": "private, no-store" };
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers });

async function handle(work: (userId: string) => Promise<Response>): Promise<Response> {
  try {
    const { data } = await auth.getSession();
    if (!data?.user) return reply({ error: "Sign in first." }, 401);
    if (!process.env.DATABASE_URL) return reply({ error: "The database is not set up." }, 503);
    return await work(data.user.id);
  } catch (e) {
    // Prisma errors can quote the values being saved, so only the error's type is logged.
    console.error("[profile]", (e as Error).name, (e as { code?: string }).code ?? "");
    return reply({ error: "We couldn't reach your saved profile. Try again." }, 500);
  }
}

export async function GET() {
  return handle(async (id) => reply({ profile: await readProfile(id) }));
}

export async function PUT(req: Request) {
  return handle(async (id) => {
    const raw = await req.text();
    if (raw.length > MAX_BODY) return reply({ error: "That profile is too large." }, 413);
    let body: unknown;
    try { body = JSON.parse(raw); } catch { return reply({ error: "Invalid request." }, 400); }
    const parsed = profileSchema.safeParse(body);
    if (!parsed.success) return reply({ error: "Invalid request." }, 400);
    await saveProfile(id, parsed.data);
    return reply({ ok: true });
  });
}

export async function DELETE() {
  return handle(async (id) => {
    const pathname = await deleteProfile(id);
    if (pathname) await del(pathname).catch((e) => console.error("[profile] CV file delete failed:", (e as Error).name));
    return reply({ ok: true });
  });
}
