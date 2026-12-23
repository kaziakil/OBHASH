import "server-only";
import { randomUUID } from "node:crypto";
import type { Prisma } from "@/lib/generated/prisma/client";
import { bigQuery, isTableName, missingSettings, reasonOf, type BigQueryClient, type TextRow } from "@/lib/bigquery/client";
import { db } from "@/lib/prisma";

// The daily job: moves waiting AI text from Neon to BigQuery and erases what learners asked to erase
// (docs/technical/ai-logging-plan.md). It can stop at any point, and the next run carries on:
// - A batch and its rows are marked in Neon before anything is sent, and the BigQuery job ID comes from the batch ID.
//   So a repeated copy adds nothing twice, and an unknown result can be looked up.
// - A batch ends only when BigQuery has a job for it, so a slow old run can't send it later.
// - A table is erased from only after its day, when all its batches have ended. Nothing is added to it by then.
//   New batches always go to today's table.

const MAX_ROWS = 5_000;
const MAX_BYTES = 20_000_000;
/** The route's maxDuration is 60 seconds. Nothing new is sent after RUN_MS; new batches also need NEW_BATCH_MS left. */
const RUN_MS = 48_000;
const NEW_BATCH_MS = 12_000;
/** Longer than a run plus the longest query it can leave behind (QUERY_LIMIT_MS) */
const LEASE = "150 seconds";
const LEASE_ID = "job-lease"; // the AiTextBatch row with status "lease": one run at a time
const ERASE_AT_ONCE = 10;
/** Finding one bad row among 5,000 takes about 13 failed loads. */
const MAX_FAILED_LOADS = 30;

type Tx = Prisma.TransactionClient;
type Batch = { id: string; tableName: string };
type Problem = { step: "copy" | "erase" | "run"; type: string; code: string };

export type CopyReport = {
  /** busy: another run is at work. not_set_up: settings are missing. partial: something is left for the next run. */
  status: "nothing_waiting" | "busy" | "not_set_up" | "done" | "partial";
  missing?: string[];
  copied?: number;
  erased?: number;
  /** Deleted here because it was older than KEEP_DAYS */
  expired?: number;
  /** Rows BigQuery refused even on their own. They stay in Neon and are not tried again. */
  refused?: number;
  problems?: Problem[];
};

const named = (name: string) => Object.assign(new Error(), { name });
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const jobIdOf = (batchId: string) => `ai_text_${batchId}`;

/** Type and code only: messages from the database or BigQuery can quote the text. */
function problem(step: Problem["step"], e: unknown): Problem {
  const { name, code } = (e ?? {}) as { name?: unknown; code?: unknown };
  const found = { step, type: typeof name === "string" ? name.slice(0, 60) : "Error", code: reasonOf(e) || (/^\w{1,40}$/.test(String(code ?? "")) ? String(code) : "") };
  console.error("[ai-logs]", found.step, found.type, found.code);
  return found;
}

const TODAY = `'ai_request_text_' || to_char(now() AT TIME ZONE 'utc', 'YYYYMMDD')`;

/** Erase requests that can be carried out now. The table's day is over and no batch for it is unfinished. */
const ERASABLE = `e."doneAt" IS NULL AND e."tableName" ~ '^ai_request_text_[0-9]{8}$' AND e."tableName" < ${TODAY}
  AND NOT EXISTS (SELECT 1 FROM "AiTextBatch" b WHERE b."status" = 'loading' AND b."tableName" = e."tableName")`;

/** Text of a closed account is not used, so it is not copied. It waits for the account to reopen, or for clearOldText. */
const NOT_CLOSED = `NOT EXISTS (
  SELECT 1 FROM "AiRequestLog" l JOIN "LearnerProfile" p ON p."authUserId" = l."authUserId"
  WHERE l."id" = t."requestId" AND p."deletionRequestedAt" IS NOT NULL)`;

const KEEP_DAYS = 60;

