// Loads data/onet-roles.json into the Role and RoleSkill tables. Run `seed-skills.mjs` first (db:seed does).
// Safe to run again: it updates roles, replaces each role's skill rows, never deletes a role, and touches no learner data.
// A database that is not local needs --confirm-production.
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

const { version, roles } = JSON.parse(await readFile("data/onet-roles.json", "utf8"));
// Our own rule, not employer demand: the first 3 skills are core, the next 3 important, the rest useful.
const importance = (position) => (position < 3 ? "core" : position < 6 ? "important" : "useful");
// The "Other" role (OTHER_ROLE_ID in lib/roles/shared.ts): no skills, so learners can still finish onboarding when their job isn't listed.
roles.push({ id: "other", title: "Other", onetId: "", onetTitle: "", description: "My role isn't listed. Choose a closer role later to see the skills it needs.", otherTitles: [], tasks: [], skills: [] });
const roleRows = roles.map((r) => ({ id: r.id, title: r.title, description: r.description, onetId: r.onetId, onetTitle: r.onetTitle, otherTitles: r.otherTitles, tasks: r.tasks }));
const skillRows = roles.flatMap((r) => r.skills.map((s, position) => ({ roleId: r.id, skillId: s.id, label: s.name, position, importance: importance(position) })));

const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  await client.query("BEGIN");
  await client.query(
    `INSERT INTO "Role" ("id", "title", "description", "onetId", "onetTitle", "otherTitles", "tasks", "onetVersion")
     SELECT r."id", r."title", r."description", r."onetId", r."onetTitle", ARRAY(SELECT jsonb_array_elements_text(r."otherTitles")), ARRAY(SELECT jsonb_array_elements_text(r."tasks")), $2
     FROM jsonb_to_recordset($1::jsonb) AS r("id" text, "title" text, "description" text, "onetId" text, "onetTitle" text, "otherTitles" jsonb, "tasks" jsonb)
     ON CONFLICT ("id") DO UPDATE SET "title" = EXCLUDED."title", "description" = EXCLUDED."description", "onetId" = EXCLUDED."onetId", "onetTitle" = EXCLUDED."onetTitle",
       "otherTitles" = EXCLUDED."otherTitles", "tasks" = EXCLUDED."tasks", "onetVersion" = EXCLUDED."onetVersion"`,
    [JSON.stringify(roleRows), version],
  );
  await client.query(`DELETE FROM "RoleSkill" WHERE "roleId" = ANY($1)`, [roles.map((r) => r.id)]);
  await client.query(
    `INSERT INTO "RoleSkill" ("roleId", "skillId", "label", "position", "importance")
     SELECT s."roleId", s."skillId", s."label", s."position", s."importance"
     FROM jsonb_to_recordset($1::jsonb) AS s("roleId" text, "skillId" text, "label" text, "position" int, "importance" text)`,
    [JSON.stringify(skillRows)],
  );
  await client.query("COMMIT");
  const { rows } = await client.query(`SELECT (SELECT count(*)::int FROM "Role") AS roles, (SELECT count(*)::int FROM "RoleSkill") AS skills`);
  console.log(`${rows[0].roles} roles and ${rows[0].skills} role skills saved to ${hostname}`);
} catch (e) {
  await client.query("ROLLBACK").catch(() => {});
  throw e;
} finally {
  await client.end();
}
