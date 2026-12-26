import { APIError } from "better-auth/api";
import { z } from "zod";
import { adminReply, answered } from "@/lib/admin/access";
import { adminAuth } from "@/lib/admin/auth";
import { perMinute, readJson } from "@/lib/request";

// Signs an admin in (PUT) or out (DELETE). These two calls are all of the admin sign-in that the internet can reach.

const bodySchema = z.object({ email: z.string().trim().toLowerCase().max(200), password: z.string().min(1).max(128) });
const tooMany = perMinute(10); // tries for each network address
const address = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
const wrong = () => adminReply({ error: "Wrong email or password." }, 401);

export const PUT = (req: Request) => answered(async () => {
  if (!req.headers.get("content-type")?.startsWith("application/json")) return adminReply({ error: "Invalid request." }, 415);
  if (tooMany(address(req))) return adminReply({ error: "Too many tries. Wait a minute." }, 429);
  const body = bodySchema.safeParse(await readJson(req, 2_000));
  if (!body.success) return wrong();
  try {
    const { headers, response } = await adminAuth().api.signInEmail({ body: body.data, headers: req.headers, returnHeaders: true });
    const cookies = new Headers();
    for (const c of headers.getSetCookie()) cookies.append("set-cookie", c);
    return adminReply({ email: response.user.email }, 200, cookies);
  } catch (e) {
    // A wrong password, an unknown email and a switched-off admin look the same.
    if (e instanceof APIError && e.statusCode < 500) return wrong();
    throw e;
  }
});

export const DELETE = (req: Request) => answered(async () => {
  const { headers } = await adminAuth().api.signOut({ headers: req.headers, returnHeaders: true });
  const cookies = new Headers();
  for (const c of headers.getSetCookie()) cookies.append("set-cookie", c);
  return adminReply({ ok: true }, 200, cookies);
});