/**
 * Deletes text that waited here longer than we promise to keep any: refused rows, closed accounts, or a job that was down.
 * Safe next to a copy in progress: `finish` lists rows that went missing meanwhile to be erased from BigQuery.
 */
const clearOldText = () => db().$executeRawUnsafe(
  `DELETE FROM "AiRequestText" WHERE "createdAt" < (now() AT TIME ZONE 'utc') - interval '${KEEP_DAYS} days'`);

async function anythingWaiting(): Promise<boolean> {
  const [row] = await db().$queryRawUnsafe<{ waiting: boolean }[]>(`
    SELECT EXISTS (SELECT 1 FROM "AiRequestText" t WHERE t."batchId" IS NULL AND ${NOT_CLOSED})
      OR EXISTS (SELECT 1 FROM "AiTextBatch" WHERE "status" = 'loading')
      OR EXISTS (SELECT 1 FROM "AiTextErase" e WHERE ${ERASABLE}) AS waiting`);
  return row.waiting;
}

/** Returns the lease's end, which also identifies its holder, or null while another run has it. */
async function takeLease(): Promise<string | null> {
  const [row] = await db().$queryRawUnsafe<{ until: string }[]>(`
    INSERT INTO "AiTextBatch" ("id", "tableName", "status", "leaseUntil")
    VALUES ('${LEASE_ID}', '', 'lease', (now() AT TIME ZONE 'utc') + interval '${LEASE}')
    ON CONFLICT ("id") DO UPDATE SET "leaseUntil" = EXCLUDED."leaseUntil"
      WHERE "AiTextBatch"."leaseUntil" IS NULL OR "AiTextBatch"."leaseUntil" < now() AT TIME ZONE 'utc'
    RETURNING "leaseUntil"::text AS until`);
  return row?.until ?? null;
}

class Run {
  copied = 0;
  erased = 0;
  problems: Problem[] = [];
  /** Work was left for the next run */
  more = false;
  /** No new batches in this run: copying had to stop, or released rows would be picked again at once */
  private noNew = false;
  /** BigQuery may still be working for this run, so the lease is left to run out */
  unsure = false;
  private failedLoads = 0;
  /** Batches BigQuery did not confirm. They are kept as they are, and must not stop the others. */
  private readonly held = new Set<string>();
  private readonly endsAt = performance.now() + RUN_MS;

  private readonly lease: string;
  private readonly bq: BigQueryClient;

  constructor(lease: string, bq: BigQueryClient) {
    this.lease = lease;
    this.bq = bq;
  }

  timeLeft = () => this.endsAt - performance.now();

