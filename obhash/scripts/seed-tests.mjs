// Loads the handwritten test (data/tests/junior-data-analyst.json) into AssessmentQuestion, and marks the role's test
// as ready so AI never writes questions for it. Safe to run again: it only adds what is missing.
// Old results point at questions by id, so a changed question needs a new id: this then takes the old one out of use
// (retiredAt) and puts the new one in its place. Tests and results that hold the old one can still read it. It stops,
// and saves nothing, when a question changed but kept its id. A question that the AI check took out after a report, and
// the one written in its place, are left as they are. A database that is not local needs --confirm-production.
import { readFile } from "node:fs/promises";
import { isDeepStrictEqual } from "node:util";
import { config } from "dotenv";
import pg from "pg";
import { removedPosition } from "../lib/assessment/blind-check.ts";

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

  const read = async () => (await client.query(`SELECT ${quoted}, "retiredAt" FROM "AssessmentQuestion" WHERE "roleId" = $1 OR "id" = ANY($2)`, [roleId, wanted.map((q) => q.id)])).rows;
  const saved = await read();
  const active = saved.filter((r) => !r.retiredAt), have = new Set(saved.map((r) => r.id));
  const byId = new Map(wanted.map((q) => [q.id, q]));
  const changed = active.filter(({ retiredAt, ...r }) => { void retiredAt; return byId.has(r.id) && !isDeepStrictEqual(r, byId.get(r.id)); }).map((r) => r.id);
  if (changed.length) throw new Error(`Stopped: these saved questions differ from the file: ${changed.join(", ")}. Give a changed question a new id.`);

  const missing = wanted.filter((q) => !have.has(q.id));
  const at = (r) => `${r.form} ${r.position}`;
  // Not in the file any more, or written by AI in a place that has a new question in the file
  const inFile = new Map(wanted.map((q) => [at(q), q]));
  const old = active.filter((r) => !byId.has(r.id) && !(inFile.has(at(r)) && have.has(inFile.get(at(r)).id)));
  const taken = { A: [], B: [] };
  for (const r of saved) if (r.position < 0) taken[r.form].push(r.position);
  for (const r of old) {
    const position = removedPosition(r.position, taken[r.form]);
    taken[r.form].push(position);
    await client.query(`UPDATE "AssessmentQuestion" SET "retiredAt" = now(), "position" = $2 WHERE "id" = $1`, [r.id, position]);
  }
  for (const q of missing) {
    await client.query(
      `INSERT INTO "AssessmentQuestion" (${quoted}) VALUES (${columns.map((_, i) => `$${i + 1}`).join(", ")})`,
      columns.map((c) => q[c]),
    );
  }
  const now = (await read()).filter((r) => !r.retiredAt);
  const count = (form) => now.filter((r) => r.form === form).length;
  const full = count("A") === FORM_SIZE && count("B") === FORM_SIZE;
  // After a report the check may just have taken a question out: then the app itself fills the gap.
  if (!full && !saved.some((r) => r.retiredAt)) throw new Error(`Stopped: expected ${FORM_SIZE} + ${FORM_SIZE} questions, found ${count("A")} + ${count("B")}.`);
  if (full) {
    await client.query(
      `INSERT INTO "AssessmentPrep" ("roleId", "status", "updatedAt") VALUES ($1, 'ready', now())
       ON CONFLICT ("roleId") DO UPDATE SET "status" = 'ready', "leaseUntil" = NULL, "failures" = 0, "updatedAt" = now()
       WHERE "AssessmentPrep"."status" <> 'ready'`,
      [roleId],
    );
  }
  await client.query("COMMIT");
  console.log(`${missing.length} test questions added to ${hostname}, ${old.length} old ones taken out of use: ${roleId} has ${count("A")} + ${count("B")}${full ? ", ready" : ""}.`);
} catch (e) {
  await client.query("ROLLBACK");
  throw e;
} finally {
  await client.end();
}
