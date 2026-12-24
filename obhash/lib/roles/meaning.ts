import "server-only";
import { embed } from "ai";
import { pickModel } from "@/lib/ai/rate-limit";
import { logAiRequest } from "@/lib/ai/request-log";
import { db } from "@/lib/prisma";
import { MAX_FOUND, MEANING_MODEL, MEANING_SIZE, MIN_ALIKE, sendable } from "@/lib/roles/meaning-text";

/** The ids of the roles closest in meaning, best first. Never throws: without an answer, the search just finds nothing. */
export async function rolesByMeaning(query: string): Promise<string[]> {
  const value = sendable(query);
  if (!value) return [];
  try {
    // Nothing to compare with until the seed script has run, so don't pay for a request
    if (!(await db().roleMeaning.count({ where: { model: MEANING_MODEL }, take: 1 }))) return [];
    if (!(await pickModel([MEANING_MODEL]))) return [];
    const startedAt = Date.now();
    const facts = { feature: "role_search", requestedModel: MEANING_MODEL, startedAt } as const;
    let numbers: number[];
    try {
      const { embedding, usage } = await embed({ model: MEANING_MODEL, value, maxRetries: 0, abortSignal: AbortSignal.timeout(4_000) });
      const usable = embedding.length === MEANING_SIZE;
      logAiRequest({ ...facts, usage: { inputTokens: usage.tokens }, status: usable ? "ok" : "unusable" });
      if (!usable) return [];
      numbers = embedding;
    } catch (error) {
      logAiRequest({ ...facts, status: "error", error });
      return [];
    }
    const vector = `[${numbers.join(",")}]`;
    const rows = await db().$queryRaw<{ roleId: string }[]>`
      SELECT "roleId" FROM "RoleMeaning"
      WHERE "model" = ${MEANING_MODEL} AND 1 - ("vector" <=> ${vector}::vector) >= ${MIN_ALIKE}
      ORDER BY "vector" <=> ${vector}::vector LIMIT ${MAX_FOUND}`;
    return rows.map((r) => r.roleId);
  } catch (e) {
    // Never the typed text: only the error's type
    console.error("[role-meaning]", (e as Error).name, (e as { code?: string }).code ?? "");
    return [];
  }
}
