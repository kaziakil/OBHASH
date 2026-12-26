import "server-only";
import { connection } from "next/server";
import { adminAuth } from "@/lib/admin/auth";
import { perMinute } from "@/lib/request";

export type Admin = { id: string; email: string };

export const adminReply = (body: unknown, status = 200, headers?: Headers) => {
  const all = new Headers(headers);
  all.set("cache-control", "private, no-store");
  return Response.json(body, { status, headers: all });
};
const limited = perMinute(120);

/** The admin of this request, or null. Asks the database every time, so switching an admin off works at once. */
async function currentAdmin(req: Request): Promise<Admin | null> {
  const user = (await adminAuth().api.getSession({ headers: req.headers }))?.user;
  if (!user || user.role !== "admin" || user.banned) return null;
  return { id: user.id, email: user.email };
}

/** Runs the work and turns a failure into an answer. Only /api/admin/session uses this directly. */
export async function answered(work: () => Promise<Response>): Promise<Response> {
  await connection();
  if (!process.env.DATABASE_URL) return adminReply({ error: "The database is not set up." }, 503);
  try {
    return await work();
  } catch (e) {
    // Prisma errors can quote saved values, so only the error's type is logged.
    console.error("[admin]", (e as Error).name, (e as { code?: string }).code ?? "");
    return adminReply({ error: "Something went wrong. Try again." }, 500);
  }
}

/** Every other admin route goes through this. There is no other way in. */
export const adminRoute = (req: Request, work: (admin: Admin) => Promise<Response>) => answered(async () => {
  const admin = await currentAdmin(req);
  if (!admin) return adminReply({ error: "Sign in first." }, 401);
  if (limited(admin.id)) return adminReply({ error: "Too many requests. Wait a minute." }, 429);
  return work(admin);
});
