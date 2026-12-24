import "server-only";
import { perMinute } from "@/lib/request";

// CV requests are counted per account, so people who share a network don't use up each other's tries.
// Requests without a sign-in cookie have no account to count, so they are counted per network address, before any
// other work. A cookie here proves nothing: requireLearner still checks who it is.

const tooMany = perMinute(30);
const SESSION_COOKIE = "neon-auth.session_token";

/** True when a request without a sign-in cookie comes from an address that has sent too many of them */
export function signedOutLimit(req: Request): boolean {
  if (req.headers.get("cookie")?.includes(SESSION_COOKIE)) return false;
  return tooMany(req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local");
}
