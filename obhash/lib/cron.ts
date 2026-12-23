import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";

const hash = (s: string) => createHash("sha256").update(s).digest();

/** Vercel sends CRON_SECRET as a bearer token. Hashes have one length, so the comparison takes the same time for any guess. */
export function fromCron(req: Request): boolean {
  const secret = process.env.CRON_SECRET ?? "";
  const given = hash(req.headers.get("authorization") ?? "");
  return timingSafeEqual(given, hash(`Bearer ${secret}`)) && secret.length >= 16;
}
