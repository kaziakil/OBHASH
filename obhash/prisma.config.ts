import { config } from "dotenv";
import { defineConfig } from "prisma/config";

// Variables already set in the shell win over .env.local, which wins over .env.
config({ path: [".env.local", ".env"], quiet: true });

// Migrations need the direct connection. Empty is fine for `prisma generate`.
const url = process.env.DATABASE_URL_UNPOOLED ?? "";

// .env points at production, and these commands can reset or change a database without a reviewed migration.
const risky = /\b(migrate (dev|reset)|db (push|execute))\b/.test(process.argv.slice(2).join(" "));
const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
if (risky && !local) {
  throw new Error("Stopped: this command only runs against a local database. Set DATABASE_URL_UNPOOLED to a localhost address. Production only gets `npm run db:deploy`.");
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url },
});
