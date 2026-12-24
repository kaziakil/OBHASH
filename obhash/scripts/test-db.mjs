// Runs the real server code (lib/...) in tests, on an empty Postgres that lives in this process's memory (PGlite), with the
// tables from prisma/migrations. Import this file first. Used by check-sharing.mjs and check-test-session-db.mjs.
//
// What it can't prove: there is one connection, so requests "at once" take turns and never truly overlap. Locks between
// servers, waiting, deadlocks and speed are not tested, and PGlite can differ from the Postgres we use in production.
//
// It can't reach a real database: every setting (DATABASE_URL, keys) is removed from the process, lib/prisma.ts is replaced and
// throws if it is loaded, and all network connections throw.
import { readdirSync, readFileSync, existsSync, statSync } from "node:fs";
import { registerHooks } from "node:module";
import net from "node:net";
import { fileURLToPath } from "node:url";
import { after as afterTests } from "node:test";
import { PGlite, types as pgTypes } from "@electric-sql/pglite";
import { vector } from "@electric-sql/pglite/vector";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import { prepareValue } from "pg/lib/utils.js";
import ts from "typescript";

const KEEP = /^(PATH|HOME|TMPDIR|TZ|LANG|TERM|FORCE_COLOR|NO_COLOR|NODE_TEST_CONTEXT)$/;
for (const name of Object.keys(process.env)) if (!KEEP.test(name)) delete process.env[name];

const refuse = (what) => () => { throw new Error(`Tests may not use the network (${what})`); };
net.Socket.prototype.connect = refuse("socket");
globalThis.fetch = refuse("fetch");

const ROOT = new URL("../", import.meta.url);
const REAL_PRISMA = new URL("lib/prisma.ts", ROOT).href;

// ---- What tests control ----
/** The signed-in user, or null */
let user = null;
export const signIn = (id, name = "") => { user = id && { id, name }; };
/** Work that the code hands to after(): it runs only when a test asks for it */
let later = [];
export const dropLater = () => { later = []; };
export async function runLater() { const work = later; later = []; for (const f of work) await (typeof f === "function" ? f() : f); }
/** The AI's reply to one request. Without one, any request to AI is an error. */
let ai = null;
export const setAi = (reply) => { ai = reply; };
/** The numbers AI gives for a text. Without this, a request for them is an error. */
let numbers = null;
export const setEmbed = (reply) => { numbers = reply; };

let client;
globalThis.testDb = {
  db: () => client,
  getSession: async () => ({ data: user && { user } }),
  after: (work) => { later.push(work); },
  embed: async (request) => {
    if (!numbers) throw new Error("This test did not expect a request to AI");
    return { embedding: await numbers(request.value), usage: { tokens: 1 } };
  },
  generateText: async (request) => {
    if (!ai) throw new Error("This test did not expect a request to AI");
    return { text: await ai(request), usage: { inputTokens: 1, outputTokens: 1, totalTokens: 2 }, finishReason: "stop", response: { modelId: request.model } };
  },
};

/** Turns a switch on or off: it is a constant in the source, and the hook below makes it a variable */
export const setSwitch = (name, open) => globalThis.testDb[name](open);
export const setSharing = (open) => setSwitch("SHARING_OPEN", open);

const STUBS = {
  "server-only": "",
  "next/server": "export const after = globalThis.testDb.after;",
  ai: "export const { generateText, embed } = globalThis.testDb;",
  "next/cache": "export const cacheLife = () => {};",
  "@/lib/prisma": "export const db = globalThis.testDb.db;",
  "@/lib/auth/server": "export const auth = { getSession: globalThis.testDb.getSession };",
};

const SWITCHES = { "/lib/uplift/shared.ts": "SHARING_OPEN", "/lib/roles/meaning-text.ts": "MEANING_SEARCH_OPEN" };
const isFile = (url) => existsSync(url) && statSync(url).isFile();