  /** Gives up waiting when the run's time is over. */
  private async inTime<T>(start: () => Promise<T>): Promise<T> {
    if (this.timeLeft() <= 0) throw named("OutOfTime");
    let timer: ReturnType<typeof setTimeout> | undefined;
    const limit = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(named("OutOfTime")), this.timeLeft()); });
    try {
      return await Promise.race([start(), limit]);
    } finally {
      clearTimeout(timer);
    }
  }

  /** Every change in Neon goes through here, so a run that lost its lease can't change anything. */
  private locked<T>(work: (tx: Tx) => Promise<T>): Promise<T> {
    return db().$transaction(async (tx) => {
      const mine = await tx.$queryRaw<unknown[]>`
        SELECT 1 FROM "AiTextBatch" WHERE "id" = ${LEASE_ID} AND "leaseUntil" = ${this.lease}::timestamp FOR SHARE`;
      if (!mine.length) throw named("LeaseLost");
      return work(tx);
    }, { maxWait: 5_000, timeout: 15_000 });
  }

  /**
   * `locked` for one batch, with its remaining rows locked. NOWAIT: a learner erasing chats locks the same rows,
   * and waiting for each other could make their request fail. So this one steps back and tries again.
   */
  private async withRows<T>(batch: Batch, work: (tx: Tx, ids: string[]) => Promise<T>): Promise<T> {
    for (let attempt = 1; ; attempt++) {
      try {
        return await this.locked(async (tx) => {
          const rows = await tx.$queryRaw<{ requestId: string }[]>`
            SELECT "requestId" FROM "AiRequestText" WHERE "batchId" = ${batch.id} ORDER BY "createdAt", "requestId" FOR UPDATE NOWAIT`;
          return work(tx, rows.map((r) => r.requestId));
        });
      } catch (e) {
        const { name } = e as Error;
        if (name === "LeaseLost" || name === "RowsNotConfirmed" || attempt === 5 || this.timeLeft() <= 0) throw e;
        await wait(200 * attempt);
      }
    }
  }

  // ---- Copying

  openBatches = () => db().aiTextBatch.findMany({
    where: { status: "loading" }, orderBy: [{ createdAt: "asc" }, { id: "asc" }], select: { id: true, tableName: true },
  });

  /** Marks waiting rows as a new batch, or returns null when there are none. */
  private newBatch(): Promise<Batch | null> {
    return this.locked(async (tx) => {
      const id = randomUUID();
      const rows = await tx.$executeRawUnsafe(`
        UPDATE "AiRequestText" SET "batchId" = $1 WHERE "requestId" IN (
          SELECT "requestId" FROM (
            SELECT "requestId", row_number() OVER w AS n, sum(size) OVER w AS bytes FROM (
              SELECT "requestId", "createdAt", octet_length("input") + octet_length("output") AS size FROM "AiRequestText" t
              WHERE "batchId" IS NULL AND ${NOT_CLOSED} ORDER BY "createdAt", "requestId" LIMIT ${MAX_ROWS} FOR UPDATE SKIP LOCKED
            ) picked WINDOW w AS (ORDER BY "createdAt", "requestId")
          ) sized WHERE n = 1 OR bytes <= ${MAX_BYTES})`, id);
      if (!rows) return null;
      return this.createBatch(tx, id, rows);
    });
  }

  /** `later`: open batches are handled in this order */
  private async createBatch(tx: Tx, id: string, rows: number, later = 0): Promise<Batch> {
    const [batch] = await tx.$queryRawUnsafe<Batch[]>(`
      INSERT INTO "AiTextBatch" ("id", "tableName", "status", "rows", "createdAt")
      VALUES ($1, ${TODAY}, 'loading', $2::int, (now() AT TIME ZONE 'utc') + $3::int * interval '1 millisecond')
      RETURNING "id", "tableName"`, id, rows, later);
    return batch;
  }

  private async send(batch: Batch): Promise<"sent" | "rejected"> {
    // Rows a learner erased since are not here any more. An empty batch is sent too: that uses up its job ID.
    const rows = await db().aiRequestText.findMany({ where: { batchId: batch.id }, include: { request: true }, orderBy: { createdAt: "asc" } });
    const copied_at = new Date().toISOString();
    return this.inTime(() => this.bq.startLoad(jobIdOf(batch.id), batch.tableName, rows.map(({ requestId, input, output, request }): TextRow => ({
      request_id: requestId, feature: request.feature, model: request.usedModel ?? request.requestedModel, input, output,
      requested_at: request.createdAt.toISOString(), copied_at, environment: request.environment,
    }))));
  }

  /** Copies one batch, or finds out how an earlier try went. Returns false when copying must stop until the next run. */
  private async copy(batch: Batch): Promise<boolean> {
    const jobId = jobIdOf(batch.id);
    let load = await this.inTime(() => this.bq.loadState(jobId));
    if (!load) {
      if ((await this.send(batch)) === "rejected") return this.failed(batch, "invalid");
      load = { state: "running" };
    }
    for (let pause = 300; load?.state === "running"; pause = Math.min(pause * 1.5, 2_000)) {
      await this.inTime(() => wait(pause));
      load = await this.inTime(() => this.bq.loadState(jobId));
    }
    if (!load) throw named("LoadNotFound"); // sent, but not visible yet: looked up again next time
    if (load.state === "failed") return this.failed(batch, load.reason);
    if (load.state === "done") await this.finish(batch, load.rows);
    return true;
  }

  /** The load worked: checks that BigQuery has every row, then clears them here. */
  private async finish(batch: Batch, loaded: number) {
    const ids = await this.inTime(() => this.bq.requestIds(batch.tableName));
    const inTable = new Map<string, number>();
    for (const id of ids ?? []) inTable.set(id, (inTable.get(id) ?? 0) + 1);
    this.copied += await this.withRows(batch, async (tx, waiting) => {
      // A table that is gone (null) had the rows and has expired since, so only the count can be checked.
      const confirmed = ids ? waiting.every((id) => inTable.get(id) === 1) : true;
      if (!confirmed || waiting.length > loaded) throw named("RowsNotConfirmed");
      await tx.$executeRaw`DELETE FROM "AiRequestText" WHERE "requestId" = ANY(${waiting}::text[])`;
      await tx.$executeRaw`UPDATE "AiRequestLog" SET "textTable" = ${batch.tableName} WHERE "id" = ANY(${waiting}::text[])`;
      // Rows that were copied but erased here meanwhile: in the table, but neither waiting nor recorded as copied.
      // The erase request can be missing or name an older table, so it is made sure of here.
      await tx.$executeRaw`
        INSERT INTO "AiTextErase" ("requestId", "tableName")
        SELECT c.id, ${batch.tableName} FROM unnest(${[...inTable.keys()]}::text[]) AS c(id)
        WHERE NOT EXISTS (SELECT 1 FROM "AiRequestText" t WHERE t."requestId" = c.id)
          AND NOT EXISTS (SELECT 1 FROM "AiRequestLog" l WHERE l."id" = c.id AND l."textTable" = ${batch.tableName})
        ON CONFLICT ("requestId") DO UPDATE SET "tableName" = EXCLUDED."tableName", "doneAt" = NULL
          WHERE "AiTextErase"."tableName" <> EXCLUDED."tableName" OR "AiTextErase"."doneAt" IS NOT NULL`;
      await tx.aiTextBatch.update({ where: { id: batch.id }, data: { status: "done", rows: loaded, finishedAt: new Date() }, select: { id: true } });
      return waiting.length;
    });
  }

  /**
   * The load failed for good and added nothing, so its rows need new batch IDs. If the data was the problem, two halves
   * are tried, down to the one bad row. That row keeps its failed batch and is not tried again, but only if other rows
   * did load today: otherwise the table may be the problem. After any other error, all rows wait for the next run.
   */
  private async failed(batch: Batch, reason: string): Promise<boolean> {
    this.failedLoads++;
    this.problems.push(problem("copy", { name: "LoadFailed", errors: [{ reason }] }));
    const badData = reason === "invalid";
    const released = await this.withRows(batch, async (tx, ids) => {
      await tx.aiTextBatch.update({ where: { id: batch.id }, data: { status: "failed", finishedAt: new Date() }, select: { id: true } });
      if (badData && ids.length > 1) {
        const half = Math.ceil(ids.length / 2);
        // Newer rows first. A bad row that is tried daily is among the oldest, so by then others have loaded.
        for (const [i, part] of [ids.slice(half), ids.slice(0, half)].entries()) {
          const { id } = await this.createBatch(tx, randomUUID(), part.length, i);
          await tx.$executeRaw`UPDATE "AiRequestText" SET "batchId" = ${id} WHERE "requestId" = ANY(${part}::text[])`;
        }
        return false;
      }
      if (badData && (await tx.aiTextBatch.count({ where: { tableName: batch.tableName, status: "done", rows: { gt: 0 } } }))) return false;
      await tx.$executeRaw`UPDATE "AiRequestText" SET "batchId" = NULL WHERE "requestId" = ANY(${ids}::text[])`;
      return ids.length > 0;
    });
    if (released) this.more = this.noNew = true;
    return badData && this.failedLoads < MAX_FAILED_LOADS;
  }

  /** Finishes open batches, then, with `fresh`, starts new ones while there is time. */
  async copyAll(fresh: boolean) {
    if (this.noNew) return;
    try {
      for (;;) {
        let batch: Batch | null | undefined = (await this.openBatches()).find((b) => !this.held.has(b.id));
        if (!batch) {
          if (!fresh || this.noNew) return;
          if (this.timeLeft() < NEW_BATCH_MS) { this.more ||= await anythingWaiting(); return; }
          batch = await this.newBatch();
          if (!batch) return;
        }
        try {
          if (!(await this.copy(batch))) { this.more = this.noNew = true; return; }
        } catch (e) {
          if ((e as Error).name !== "RowsNotConfirmed") throw e;
          this.held.add(batch.id);
          this.more = true;
          this.problems.push(problem("copy", e));
        }
      }
    } catch (e) {
      this.noNew = true;
      this.stopped("copy", e);
    }
  }

  // ---- Erasing

  async eraseAll() {
    try {
      const tables = await this.locked((tx) => tx.$queryRawUnsafe<{ tableName: string }[]>(
        `SELECT DISTINCT e."tableName" FROM "AiTextErase" e WHERE ${ERASABLE} ORDER BY 1`));
      const next = tables.map((t) => t.tableName);
      await Promise.all(Array.from({ length: ERASE_AT_ONCE }, async () => {
        for (let table = next.shift(); table; table = next.shift()) await this.erase(table);
      }));
    } catch (e) {
      this.stopped("erase", e);
    }
  }

  private async erase(table: string) {
    try {
      // Rows erased earlier are listed too, so rebuilding can never bring one back.
      const asked = await db().aiTextErase.findMany({ where: { tableName: table }, select: { requestId: true, doneAt: true } });
      await this.inTime(() => this.bq.erase(table, asked.map((a) => a.requestId)));
      const open = asked.flatMap((a) => (a.doneAt ? [] : [a.requestId]));
      this.erased += await this.locked((tx) => tx.$executeRaw`
        UPDATE "AiTextErase" SET "doneAt" = now() AT TIME ZONE 'utc'
        WHERE "requestId" = ANY(${open}::text[]) AND "tableName" = ${table} AND "doneAt" IS NULL`);
    } catch (e) {
      this.unsure = true; // the rebuild may still be going on
      this.stopped("erase", e);
    }
  }

  private stopped(step: Problem["step"], e: unknown) {
    this.more = true;
    if ((e as Error)?.name === "OutOfTime") this.unsure = true;
    this.problems.push(problem(step, e));
  }

  async release() {
    if (this.unsure) return;
    await db().$executeRaw`
      UPDATE "AiTextBatch" SET "leaseUntil" = NULL WHERE "id" = ${LEASE_ID} AND "leaseUntil" = ${this.lease}::timestamp`;
  }
}

