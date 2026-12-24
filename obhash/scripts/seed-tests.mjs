// Loads the handwritten test (data/tests/junior-data-analyst.json) into AssessmentQuestion, and marks the role's test
// as ready so AI never writes questions for it. Safe to run again: it only adds missing questions. It stops, and saves
// nothing, when a saved question differs from the file: old results point at questions by id, so a changed question
// needs a new id. A question that the AI check took out after a report (retiredAt) and the one written in its place are
// left as they are. A database that is not local needs --confirm-production.
import { readFile } from "node:fs/promises";
import { isDeepStrictEqual } from "node:util";
import { config } from "dotenv";
import pg from "pg";

config({ path: [".env.local", ".env"], quiet: true });
const url = process.env.DATABASE_URL_UNPOOLED;
if (!url) throw new Error("DATABASE_URL_UNPOOLED is not set.");
const { hostname } = new URL(url);
if (!["localhost", "127.0.0.1"].includes(hostname) && !process.argv.includes("--confirm-production")) {
  throw new Error(`Stopped: ${hostname} is not a local database. Add --confirm-production if you mean it.`);
}

const FORM_SIZE = 18; // the same as FORM_SIZE in lib/assessment/plan.ts
const { roleId, forms } = JSON.parse(await readFile("data/tests/junior-data-analyst.json", "utf8"));
// Options keep the file's order: saved answers are positions in this list.
const wanted = Object.entries(forms).flatMap(([form, questions]) => questions.map((q, position) => ({
  id: q.id, roleId, form, position, batch: 0, skillId: q.skillId, type: q.type, prompt: q.prompt,
  options: q.options ?? [], answerIndex: q.answerIndex ?? null, rubric: q.rubric ?? null, points: q.points,
})));
const columns = Object.keys(wanted[0]);
const quoted = columns.map((c) => `"${c}"`).join(", ");

const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  await client.query("BEGIN");
  // The same lock the AI writer takes (lib/assessment/generate.ts), so it can't start on this role meanwhile
  await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`assessment:${roleId}`]);

  const retired = new Set((await client.query(`SELECT "id" FROM "AssessmentQuestion" WHERE "roleId" = $1 AND "retiredAt" IS NOT NULL`, [roleId])).rows.map((r) => r.id));
  const read = async () => (await client.query(
    `SELECT ${quoted} FROM "AssessmentQuestion" WHERE ("roleId" = $1 OR "id" = ANY($2)) AND "retiredAt" IS NULL`, [roleId, wanted.map((q) => q.id)],
  )).rows;
  const byId = new Map(wanted.map((q) => [q.id, q]));
  const saved = await read();
  const replaced = (r) => wanted.some((q) => retired.has(q.id) && q.form === r.form && q.position === r.position);
  const extra = saved.filter((r) => !byId.has(r.id) && !replaced(r)).map((r) => r.id);
  if (extra.length) throw new Error(`Stopped: ${roleId} has questions that are not in the file: ${extra.join(", ")}`);
  const changed = saved.filter((r) => !isDeepStrictEqual({ ...r }, byId.get(r.id))).map((r) => r.id);
  if (changed.length) throw new Error(`Stopped: these saved questions differ from the file: ${changed.join(", ")}. Give a changed question a new id.`);

  const have = new Set([...retired, ...saved.map((r) => r.id)]);
  const missing = wanted.filter((q) => !have.has(q.id));
  for (const q of missing) {
    await client.query(
      `INSERT INTO "AssessmentQuestion" (${quoted}) VALUES (${columns.map((_, i) => `$${i + 1}`).join(", ")})`,
      columns.map((c) => q[c]),
    );
  }
  await client.query(
    `INSERT INTO "AssessmentPrep" ("roleId", "status", "updatedAt") VALUES ($1, 'ready', now())
     ON CONFLICT ("roleId") DO UPDATE SET "status" = 'ready', "leaseUntil" = NULL, "failures" = 0, "updatedAt" = now()
     WHERE "AssessmentPrep"."status" <> 'ready' AND NOT $2::boolean`,
    [roleId, retired.size > 0],
  );

  const now = await read();
  const count = (form) => now.filter((r) => r.form === form).length;
  const { rows: [prep] } = await client.query(`SELECT "status" FROM "AssessmentPrep" WHERE "roleId" = $1`, [roleId]);
  // With a question taken out, the app itself fills the gap.
  if (!retired.size && (count("A") !== FORM_SIZE || count("B") !== FORM_SIZE || prep?.status !== "ready")) {
    throw new Error(`Stopped: expected ${FORM_SIZE} + ${FORM_SIZE} questions and a ready test, found ${count("A")} + ${count("B")} and ${prep?.status}.`);
  }
  await client.query("COMMIT");
  console.log(`${missing.length} test questions added to ${hostname}: ${roleId} has ${count("A")} + ${count("B")}, ready.`);
} catch (e) {
  await client.query("ROLLBACK");
  throw e;
} finally {
  await client.end();
}
