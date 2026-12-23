import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { CV_CONSENT_ACCEPTED } from "@/lib/cv/consent";

// During sign-up there is no saved profile to record a CV consent on. The server then keeps it in a signed cookie:
// who agreed, when, and to which wording. The page can neither read nor make one. The first profile save copies it.

const NAME = "obhash-cv-consent";
const MAX_AGE_S = 24 * 60 * 60;
const secret = () => process.env.NEON_AUTH_COOKIE_SECRET || "";
const sign = (userId: string, version: string, at: number) => createHmac("sha256", secret()).update(`cv-consent:${userId}:${version}:${at}`).digest("hex");

export type ConsentProof = { version: string; at: Date };

export async function keepConsentProof(userId: string, version: string): Promise<void> {
  if (!secret()) throw new Error("No secret to sign with");
  const at = Date.now();
  (await cookies()).set(NAME, `${version}.${at}.${sign(userId, version, at)}`, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/api", maxAge: MAX_AGE_S,
  });
}

/** The consent this browser holds for this user, or null when there is none, it is too old, or it was not made by us. */
export async function readConsentProof(userId: string): Promise<ConsentProof | null> {
  const [version, time, signature] = (await cookies()).get(NAME)?.value.split(".") ?? [];
  const at = Number(time);
  if (!secret() || !signature || !CV_CONSENT_ACCEPTED.includes(version) || !(Date.now() - at < MAX_AGE_S * 1000)) return null;
  const a = Buffer.from(sign(userId, version, at)), b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b) ? { version, at: new Date(at) } : null;
}

export async function dropConsentProof(): Promise<void> {
  (await cookies()).set(NAME, "", { httpOnly: true, path: "/api", maxAge: 0 });
}
