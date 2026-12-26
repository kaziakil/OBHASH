import "server-only";
import { Prisma } from "@/lib/generated/prisma/client";
import { db } from "@/lib/prisma";

/** Emails by Neon Auth user id. Null when the auth table can't be read: the page then says so, and still works. */
export async function emailsOf(ids: string[]): Promise<Map<string, string> | null> {
  if (!ids.length) return new Map();
  try {
    const rows = await db().$queryRaw<{ id: string; email: string }[]>`
      SELECT "id"::text AS "id", "email" FROM neon_auth."user" WHERE "id"::text IN (${Prisma.join(ids)})`;
    return new Map(rows.map((r) => [r.id, r.email]));
  } catch (e) {
    console.error("[admin] emails:", (e as Error).name, (e as { code?: string }).code ?? "");
    return null;
  }
}

/** User ids whose email contains the text, at most 200. Null when the auth table can't be read. */
export async function idsByEmail(text: string): Promise<string[] | null> {
  try {
    const rows = await db().$queryRaw<{ id: string }[]>`
      SELECT "id"::text AS "id" FROM neon_auth."user" WHERE position(lower(${text}) in lower("email")) > 0 LIMIT 200`;
    return rows.map((r) => r.id);
  } catch (e) {
    console.error("[admin] email search:", (e as Error).name, (e as { code?: string }).code ?? "");
    return null;
  }
}
