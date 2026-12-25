// Runs the real API routes and server code in integration tests, on an empty Postgres in memory (scripts/test-db.mjs).
// Everything outside our code is replaced: sign-in, AI, file storage, email, push messages and the bot check.
// Import this file first. It removes every real key from the process, so a test can't reach a real service.
import { registerHooks } from "node:module";

const REAL_AI = import.meta.resolve("ai"); // before the hooks below replace it
const base = await import("../../scripts/test-db.mjs");
export const { db, dropLater, learner, load, runLater, setAi, setEmbed, setSharing, setSwitch, signIn } = base;

/** Fake settings. The database address is never used: lib/prisma.ts is replaced. */
const ENV = {
  DATABASE_URL: "postgres://in-memory",
  CRON_SECRET: "test-cron-secret-1234567890",
  NEON_AUTH_COOKIE_SECRET: "test-cookie-secret-1234567890-abcdef",
  ASSESSMENT_JOB_SECRET: "test-job-secret-1234567890-abcdef",
  NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
  BLOB_READ_WRITE_TOKEN: "test-blob-token",
  VAPID_PUBLIC_KEY: "test-public-key",
  VAPID_PRIVATE_KEY: "test-private-key",
};
Object.assign(process.env, ENV);

// ---- What tests control, besides what test-db.mjs offers ----
const fake = (globalThis.testServer = {});
export const cookieJar = new Map();
/** Files in storage: path to { body, contentType }. `blob.fail = true` makes every storage call throw. */
export const blob = { files: new Map(), fail: false };
/** Push messages that were sent. `push.error` is thrown by the next ones when set. */
export const push = { sent: [], error: null };
const refuseFetch = globalThis.fetch;

/** Answers outgoing requests in place of the network: (url, init) => Response. They are an error without this. */
export const setFetch = (reply) => { globalThis.fetch = reply ? async (url, init) => reply(String(url?.url ?? url), init) : refuseFetch; };
/** What the bot check says */
export const setBot = (isBot) => { fake.isBot = isBot; };
/** The model behind streamText(), such as a MockLanguageModelV4 from "ai/test". An error without one. */
export const setModel = (model) => { fake.model = model; };
/** Makes the session check itself fail, as when the sign-in service is down */
export const setAuthDown = (down) => { fake.authDown = down; };

const storage = (work) => async (...args) => { if (blob.fail) throw new Error("Storage is down"); return work(...args); };
const pathOf = (v) => (/^https?:/.test(v) ? decodeURIComponent(new URL(v).pathname.slice(1)) : v);
const info = (pathname) => ({ pathname, url: `https://blob.test/${pathname}`, downloadUrl: `https://blob.test/${pathname}?download=1`, size: blob.files.get(pathname).body.length, uploadedAt: new Date() });
Object.assign(fake, {
  isBot: false, model: null, authDown: false,
  getSession: async () => { if (fake.authDown) throw new Error("Sign-in is down"); return globalThis.testDb.getSession(); },
  cookies: async () => ({
    get: (name) => (cookieJar.has(name) ? { name, value: cookieJar.get(name) } : undefined),
    has: (name) => cookieJar.has(name),
    set: (name, value, options) => { if (options?.maxAge === 0) cookieJar.delete(name); else cookieJar.set(name, value); },
    delete: (name) => cookieJar.delete(name),
  }),
  put: storage(async (path, body, options = {}) => {
    const pathname = options.addRandomSuffix ? path.replace(/(\.[^./]+)?$/, (end) => `-${Math.random().toString(36).slice(2, 12)}${end}`) : path;
    blob.files.set(pathname, { body: Buffer.from(await new Response(body).arrayBuffer()), contentType: options.contentType });
    return { ...info(pathname), contentType: options.contentType };
  }),
  get: storage(async (path) => {
    const pathname = pathOf(path), file = blob.files.get(pathname);
    if (!file) return null;
    return { statusCode: 200, stream: new Response(file.body).body, headers: new Headers(), blob: { ...info(pathname), contentType: file.contentType } };
  }),
  del: storage(async (paths) => { for (const p of [paths].flat()) blob.files.delete(pathOf(p)); }),
  list: storage(async ({ prefix = "" } = {}) => ({ blobs: [...blob.files.keys()].filter((p) => p.startsWith(prefix)).map(info), hasMore: false, cursor: undefined })),
  push: async (...args) => { if (push.error) throw push.error; push.sent.push(args); return { statusCode: 201 }; },
  streamModel: () => { if (!fake.model) throw new Error("This test did not expect a request to AI"); return fake.model; },
});

