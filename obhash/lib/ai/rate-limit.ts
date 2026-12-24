import "server-only";
import { db } from "@/lib/prisma";
import { MEANING_MODEL } from "@/lib/roles/meaning-text";

// The free AI Gateway models allow a few requests a minute for the whole account, shared by every server instance,
// the CV reader and the assistant. Each request is logged in Postgres (AiRequest) and checked against a rolling
// one-minute window before it is sent, so we pick a model with room or wait for a slot instead of sending a request
// that is bound to fail. The check runs under a per-model lock, so two servers can't both take the last slot.

export const NEMOTRON = "nvidia/nemotron-3.5-lightning-free";
export const FLINT = "recursive/flint-v1.1";

/** Requests per rolling minute. Nemotron's is from the gateway's 429 message; Flint's is assumed the same. The paid search model's is our own, against misuse. */
const LIMITS: Record<string, number> = { [NEMOTRON]: 5, [FLINT]: 5, [MEANING_MODEL]: 60 };
const WINDOW_MS = 60_000;

type Slot = { ok: true } | { ok: false; retryInMs: number };

/** Takes one request slot for the model, or says how long until one frees up. */
async function take(model: string, keepFree: number): Promise<Slot> {
  const limit = (LIMITS[model] ?? 5) - keepFree;
  return db().$transaction(async (tx) => {
    // Held until the transaction ends; hashtext turns the model name into the lock's number.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"ai:" + model}))`;
    await tx.$executeRaw`DELETE FROM "AiRequest" WHERE "model" = ${model} AND "at" < now() - interval '60 seconds'`;
    const rows = await tx.$queryRaw<{ n: number; oldest: Date | null }[]>`
      SELECT count(*)::int AS n, min("at") AS oldest FROM "AiRequest" WHERE "model" = ${model}`;
    const { n, oldest } = rows[0];
    if (n < limit) {
      await tx.$executeRaw`INSERT INTO "AiRequest" ("model") VALUES (${model})`;
      return { ok: true } as const;
    }
    // The database clock decides the window, so read "now" from it too.
    const [{ now }] = await tx.$queryRaw<{ now: Date }[]>`SELECT now() AS now`;
    return { ok: false, retryInMs: Math.max(0, (oldest?.getTime() ?? now.getTime()) + WINDOW_MS - now.getTime()) + 50 } as const;
  });
}

/**
 * The first of `models` (in order of preference) with a free slot, taking that slot. When all are full, waits for the
 * earliest slot if it frees up within `waitMs`; otherwise returns null. If the database can't be reached, the first
 * model is returned unchecked, so a database problem never blocks AI features.
 * `keepFree`: slots to leave for others. Work that no learner is waiting for sets it, so it never holds up someone who is.
 */
export async function pickModel(models: readonly string[], waitMs = 0, keepFree = 0): Promise<string | null> {
  const deadline = Date.now() + waitMs;
  try {
    for (;;) {
      let soonest: { model: string; inMs: number } | null = null;
      for (const model of models) {
        const slot = await take(model, keepFree);
        if (slot.ok) return model;
        if (!soonest || slot.retryInMs < soonest.inMs) soonest = { model, inMs: slot.retryInMs };
      }
      if (!soonest || Date.now() + soonest.inMs > deadline) return null;
      await new Promise((r) => setTimeout(r, soonest.inMs));
    }
  } catch (e) {
    console.error("[ai-limit] check failed, sending unchecked:", (e as Error).name, (e as { code?: string }).code ?? "");
    return models[0] ?? null;
  }
}
