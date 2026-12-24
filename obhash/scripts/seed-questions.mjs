// Loads the prepared question sets (data/questions/) into AssessmentQuestion as form A, for every role without a
// handwritten test. AI then only writes form B, when a learner needs it (lib/assessment/generate.ts). A file that has
// form B too gets both. Which 18 questions are used: scripts/question-set.mjs.
// Safe to run again: a loaded role is left alone, unless its file changed. Questions that learners' tests or results
// point at are never replaced: those roles are skipped and named. Only a corrected answer key, scoring note or
// difficulty is updated there, because the question the learner saw stays the same.
// Usage: node scripts/seed-questions.mjs [--check] [--confirm-production]     --check: only checks the files, no database
import { isDeepStrictEqual } from "node:util";
import { config } from "dotenv";
import pg from "pg";
import { readSets } from "./question-set.mjs";

const { sets, handwritten } = await readSets();
const wanted = sets.flatMap((s) => s.rows);
if (new Set(wanted.map((q) => q.id)).size !== wanted.length) throw new Error("Stopped: a question id is used twice.");
console.log(`Question files checked: ${sets.length} roles, ${wanted.length} questions. Handwritten test instead: ${handwritten.join(", ")}.`);
if (process.argv.includes("--check")) process.exit(0);

config({ path: [".env.local", ".env"], quiet: true });
const url = process.env.DATABASE_URL_UNPOOLED;
if (!url) throw new Error("DATABASE_URL_UNPOOLED is not set.");
const { hostname } = new URL(url);
if (!["localhost", "127.0.0.1"].includes(hostname) && !process.argv.includes("--confirm-production")) {
  throw new Error(`Stopped: ${hostname} is not a local database. Add --confirm-production if you mean it.`);
}

const columns = Object.keys(wanted[0]);
const quoted = columns.map((c) => `"${c}"`).join(", ");
/** What the learner sees and what it counts for. With these unchanged, a new key, scoring note or difficulty is a correction. */
const shown = ({ answerIndex, rubric, difficulty, ...rest }) => { void answerIndex; void rubric; void difficulty; return rest; };

const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  await client.query("BEGIN");
  await client.query("SET LOCAL lock_timeout = '15s'");
  const ids = sets.map((s) => s.roleId);
  // No test may start or be saved between the look at who uses a role's questions and their replacement.
  await client.query(`LOCK TABLE "TestSession", "TestResult" IN SHARE MODE`);
  // The same lock the AI writer takes for a role, so it can't start on one meanwhile
  await client.query("SELECT pg_advisory_xact_lock(hashtext('assessment:' || id)) FROM unnest($1::text[]) AS id", [ids]);

  const saved = Map.groupBy((await client.query(`SELECT ${quoted} FROM "AssessmentQuestion" WHERE "roleId" = ANY($1) ORDER BY "form", "position"`, [ids])).rows, (r) => r.roleId);
  const used = new Set((await client.query(`SELECT "roleId" FROM "TestSession" UNION SELECT "roleId" FROM "TestResult"`)).rows.map((r) => r.roleId));
  const writing = new Set((await client.query(`SELECT "roleId" FROM "AssessmentPrep" WHERE "leaseUntil" > now()`)).rows.map((r) => r.roleId));

  const load = [], correct = [], inUse = [], busy = [];
  let same = 0, replaced = 0;
  for (const { roleId, rows } of sets) {
    const forms = new Set(rows.map((r) => r.form));
    const all = saved.get(roleId) ?? [];
    const have = all.filter((r) => forms.has(r.form)).map((r) => ({ ...r })); // a form B from AI is not in the file
    if (isDeepStrictEqual(have, rows)) same++;
    else if (isDeepStrictEqual(have.map(shown), rows.map(shown))) correct.push(...rows.filter((r, i) => !isDeepStrictEqual(r, have[i])));
    else if (writing.has(roleId)) busy.push(roleId);
    else if (all.length && used.has(roleId)) inUse.push(roleId);
    else { load.push({ roleId, rows }); if (all.length) replaced++; }
  }

  const loadIds = load.map((s) => s.roleId);
  // Both forms go: an old form B would not match the new form A. Without a prep row the app works out the state itself.
  await client.query(`DELETE FROM "AssessmentQuestion" WHERE "roleId" = ANY($1)`, [loadIds]);
  await client.query(`DELETE FROM "AssessmentPrep" WHERE "roleId" = ANY($1)`, [loadIds]);
  await client.query(
    `INSERT INTO "AssessmentQuestion" (${quoted})
     SELECT q."id", q."roleId", q."form", q."position", q."batch", q."skillId", q."type", q."prompt", ARRAY(SELECT o FROM jsonb_array_elements_text(q."options") WITH ORDINALITY AS t(o, n) ORDER BY n), q."answerIndex", q."rubric", q."points", q."difficulty"
     FROM jsonb_to_recordset($1::jsonb) AS q("id" text, "roleId" text, "form" text, "position" int, "batch" int, "skillId" text, "type" text, "prompt" text, "options" jsonb, "answerIndex" int, "rubric" text, "points" int, "difficulty" int)`,
    [JSON.stringify(load.flatMap((s) => s.rows))],
  );
  await client.query(
    `UPDATE "AssessmentQuestion" AS a SET "answerIndex" = q."answerIndex", "rubric" = q."rubric", "difficulty" = q."difficulty"
     FROM jsonb_to_recordset($1::jsonb) AS q("id" text, "answerIndex" int, "rubric" text, "difficulty" int) WHERE a."id" = q."id"`,
    [JSON.stringify(correct)],
  );
  await client.query("COMMIT");

  console.log(`${load.length} roles loaded to ${hostname} (${replaced} of them had unused questions, now replaced), ${same} already loaded, ${correct.length} answer keys, scoring notes or difficulties corrected.`);
  if (inUse.length) console.log(`Skipped, learners already use the questions these ${inUse.length} roles have: ${inUse.join(", ")}`);
  if (busy.length) console.log(`Skipped, AI is writing for these ${busy.length} roles right now: ${busy.join(", ")}`);
} catch (e) {
  await client.query("ROLLBACK").catch(() => {});
  throw e;
} finally {
  await client.end();
}
