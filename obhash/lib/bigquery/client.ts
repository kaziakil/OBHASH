import "server-only";
import { BigQuery } from "@google-cloud/bigquery";
import { getVercelOidcToken } from "@vercel/oidc";
import { ExternalAccountClient } from "google-auth-library";

// The few BigQuery calls the daily copy needs (docs/technical/ai-logging-plan.md). The free version has no streaming, DELETE or MERGE.

const NAMES = [
  "GCP_PROJECT_ID", "GCP_PROJECT_NUMBER", "GCP_SERVICE_ACCOUNT_EMAIL", "GCP_WORKLOAD_IDENTITY_POOL_ID",
  "GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID", "BIGQUERY_DATASET", "BIGQUERY_LOCATION",
] as const;

/** Google stops a query after this. The job's lease must outlast it (lib/bigquery/copy.ts). */
export const QUERY_LIMIT_MS = 60_000;

/** Used only if a table has no expiry date, which the free version always sets */
const KEEP_MS = 60 * 24 * 3_600_000;

export type TextRow = {
  request_id: string; feature: string; model: string; input: string; output: string;
  requested_at: string; copied_at: string; environment: string;
};

// Nothing is REQUIRED: rebuilding a table drops that.
const SCHEMA = {
  fields: [
    { name: "request_id", type: "STRING" }, { name: "feature", type: "STRING" }, { name: "model", type: "STRING" },
    { name: "input", type: "STRING" }, { name: "output", type: "STRING" },
    { name: "requested_at", type: "TIMESTAMP" }, { name: "copied_at", type: "TIMESTAMP" }, { name: "environment", type: "STRING" },
  ] satisfies { name: keyof TextRow; type: string }[],
};

export type LoadState = { state: "running" } | { state: "done"; rows: number } | { state: "failed"; reason: string };

/** Names of the settings that are missing or empty */
export const missingSettings = (): string[] => NAMES.filter((n) => !process.env[n]);

const TABLE = /^ai_request_text_\d{8}$/;
export const isTableName = (name: string) => TABLE.test(name);

type ApiError = { code?: unknown; errors?: { reason?: unknown }[] } | null | undefined;

const httpCode = (e: unknown) => (e as ApiError)?.code;

/** BigQuery's short reason, such as "quotaExceeded". Never its message: that can quote the text. */
export function reasonOf(e: unknown): string {
  const reason = (e as ApiError)?.errors?.[0]?.reason;
  return typeof reason === "string" && /^\w{1,60}$/.test(reason) ? reason : "";
}

