// Loads the free pages for widely shared skills (data/lessons/shared-links.json) into Resource. Safe to run again: a link
// that is there stays as it is. Learners see a link only after the weekly check (lib/path/links.ts) has opened it once.
// Usage: node scripts/seed-links.mjs [--check] [--confirm-production]     --check: only checks the file, no database
import { readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import { config } from "dotenv";
import pg from "pg";
import { trusted } from "../lib/path/trusted.ts";

// lib/path/allowed.ts is a server file. Only its rule is needed here, so its database import is left out.
registerHooks({
  resolve: (name, context, next) => name === "server-only" || name === "@/lib/prisma"
    ? { url: "data:text/javascript,export const db = null;", shortCircuit: true } : next(name, context),
});
const { mayTeach } = await import("../lib/path/allowed.ts");

const read = async (file) => JSON.parse(await readFile(new URL(`../data/${file}`, import.meta.url), "utf8"));
const { links } = await read("lessons/shared-links.json");
const { skills } = await read("onet-skills.json");
const starter = (await read("lessons/junior-data-analyst.json")).skills.flatMap((s) => s.links.map((l) => ({ skillId: s.skillId, ...l })));

// ---- Check the whole file before anything is written ----
const known = new Map(skills.map((s) => [s.id, s]));
const problems = [], perSkill = {}, seen = new Set();
for (const l of [...starter, ...links]) {
  const key = `${l.skillId} ${l.url}`, skill = known.get(l.skillId);
  if (!skill || !mayTeach({ industry: null, ...skill })) problems.push(`${l.skillId}: no such skill, or it is held back`);
  if (!l.title || !l.source || !trusted(l.url)) problems.push(`${key}: needs a title, a source and a trusted address`);
  if (seen.has(key)) problems.push(`${key}: is there twice`);
  seen.add(key);
  perSkill[l.skillId] = (perSkill[l.skillId] ?? 0) + 1;
}
for (const [id, n] of Object.entries(perSkill)) if (n > 2) problems.push(`${id}: ${n} links, at most 2`);
if (problems.length) throw new Error(`Stopped, nothing was saved:\n- ${problems.join("\n- ")}`);
console.log(`Link file checked: ${links.length} links for ${new Set(links.map((l) => l.skillId)).size} skills.`);
if (process.argv.includes("--check")) process.exit(0);

// ---- Save what is missing ----
config({ path: [".env.local", ".env"], quiet: true });
const url = process.env.DATABASE_URL_UNPOOLED;
if (!url) throw new Error("DATABASE_URL_UNPOOLED is not set.");
const { hostname } = new URL(url);
if (!["localhost", "127.0.0.1"].includes(hostname) && !process.argv.includes("--confirm-production")) {
  throw new Error(`Stopped: ${hostname} is not a local database. Add --confirm-production if you mean it.`);
}
const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  await client.query("BEGIN");
  let added = 0;
  for (const l of links) {
    added += (await client.query(
      `INSERT INTO "Resource" ("id", "skillId", "url", "title", "source") VALUES (gen_random_uuid(), $1, $2, $3, $4) ON CONFLICT ("skillId", "url") DO NOTHING`,
      [l.skillId, l.url, l.title, l.source],
    )).rowCount;
  }
  await client.query("COMMIT");
  console.log(`Links in ${hostname}: ${added} added, ${links.length - added} already there.`);
} catch (e) {
  await client.query("ROLLBACK");
  throw e;
} finally {
  await client.end();
}
