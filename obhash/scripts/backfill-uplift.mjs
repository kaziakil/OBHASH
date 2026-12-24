// Makes the uplift report for learners who took both tests before reports were saved. Only prints counts unless you
// add --write. Safe to run again: it skips learners who already have a report. A database that is not local needs
// --confirm-production.
import { config } from "dotenv";
import pg from "pg";
import { cvMatch } from "../lib/scoring.ts";

config({ path: [".env.local", ".env"], quiet: true });
const write = process.argv.includes("--write");
const url = process.env.DATABASE_URL_UNPOOLED;
if (!url) throw new Error("DATABASE_URL_UNPOOLED is not set.");
const { hostname } = new URL(url);
if (!["localhost", "127.0.0.1"].includes(hostname) && !process.argv.includes("--confirm-production")) {
  throw new Error(`Stopped: ${hostname} is not a local database. Add --confirm-production if you mean it.`);
}

// The same copy as copyOf() in lib/uplift/server.ts: no answers.
const copyOf = (t) => ({
  takenAt: new Date(t.takenAt).toISOString(), scorePct: t.scorePct, bySkill: t.bySkill,
  integrity: { tabSwitches: t.integrity?.tabSwitches ?? 0, pastes: t.integrity?.pastes ?? 0 },
});
// Dates are saved in UTC without a zone. This adds it, so the computer's own time zone changes nothing.
const test = (t) => `jsonb_build_object('takenAt', to_char(${t}."takenAt", 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'), 'scorePct', ${t}."scorePct", 'bySkill', ${t}."bySkill", 'integrity', ${t}."integrity")`;

const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  const { rows: pairs } = await client.query(`
    SELECT a."learnerId", a."roleId", ${test("a")} AS before, ${test("b")} AS after, a."takenAt" <= b."takenAt" AS ordered,
      a."scoringVersion" = b."scoringVersion" AS comparable, b."scoringVersion" AS version,
      (SELECT count(*)::int FROM "TestSession" s WHERE s."learnerId" = a."learnerId" AND s."roleId" = a."roleId" AND s."form" = 'B' AND s."submittedAt" IS NOT NULL) AS retests
    FROM "TestResult" a JOIN "TestResult" b ON b."learnerId" = a."learnerId" AND b."roleId" = a."roleId" AND b."form" = 'B'
    WHERE a."form" = 'A' AND NOT EXISTS (SELECT 1 FROM "UpliftReport" u WHERE u."learnerId" = a."learnerId" AND u."roleId" = a."roleId")`);
  const { rows: [{ n: lost }] } = await client.query(`
    SELECT count(DISTINCT (s."learnerId", s."roleId"))::int AS n FROM "TestSession" s WHERE s."form" = 'B' AND s."submittedAt" IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM "TestResult" r WHERE r."learnerId" = s."learnerId" AND r."roleId" = s."roleId" AND r."form" = 'B')`);
  const todo = pairs.filter((p) => p.ordered && p.comparable);
  console.log(`${hostname}: ${todo.length} reports to make.`);
  console.log(`  ${todo.filter((p) => p.retests > 1).length} of them took the re-test more than once. They get a report, but should not share it.`);
  console.log(`Skipped: ${pairs.length - todo.length} with a baseline newer than the re-test, or two tests scored in different ways.`);
  console.log(`Submitted re-tests with no saved result: ${lost}.`);
  if (!write) console.log("Nothing was saved. Add --write to make the reports.");

  let made = 0;
  for (const p of write ? todo : []) {
    const { rows: roleSkills } = await client.query(`SELECT "skillId", "importance" FROM "RoleSkill" WHERE "roleId" = $1`, [p.roleId]);
    const { rows: skills } = await client.query(`SELECT "skillId" FROM "LearnerSkill" WHERE "learnerId" = $1`, [p.learnerId]);
    const { rowCount } = await client.query(
      `INSERT INTO "UpliftReport" ("id", "learnerId", "roleId", "before", "after", "cvMatchPct", "scoringVersion")
       VALUES (gen_random_uuid()::text, $1, $2, $3, $4, $5, $6) ON CONFLICT ("learnerId", "roleId") DO NOTHING`,
      [p.learnerId, p.roleId, copyOf(p.before), copyOf(p.after), cvMatch(roleSkills, skills), p.version],
    );
    made += rowCount;
  }
  if (write) console.log(`${made} reports made.`);
} finally {
  await client.end();
}
