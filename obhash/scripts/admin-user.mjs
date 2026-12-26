// Makes an admin for /admin, gives one a new password, or switches one off. Touches no learner data.
// Usage: node scripts/admin-user.mjs add|disable name@example.com [--confirm-production]
import { randomBytes, randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { config } from "dotenv";
import pg from "pg";

const [action, given] = process.argv.slice(2);
const email = given?.trim().toLowerCase();
if (!["add", "disable"].includes(action) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email ?? "")) {
  console.error("Usage: node scripts/admin-user.mjs add|disable name@example.com [--confirm-production]");
  process.exit(1);
}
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
  const password = randomBytes(18).toString("base64url"); // 24 characters
  let id;
  if (action === "add") {
    ({ rows: [{ id }] } = await client.query(
      `INSERT INTO "AdminUser" ("id", "name", "email", "emailVerified", "role") VALUES ($1, $2, $2, true, 'admin')
       ON CONFLICT ("email") DO UPDATE SET "role" = 'admin', "banned" = false, "updatedAt" = now() RETURNING "id"`, [randomUUID(), email]));
    await client.query(`DELETE FROM "AdminAccount" WHERE "userId" = $1`, [id]);
    await client.query(`INSERT INTO "AdminAccount" ("id", "accountId", "providerId", "userId", "password") VALUES ($1, $2, 'credential', $2, $3)`,
      [randomUUID(), id, await hashPassword(password)]);
  } else {
    ({ rows: [{ id } = {}] } = await client.query(`UPDATE "AdminUser" SET "banned" = true, "updatedAt" = now() WHERE "email" = $1 RETURNING "id"`, [email]));
    if (!id) throw new Error("There is no admin with this email.");
  }
  await client.query(`DELETE FROM "AdminSession" WHERE "userId" = $1`, [id]);
  await client.query("COMMIT");
  console.log(action === "add" ? `Admin ${email} in ${hostname}. Password, shown only once: ${password}` : `Admin ${email} is switched off in ${hostname}.`);
} catch (e) {
  await client.query("ROLLBACK");
  throw e;
} finally {
  await client.end();
}
