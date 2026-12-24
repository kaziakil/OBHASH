// Loads the starter lessons (data/lessons/junior-data-analyst.json) into Lesson, and marks each skill as ready so the
// free model never writes them. Safe to run again: a skill that already has lessons, from this file or from AI, is left
// as it is, also when a person retired them. A changed lesson needs new ids, and the old ones retired first
// (scripts/review-lessons.mjs). These lessons are AI-written too, so reviewedAt stays empty until a person reads them.
// Usage: node scripts/seed-lessons.mjs [--check] [--confirm-production]     --check: only checks the file, no database
import { readFile } from "node:fs/promises";
import { config } from "dotenv";
import pg from "pg";
import { readLessonSet } from "../lib/path/lesson-set.ts";
import { readQuiz } from "../lib/path/quiz.ts";
import { trusted } from "../lib/path/trusted.ts";

const ROLE = "junior-data-analyst";
const { roleId, skills } = JSON.parse(await readFile(`data/lessons/${ROLE}.json`, "utf8"));
const { roles } = JSON.parse(await readFile("data/onet-roles.json", "utf8"));
const { forms } = JSON.parse(await readFile(`data/tests/${ROLE}.json`, "utf8"));

// ---- Check the whole file before anything is written ----
const problems = [];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
/** A lesson may not share this many words in a row with a test question, so it gives no test item away */
const RUN = 6;
const runs = (s) => {
  const w = s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim().split(" ");
  return w.slice(0, Math.max(0, w.length - RUN + 1)).map((_, i) => w.slice(i, i + RUN).join(" "));
};
const testRuns = new Set(Object.values(forms).flat().flatMap((q) => [q.prompt, ...(q.options ?? [])]).flatMap(runs));

const needed = (roles.find((r) => r.id === roleId)?.skills ?? []).map((s) => s.id);
const given = skills.map((s) => s.skillId);
if (roleId !== ROLE || !needed.length || needed.toSorted().join() !== given.toSorted().join()) problems.push(`the file has lessons for ${given.join(", ")}, the role needs ${needed.join(", ")}`);
const ids = skills.flatMap((s) => [...s.lessons, s.practice].map((l) => l.id));
if (ids.some((id) => !UUID.test(id)) || new Set(ids).size !== ids.length) problems.push("a lesson id is missing, repeated or not a UUID");

const sets = skills.map(({ skillId, lessons, practice, links }) => {
  // The same check as for lessons the free model writes
  const set = readLessonSet(JSON.stringify({ lessons, practice }), skillId);
  if ("problem" in set) { problems.push(`${skillId}: ${set.problem}`); return null; }
  const rows = set.lessons.map((l, position) => ({ id: [...lessons, practice][position].id, skillId, position, ...l, quiz: [...lessons, practice][position].quiz }));
  for (const r of rows) {
    if (readQuiz(r.quiz).length !== 2 || r.quiz.length !== 2) problems.push(`${skillId}: '${r.title}' needs a quick check with 2 good questions`);
    const texts = [...(r.quiz ?? []).flatMap((q) => [q.prompt, ...q.options]), r.title, r.why, r.body, r.practice ?? "", ...r.checklist, ...(r.coachSteps ?? []).map((s) => s.text)];
    if (texts.some((t) => t.split(/\n{2,}/).some((p) => (p.match(/`/g) ?? []).length % 2))) problems.push(`${skillId}: '${r.title}' has a backtick without a partner in one paragraph`);
    const same = texts.flatMap(runs).find((run) => testRuns.has(run));
    if (same) problems.push(`${skillId}: '${r.title}' repeats a test question: '${same}'`);
  }
  if (links.length > 2 || links.some((l) => !l.title || !l.source || !trusted(l.url))) problems.push(`${skillId}: at most 2 links, each with a title, a source and a trusted address`);
  return { skillId, rows, links };
});
if (problems.length) throw new Error(`Stopped, nothing was saved:\n- ${problems.join("\n- ")}`);
console.log(`Lesson file checked: ${sets.length} skills, ${ids.length} lessons.`);
if (process.argv.includes("--check")) process.exit(0);

// ---- Save what is missing ----
config({ path: [".env.local", ".env"], quiet: true });
const url = process.env.DATABASE_URL_UNPOOLED;
if (!url) throw new Error("DATABASE_URL_UNPOOLED is not set.");
const { hostname } = new URL(url);
if (!["localhost", "127.0.0.1"].includes(hostname) && !process.argv.includes("--confirm-production")) {
  throw new Error(`Stopped: ${hostname} is not a local database. Add --confirm-production if you mean it.`);
}

const columns = ["id", "skillId", "position", "kind", "title", "why", "body", "minutes", "practice", "checklist", "coachSteps", "quiz"];
const insertLesson = `INSERT INTO "Lesson" (${columns.map((c) => `"${c}"`).join(", ")}) VALUES (${columns.map((_, i) => `$${i + 1}`).join(", ")})`;
const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  await client.query("BEGIN");
  const added = [], kept = [];
  let checks = 0;
  // Always in the same order, so two runs at once can't block each other
  for (const { skillId, rows, links } of sets.toSorted((a, b) => (a.skillId < b.skillId ? -1 : 1))) {
    // The same lock the AI writer takes (lib/path/write.ts), so only one of them writes this skill
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`lessons:${skillId}`]);
    const { rows: there } = await client.query(
      `SELECT "status" FROM "Lesson" WHERE ("skillId" = $1 AND "status" <> 'retired') OR "id" = ANY($2)`, [skillId, rows.map((r) => r.id)],
    );
    if (there.length) {
      kept.push(skillId);
      // Lessons that were loaded before there was a quick check get theirs. One that is there is never replaced.
      for (const r of rows) checks += (await client.query(`UPDATE "Lesson" SET "quiz" = $2 WHERE "id" = $1 AND "quiz" IS NULL`, [r.id, JSON.stringify(r.quiz)])).rowCount;
    }
    else {
      for (const r of rows) await client.query(insertLesson, columns.map((c) => ((c === "coachSteps" || c === "quiz") && r[c] ? JSON.stringify(r[c]) : r[c])));
      added.push(skillId);
    }
    // When a person retired every lesson so that AI writes new ones, the skill must not be marked as ready.
    if (!there.length || there.some((l) => l.status !== "retired")) {
      await client.query(
        `INSERT INTO "LessonPrep" ("skillId", "status", "updatedAt") VALUES ($1, 'ready', now())
         ON CONFLICT ("skillId") DO UPDATE SET "status" = 'ready', "leaseUntil" = NULL, "failures" = 0, "updatedAt" = now()
         WHERE "LessonPrep"."status" <> 'ready'`,
        [skillId],
      );
    }
    // Learners see a link only after the weekly check (lib/path/links.ts) has opened it once.
    for (const l of links) {
      await client.query(
        `INSERT INTO "Resource" ("id", "skillId", "url", "title", "source") VALUES (gen_random_uuid(), $1, $2, $3, $4)
         ON CONFLICT ("skillId", "url") DO NOTHING`,
        [skillId, l.url, l.title, l.source],
      );
    }
  }
  await client.query("COMMIT");
  console.log(`Lessons in ${hostname}: added for ${added.join(", ") || "no skill"}.${kept.length ? ` Left as they were: ${kept.join(", ")}.` : ""}${checks ? ` Quick checks added to ${checks} lessons.` : ""}`);
} catch (e) {
  await client.query("ROLLBACK");
  throw e;
} finally {
  await client.end();
}