const STUBS = {
  "next/server": "export const after = globalThis.testDb.after; export const connection = async () => {};",
  "next/headers": "export const cookies = globalThis.testServer.cookies; export const headers = async () => new Headers();",
  "botid/server": "export const checkBotId = async () => ({ isBot: globalThis.testServer.isBot });",
  "@vercel/blob": "export const { put, get, del, list } = globalThis.testServer;",
  "web-push": `class WebPushError extends Error { constructor(message, statusCode) { super(message); this.statusCode = statusCode; } }
    const sendNotification = globalThis.testServer.push, setVapidDetails = () => {};
    export { WebPushError, sendNotification, setVapidDetails }; export default { WebPushError, sendNotification, setVapidDetails };`,
  "@/lib/auth/server": `const pass = async () => Response.json({ passedOn: true });
    export const auth = { getSession: globalThis.testServer.getSession, handler: () => ({ GET: pass, POST: pass, PUT: pass, PATCH: pass, DELETE: pass }) };`,
  // The real package, except for the calls that go to a model. Names exported here win over the ones from *.
  ai: `import * as real from ${JSON.stringify(REAL_AI)}; export * from ${JSON.stringify(REAL_AI)};
    export const { generateText, embed } = globalThis.testDb;
    export const streamText = (options) => real.streamText({ ...options, model: globalThis.testServer.streamModel() });`,
};
// Hooks registered later run first, so these win over the ones in test-db.mjs.
registerHooks({
  resolve: (name, context, next) => (name in STUBS ? { url: `server-stub:${name}`, format: "module", shortCircuit: true } : next(name, context)),
  load: (url, context, next) => (url.startsWith("server-stub:") ? { format: "module", source: STUBS[url.slice(12)], shortCircuit: true } : next(url, context)),
});

/** Empties the database and puts every replacement back as it was. Call it in beforeEach. */
export async function reset() {
  await base.empty();
  cookieJar.clear(); blob.files.clear(); push.sent.length = 0;
  Object.assign(blob, { fail: false }); push.error = null;
  Object.assign(fake, { isBot: false, model: null, authDown: false });
  setFetch(null);
  Object.assign(process.env, ENV);
}

/** Loads the handlers of a route: route("path/progress") is app/api/path/progress/route.ts */
export const route = (path) => load(`app/api/${path}/route.ts`);

/**
 * Calls a handler as a browser would, and returns { status, body, headers, text }. `body` is null when the answer is not JSON.
 * call(PUT, { json: {...}, params: { id }, query: { q: "x" }, headers: {...} }). `raw` sends a body as it is.
 */
export async function call(handler, { method = "POST", json, raw, params = {}, query = {}, headers = {} } = {}) {
  const url = new URL("http://localhost:3000/api/test");
  for (const [k, v] of Object.entries(query)) url.searchParams.set(k, v);
  const body = raw ?? (json === undefined ? undefined : JSON.stringify(json));
  const send = body === undefined ? "GET" : method; // our handlers never read the method, and GET can't carry a body
  const req = new Request(url, { method: send, body, headers: { ...(json !== undefined && { "content-type": "application/json" }), ...headers } });
  req.nextUrl ??= url;
  const res = await handler(req, { params: Promise.resolve(params) });
  const text = await res.text();
  let parsed = null;
  try { parsed = JSON.parse(text); } catch { /* not JSON */ }
  return { status: res.status, body: parsed, headers: res.headers, text };
}
/** The headers of our daily jobs */
export const cron = { authorization: `Bearer ${ENV.CRON_SECRET}` };

/** A role with skills, as the seed scripts would make it. Returns the role id. */
export async function role(id = "junior-data-analyst", skills = ["sql", "excel"], data = {}) {
  await db.role.create({ data: { id, title: "Junior Data Analyst", description: "Works with data.", onetId: id, onetTitle: "Junior Data Analyst", onetVersion: "1", ...data } });
  for (const [position, skillId] of skills.entries()) {
    await db.skill.upsert({ where: { id: skillId }, create: { id: skillId, name: skillId, kind: "tested", onetVersion: "1" }, update: {} });
    await db.roleSkill.create({ data: { roleId: id, skillId, position, label: skillId, importance: position < 3 ? "core" : position < 6 ? "important" : "useful" } });
  }
  return id;
}