/** Call only when missingSettings() is empty. */
export function bigQuery() {
  const env = Object.fromEntries(NAMES.map((n) => [n, process.env[n] ?? ""])) as Record<(typeof NAMES)[number], string>;
  const { GCP_PROJECT_ID: projectId, BIGQUERY_LOCATION: location, BIGQUERY_DATASET: datasetId } = env;
  // Both go into SQL as names, which can't be query parameters.
  if (!/^[a-z][a-z0-9-]{4,61}[a-z0-9]$/.test(projectId) || !/^\w{1,1024}$/.test(datasetId)) {
    throw Object.assign(new Error(), { name: "BadBigQuerySettings" });
  }

  // Vercel's short-lived token is exchanged for one of the service account, so there is no key: https://vercel.com/docs/oidc/gcp
  const authClient = ExternalAccountClient.fromJSON({
    type: "external_account",
    audience: `//iam.googleapis.com/projects/${env.GCP_PROJECT_NUMBER}/locations/global/workloadIdentityPools/${env.GCP_WORKLOAD_IDENTITY_POOL_ID}/providers/${env.GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID}`,
    subject_token_type: "urn:ietf:params:oauth:token-type:jwt",
    token_url: "https://sts.googleapis.com/v1/token",
    service_account_impersonation_url: `https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${env.GCP_SERVICE_ACCOUNT_EMAIL}:generateAccessToken`,
    subject_token_supplier: { getSubjectToken: () => getVercelOidcToken() },
    scopes: ["https://www.googleapis.com/auth/bigquery"],
  });
  if (!authClient) throw Object.assign(new Error(), { name: "BadBigQuerySettings" });

  const bq = new BigQuery({ projectId, location, authClient });
  const dataset = bq.dataset(datasetId, { location });
  const checked = (name: string) => {
    if (!isTableName(name)) throw Object.assign(new Error(), { name: "BadTableName" });
    return name;
  };
  const sqlName = (name: string) => `\`${projectId}.${datasetId}.${checked(name)}\``;
  const query = async (sql: string, params?: { ids: string[] }): Promise<unknown[]> => {
    const [rows] = await bq.query({
      query: sql, location, useQueryCache: false, jobTimeoutMs: QUERY_LIMIT_MS, ...(params && { params, types: { ids: ["STRING"] } }),
    });
    return rows;
  };

  /** The table's expiry in ms, or null if there is no such table. Throws if the dataset is missing: that is a wrong setting. */
  const expiryOf = async (table: string): Promise<number | null> => {
    try {
      const [meta] = await dataset.table(checked(table)).getMetadata();
      return Number(meta.expirationTime) || Date.now() + KEEP_MS;
    } catch (e) {
      if (httpCode(e) !== 404) throw e;
      const [exists] = await dataset.exists();
      if (!exists) throw Object.assign(new Error(), { name: "DatasetNotFound" });
      return null;
    }
  };

  return {
    /** How a load went, or null if BigQuery has never seen this job ID. */
    async loadState(jobId: string): Promise<LoadState | null> {
      try {
        const [job] = await bq.job(jobId, { location }).getMetadata();
        if (job.status?.state !== "DONE") return { state: "running" };
        if (job.status.errorResult) return { state: "failed", reason: reasonOf({ errors: [job.status.errorResult] }) };
        return { state: "done", rows: Number(job.statistics?.load?.outputRows ?? 0) };
      } catch (e) {
        if (httpCode(e) === 404) return null;
        throw e;
      }
    },

    /**
     * Starts a load of all rows or none. BigQuery accepts a job ID once, so sending the same one again adds nothing.
     * "rejected": BigQuery refused the data itself, and there is no job.
     */
    async startLoad(jobId: string, table: string, rows: TextRow[]): Promise<"sent" | "rejected"> {
      try {
        await new Promise<void>((resolve, reject) => {
          dataset.table(checked(table), { location }).createWriteStream({
            jobId, sourceFormat: "NEWLINE_DELIMITED_JSON", schema: SCHEMA, maxBadRecords: 0,
            createDisposition: "CREATE_IF_NEEDED", writeDisposition: "WRITE_APPEND",
          }).on("job", () => resolve()).on("error", reject).end(rows.map((r) => JSON.stringify(r) + "\n").join("") || "\n");
        });
      } catch (e) {
        if (httpCode(e) === 409) return "sent"; // by an earlier try
        if (httpCode(e) === 413 || (httpCode(e) === 400 && reasonOf(e) === "invalid")) return "rejected";
        throw e;
      }
      return "sent";
    },

    /** Every request ID in the table, or null if there is no such table. */
    async requestIds(table: string): Promise<string[] | null> {
      if ((await expiryOf(table)) === null) return null;
      return ((await query(`SELECT request_id FROM ${sqlName(table)}`)) as { request_id: string }[]).map((r) => r.request_id);
    },

    /**
     * Rebuilds the table without these rows and keeps its expiry date. Returns once BigQuery confirms they are gone;
     * an expired table has nothing left to erase.
     */
    async erase(table: string, ids: string[]): Promise<void> {
      const expires = await expiryOf(table);
      if (expires === null) return;
      const name = sqlName(table);
      const left = async () => {
        const [row] = (await query(`SELECT COUNT(*) AS n FROM ${name} WHERE request_id IN UNNEST(@ids)`, { ids })) as { n: unknown }[];
        return Number(row?.n);
      };
      if ((await left()) === 0) return;
      await query(
        `CREATE OR REPLACE TABLE ${name} OPTIONS(expiration_timestamp=TIMESTAMP "${new Date(expires).toISOString()}") AS `
        + `SELECT * FROM ${name} WHERE request_id NOT IN UNNEST(@ids)`, { ids },
      );
      if ((await left()) !== 0) throw Object.assign(new Error(), { name: "RowsNotErased" });
    },
  };
}

export type BigQueryClient = ReturnType<typeof bigQuery>;