/** Runs the daily copy once. Throws only when the database can't be reached or the settings are malformed. */
export async function copyAiText(): Promise<CopyReport> {
  const expired = await clearOldText();
  if (!(await anythingWaiting())) return { status: "nothing_waiting", expired };
  const missing = missingSettings();
  if (missing.length) return { status: "not_set_up", missing, expired };
  const bq = bigQuery();
  const lease = await takeLease();
  if (!lease) return { status: "busy", expired };

  const run = new Run(lease, bq);
  await run.copyAll(false); // first, because an unfinished batch blocks erasing from its table
  await run.eraseAll();
  await run.copyAll(true);

  const [refused, badNames] = await Promise.all([
    db().$queryRaw<{ n: number }[]>`
      SELECT count(*)::int AS n FROM "AiRequestText" t JOIN "AiTextBatch" b ON b."id" = t."batchId" WHERE b."status" = 'failed'`,
    db().aiTextErase.findMany({ where: { doneAt: null }, distinct: ["tableName"], select: { tableName: true } }),
  ]);
  if (badNames.some((e) => !isTableName(e.tableName))) run.problems.push(problem("erase", named("BadTableName")));
  await run.release();
  return {
    status: run.more || run.problems.length ? "partial" : "done",
    copied: run.copied, erased: run.erased, expired, refused: refused[0].n, problems: run.problems,
  };
}
