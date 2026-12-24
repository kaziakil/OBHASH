// Fills the RoleMeaning table for the role search by meaning: sends each role's public text to MEANING_MODEL, a PAID model.
// Run after `npm run db:seed`. Safe to run again: only new or changed roles are sent. No learner data is read or sent.
// Usage: node scripts/seed-role-meaning.mjs --check                    how much text there is. No database, no AI
//        node scripts/seed-role-meaning.mjs [--confirm-production]
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { embedMany } from "ai";
import { config } from "dotenv";
import pg from "pg";
import { MEANING_MODEL, MEANING_SIZE, roleText } from "../lib/roles/meaning-text.ts";

const { roles } = JSON.parse(await readFile("data/onet-roles.json", "utf8"));
const all = roles.map((r) => { const text = roleText(r); return { id: r.id, text, hash: createHash("sha256").update(text).digest("hex") }; });
const letters = (list) => list.reduce((n, r) => n + r.text.length, 0);
if (process.argv.includes("--check")) {
  console.log(`${all.length} roles, about ${Math.round(letters(all) / 4000)},000 tokens for ${MEANING_MODEL}.`);
  process.exit(0);
}

config({ path: [".env.local", ".env"], quiet: true });
const url = process.env.DATABASE_URL_UNPOOLED;
if (!url) throw new Error("DATABASE_URL_UNPOOLED is not set.");
if (!process.env.AI_GATEWAY_API_KEY) throw new Error("AI_GATEWAY_API_KEY is not set.");
const { hostname } = new URL(url);
if (!["localhost", "127.0.0.1"].includes(hostname) && !process.argv.includes("--confirm-production")) {
  throw new Error(`Stopped: ${hostname} is not a local database. Add --confirm-production if you mean it.`);
}

const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  const known = new Set((await client.query(`SELECT "roleId", "textHash" FROM "RoleMeaning" WHERE "model" = $1`, [MEANING_MODEL])).rows.map((r) => `${r.roleId} ${r.textHash}`));
  const todo = all.filter((r) => !known.has(`${r.id} ${r.hash}`));
  for (let i = 0; i < todo.length; i += 100) {
    const part = todo.slice(i, i + 100);
    const { embeddings } = await embedMany({ model: MEANING_MODEL, values: part.map((r) => r.text) });
    if (embeddings.length !== part.length || embeddings.some((e) => e.length !== MEANING_SIZE)) throw new Error(`${MEANING_MODEL} did not give ${MEANING_SIZE} numbers for each role.`);
    // Saved part by part, so a stopped run carries on where it was
    await client.query(
      `INSERT INTO "RoleMeaning" ("roleId", "model", "textHash", "vector")
       SELECT x."id", $2, x."hash", x."vector"::vector FROM jsonb_to_recordset($1::jsonb) AS x("id" text, "hash" text, "vector" text)
       ON CONFLICT ("roleId") DO UPDATE SET "model" = EXCLUDED."model", "textHash" = EXCLUDED."textHash", "vector" = EXCLUDED."vector"`,
      [JSON.stringify(part.map((r, n) => ({ id: r.id, hash: r.hash, vector: JSON.stringify(embeddings[n]) }))), MEANING_MODEL],
    );
  }
  console.log(`${todo.length} roles sent and saved to ${hostname}, ${all.length - todo.length} were up to date.`);
} finally {
  await client.end();
}
