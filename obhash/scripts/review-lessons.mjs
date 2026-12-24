// Lists the lessons AI wrote and saves what a person decides about them. A database that is not local needs --confirm-production.
// Usage: node scripts/review-lessons.mjs                     new, reported and hidden lessons
//        node scripts/review-lessons.mjs show <lesson id>
//        node scripts/review-lessons.mjs ok|hide|retire <lesson id>     ok: read by a person and shown (again)
//        node scripts/review-lessons.mjs recheck <lesson id>            removes only its quick check, so AI writes a new one
//        node scripts/review-lessons.mjs rewrite <skill id>             retires the skill's lessons, so AI writes new ones
//        node scripts/review-lessons.mjs link <skill id> <https address> <title> <site name> [minutes]
import { config } from "dotenv";
import pg from "pg";

config({ path: [".env.local", ".env"], quiet: true });
const url = process.env.DATABASE_URL_UNPOOLED;
if (!url) throw new Error("DATABASE_URL_UNPOOLED is not set.");
const { hostname } = new URL(url);
if (!["localhost", "127.0.0.1"].includes(hostname) && !process.argv.includes("--confirm-production")) {
  throw new Error(`Stopped: ${hostname} is not a local database. Add --confirm-production if you mean it.`);
}
const [command = "list", id, ...rest] = process.argv.slice(2).filter((a) => a !== "--confirm-production");
const CHANGES = {
  ok: `UPDATE "Lesson" SET "status" = 'published', "reviewedAt" = now() WHERE "id" = $1`,
  hide: `UPDATE "Lesson" SET "status" = 'hidden' WHERE "id" = $1`,
  retire: `UPDATE "Lesson" SET "status" = 'retired' WHERE "id" = $1`,
};

const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  if (command === "list") {
    const { rows } = await client.query(
      `SELECT l."id", l."skillId", l."kind", l."status", l."title", count(p."reportedAt")::int AS reports
       FROM "Lesson" l LEFT JOIN "LessonProgress" p ON p."lessonId" = l."id" AND p."reportedAt" > coalesce(l."reviewedAt", '-infinity')
       WHERE l."status" <> 'retired' GROUP BY l."id"
       HAVING l."reviewedAt" IS NULL OR l."status" = 'hidden' OR count(p."reportedAt") > 0
       ORDER BY reports DESC, l."skillId", l."position"`);
    console.table(rows);
  } else if (command === "show" && id) {
    const { rows } = await client.query(`SELECT * FROM "Lesson" WHERE "id" = $1`, [id]);
    console.log(rows[0] ?? "No such lesson.");
  } else if (CHANGES[command] && id) {
    const { rowCount } = await client.query(CHANGES[command], [id]);
    console.log(rowCount ? `Saved: ${command}.` : "No such lesson.");
  } else if (command === "recheck" && id) {
    // Who passed the old check keeps the lesson done. Until the new one is there, others can mark the lesson done without it.
    // A run that is writing now holds its draft in memory and would save it over this change. Its lease is about a minute, a rest is longer.
    const busy = await client.query(`SELECT 1 FROM "LessonPrep" p JOIN "Lesson" l ON l."skillId" = p."skillId" WHERE l."id" = $1 AND p."quizAfter" > now() AND p."quizAfter" < now() + interval '70 seconds'`, [id]);
    if (busy.rowCount) throw new Error("A quick check for this skill is being written now. Try again in a minute.");
    await client.query("BEGIN");
    const { rows } = await client.query(`UPDATE "Lesson" SET "quiz" = NULL WHERE "id" = $1 AND "status" = 'published' RETURNING "skillId"`, [id]);
    // The skill gets its tries back. A draft may hold the same bad question, so it goes too.
    if (rows[0]) await client.query(`UPDATE "LessonPrep" SET "quizDraft" = NULL, "quizAfter" = NULL, "quizFailures" = 0, "updatedAt" = now() WHERE "skillId" = $1`, [rows[0].skillId]);
    await client.query("COMMIT");
    console.log(rows[0] ? `Quick check removed. A new one is written when a learner with ${rows[0].skillId} on their path next opens the app.` : "No such lesson, or it is not shown to learners.");
  } else if (command === "rewrite" && id) {
    await client.query("BEGIN");
    const { rowCount } = await client.query(`UPDATE "Lesson" SET "status" = 'retired' WHERE "skillId" = $1 AND "status" <> 'retired'`, [id]);
    await client.query(`DELETE FROM "LessonPrep" WHERE "skillId" = $1`, [id]);
    await client.query("COMMIT");
    console.log(`${rowCount} lessons retired. New ones are written when a learner next needs this skill.`);
  } else if (command === "link" && rest.length >= 3) {
    const [address, title, source, minutes] = rest;
    if (!/^https:\/\/[^/]+\/.+/.test(address)) throw new Error("Give the https address of a page, not a site's home page.");
    await client.query(`INSERT INTO "Resource" ("id", "skillId", "url", "title", "source", "minutes") VALUES (gen_random_uuid(), $1, $2, $3, $4, $5)`, [id, address, title, source, minutes ? Number(minutes) : null]);
    console.log("Saved. Learners see it after the next link check finds that it works. Its site must be in TRUSTED in lib/path/trusted.ts.");
  } else {
    console.log("Unknown command. See the top of this file.");
    process.exitCode = 1;
  }
} finally {
  await client.end();
}
