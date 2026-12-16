// Loads data/onet-skills.json into the Skill table. Safe to run again: it updates skills and never deletes any,
// and it touches no learner data. A database that is not local needs --confirm-production.
import { readFile } from "node:fs/promises";
import { config } from "dotenv";
import pg from "pg";

config({ path: [".env.local", ".env"], quiet: true });
const url = process.env.DATABASE_URL_UNPOOLED;
if (!url) throw new Error("DATABASE_URL_UNPOOLED is not set.");
const { hostname } = new URL(url);
if (!["localhost", "127.0.0.1"].includes(hostname) && !process.argv.includes("--confirm-production")) {
  throw new Error(`Stopped: ${hostname} is not a local database. Add --confirm-production if you mean it.`);
}

const { version, skills } = JSON.parse(await readFile("data/onet-skills.json", "utf8"));
const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  const { rowCount } = await client.query(
    `INSERT INTO "Skill" ("id", "name", "kind", "aliases", "industry", "onetId", "onetName", "taxonomyRef", "escoLabel", "occupations", "onetVersion")
     SELECT s."id", s."name", s."kind", ARRAY(SELECT jsonb_array_elements_text(s."aliases")), s."industry", s."onetId", s."onetName", s."taxonomyRef", s."escoLabel", s."occupations", $2
     FROM jsonb_to_recordset($1::jsonb) AS s("id" text, "name" text, "kind" text, "aliases" jsonb, "industry" text, "onetId" text, "onetName" text, "taxonomyRef" text, "escoLabel" text, "occupations" int)
     ON CONFLICT ("id") DO UPDATE SET "name" = EXCLUDED."name", "kind" = EXCLUDED."kind", "aliases" = EXCLUDED."aliases", "industry" = EXCLUDED."industry", "onetId" = EXCLUDED."onetId",
       "onetName" = EXCLUDED."onetName", "taxonomyRef" = EXCLUDED."taxonomyRef", "escoLabel" = EXCLUDED."escoLabel", "occupations" = EXCLUDED."occupations", "onetVersion" = EXCLUDED."onetVersion"`,
    [JSON.stringify(skills), version],
  );
  const { rows } = await client.query(`SELECT "kind", count(*)::int AS n FROM "Skill" GROUP BY 1 ORDER BY 1`);
  console.log(`${rowCount} skills saved to ${hostname}:`, Object.fromEntries(rows.map((r) => [r.kind, r.n])));
} finally {
  await client.end();
}