registerHooks({
  resolve(name, context, next) {
    if (name in STUBS) return { url: `stub:${name}`, format: "module", shortCircuit: true };
    const ours = context.parentURL?.startsWith(ROOT.href) && !context.parentURL.includes("/node_modules/");
    if (ours && /^(@\/|\.)/.test(name)) {
      const base = name.startsWith("@/") ? new URL(name.slice(2), ROOT).href : new URL(name, context.parentURL).href;
      const found = ["", ".ts", ".tsx", "/index.ts"].map((end) => base + end).find((url) => isFile(new URL(url)));
      if (found) return { url: found, shortCircuit: true };
    }
    return next(name, context);
  },
  load(url, context, next) {
    if (url.startsWith("stub:")) return { format: "module", source: STUBS[url.slice(5)], shortCircuit: true };
    if (url.split("?")[0] === REAL_PRISMA) throw new Error("Tests may not load the real lib/prisma.ts");
    if (!url.startsWith(ROOT.href) || url.includes("/node_modules/")) return next(url, context);
    if (url.endsWith(".json")) return { format: "module", source: `export default ${readFileSync(new URL(url), "utf8")}`, shortCircuit: true };
    if (!/\.tsx?$/.test(url)) return next(url, context);
    let source = String(next(url, { ...context, format: "module" }).source);
    for (const [file, name] of Object.entries(SWITCHES)) {
      if (!url.endsWith(file)) continue;
      const line = new RegExp(`export const ${name}: boolean = (true|false);`);
      if (!line.test(source)) throw new Error(`${name} was not found in ${file}`);
      source = source.replace(line, `export let ${name}: boolean = $1; (globalThis as any).testDb.${name} = (open: boolean) => { ${name} = open; };`);
    }
    // TypeScript itself, because Node can't run everything our files use (such as `constructor(public status: number)`).
    const { outputText } = ts.transpileModule(source, {
      fileName: fileURLToPath(url),
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2023, jsx: ts.JsxEmit.ReactJSX, inlineSourceMap: true },
    });
    return { format: "module", source: outputText, shortCircuit: true };
  },
});

/** Loads a file of ours, such as "lib/uplift/share.ts" */
export const load = (path) => import(new URL(path, ROOT).href);

// ---- The database ----
const lite = await PGlite.create({ extensions: { vector } });
const migrations = new URL("prisma/migrations/", ROOT);
for (const dir of readdirSync(migrations).sort()) {
  const file = new URL(`${dir}/migration.sql`, migrations);
  if (existsSync(file)) await lite.exec(readFileSync(file, "utf8"));
}
// Values go in and come out as text, as they do with a real server, so that Prisma's own reading of them is used.
const asText = (v) => v;
lite.serializers = new Proxy({}, { get: () => asText });
const rawParsers = Object.fromEntries([...Object.values(pgTypes), ...Object.keys(lite.parsers)].map((oid) => [oid, asText]));

async function run(query, values) {
  const q = typeof query === "string" ? { text: query, values } : query;
  const r = await lite.query(q.text, (q.values ?? []).map(prepareValue), { rowMode: "array", parsers: rawParsers });
  const read = r.fields.map((f) => q.types.getTypeParser(f.dataTypeID, "text"));
  return { fields: r.fields, rows: r.rows.map((row) => row.map((v, i) => (v === null ? null : read[i](v)))), rowCount: r.affectedRows || r.rows.length, command: "" };
}

/** One connection. Whoever has it keeps it until release, so a transaction is never mixed with other queries. */
let free = Promise.resolve();
async function take() {
  const before = free;
  let release;
  free = new Promise((done) => { release = done; });
  await before;
  return release;
}
class LitePool extends pg.Pool {
  async query(q, values) { const release = await take(); try { return await run(q, values); } finally { release(); } }
  async connect() { const release = await take(); return { query: run, release, on() {}, removeListener() {} }; }
  async end() {}
}

const { PrismaClient } = await load("lib/generated/prisma/client.ts");
client = new PrismaClient({ adapter: new PrismaPg(new LitePool()) });
export const db = client;
afterTests(async () => { await client.$disconnect(); await lite.close(); });

/** Empties every table */
export async function empty() {
  const { rows } = await lite.query("SELECT tablename FROM pg_tables WHERE schemaname = 'public'", [], { rowMode: "object" });
  await lite.exec(`TRUNCATE ${rows.map((r) => `"${r.tablename}"`).join(", ")} CASCADE`);
  later = []; ai = null; numbers = null; user = null;
}

/** A learner who is 16 or older, with a profile. Returns the profile. */
export const learner = (authUserId, data = {}) => client.learnerProfile.create({
  data: { authUserId, name: "Nadia Rahman", status: "student", education: "bachelor", weeklyHours: 5, ageConfirmedAt: new Date(), ...data },
});
