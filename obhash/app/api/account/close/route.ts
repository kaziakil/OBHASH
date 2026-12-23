import { auth } from "@/lib/auth/server";
import { closeAccount, reopenAccount } from "@/lib/profile/server";

// Closes (PUT) or reopens (DELETE) the signed-in learner's account. Closing deletes nothing: it only stops the
// account from being used. DELETE /api/profile is what erases the saved data.
// PUT and not POST: another site can post a form for a visitor, but browsers stop it from sending these.

const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { "cache-control": "private, no-store" } });

async function handle(work: (userId: string) => Promise<boolean>): Promise<Response> {
  try {
    const { data } = await auth.getSession();
    if (!data?.user) return reply({ error: "Sign in first." }, 401);
    if (!process.env.DATABASE_URL) return reply({ error: "The database is not set up." }, 503);
    return (await work(data.user.id)) ? reply({ ok: true }) : reply({ error: "No saved profile." }, 404);
  } catch (e) {
    // Prisma errors can quote saved values, so only the error's type is logged.
    console.error("[account]", (e as Error).name, (e as { code?: string }).code ?? "");
    return reply({ error: "We couldn't reach your account. Try again." }, 500);
  }
}

export const PUT = () => handle(closeAccount);
export const DELETE = () => handle(reopenAccount);
