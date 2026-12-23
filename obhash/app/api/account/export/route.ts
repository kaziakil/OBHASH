import { connection } from "next/server";
import { auth } from "@/lib/auth/server";
import { exportAccount } from "@/lib/profile/export";
import { perMinute } from "@/lib/request";

// Everything saved about the signed-in learner, for "Export my data". Works for a closed account too.

const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { "cache-control": "private, no-store" } });

const limited = perMinute(10);

export async function GET() {
  await connection();
  try {
    const { data } = await auth.getSession();
    if (!data?.user) return reply({ error: "Sign in first." }, 401);
    if (!process.env.DATABASE_URL) return reply({ error: "The database is not set up." }, 503);
    if (limited(data.user.id)) return reply({ error: "Too many tries. Wait a minute and try again." }, 429);
    return reply(await exportAccount(data.user));
  } catch (e) {
    // Prisma errors can quote saved values, so only the error's type is logged.
    console.error("[export]", (e as Error).name, (e as { code?: string }).code ?? "");
    return reply({ error: "We couldn't collect your data. Try again." }, 500);
  }
}
