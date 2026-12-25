// Tests the email for rising errors (lib/error-alert.ts, started by the links job) and the log line for errors nobody caught
// (instrumentation.ts), without sending any email. Run: npm run check:error-alert
import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import { db, empty, load, runLater } from "./test-db.mjs";

const { alertErrorsRising } = await load("lib/error-alert.ts");
const { onRequestError } = await load("instrumentation.ts");
let sent, status, noted;
globalThis.fetch = async (url, init) => { assert.equal(url, "https://api.resend.com/emails"); sent.push(JSON.parse(init.body)); return new Response('{"id":"email-1"}', { status }); };
mock.method(console, "error", (...parts) => { noted.push(parts.join(" ")); });
beforeEach(async () => {
  await empty(); sent = []; status = 200; noted = [];
  Object.assign(process.env, { RESEND_API_KEY: "test", ALERT_EMAIL_TO: "a@example.com", CRON_SECRET: "test-secret-of-the-cron", DATABASE_URL: "none", VERCEL_ENV: "production" });
});
const ai = (n, data = {}) => db.aiRequestLog.createMany({ data: Array.from({ length: n }, () => ({ feature: "coach", requestedModel: "m", durationMs: 1, status: "ok", environment: "production", ...data })) });
const failed = { status: "error", errorType: "AI_APICallError", statusCode: 429 };
const emails = (n, data = {}) => db.emailLog.createMany({ data: Array.from({ length: n }, () => ({ kind: "contact_alert", subject: "s", recipients: 1, status: "sent", tries: 1, environment: "production", ...data })) });
const run = async () => { alertErrorsRising(); await runLater(); return sent.length; };

test("one email names each feature that fails too often, with counts and error types only", async () => {
  await ai(20); await ai(8, { ...failed, authUserId: "user-nadia" }); await ai(4, { status: "unusable" });
  await ai(15, { feature: "cv", status: "error", errorType: "nadia@example.com said" });
  await ai(50, { feature: "assistant" });
  await emails(3, { status: "failed", statusCode: 403 });
  assert.equal(await run(), 1);
  const { subject, text } = sent[0];
  assert.equal(subject, "OBHASH: errors are rising");
  assert.match(text, /\n- coach: 12 of 32 failed \(AI_APICallError 429: 8, unusable: 4\)\n/);
  assert.match(text, /\n- cv: 15 of 15 failed \(error: 15\)\n/);
  assert.match(text, /\nEmails:\n- contact_alert: 3 of 3 failed \(failed 403: 3\)\n/);
  assert.doesNotMatch(text, /assistant|nadia|user-/i);
});
test("too few failures, or a small share, send nothing", async () => {
  await ai(9, failed); // below the number
  await ai(10, { ...failed, feature: "cv" }); await ai(41, { feature: "cv" }); // 10 of 51 is below a fifth
  await emails(2, { status: "failed" });
  assert.equal(await run(), 0);
  await ai(1, failed); // exactly the limit
  assert.equal(await run(), 1);
});
test("old rows, stopped requests and other environments do not count", async () => {
  await ai(30, { ...failed, createdAt: new Date(Date.now() - 25 * 3_600_000) });
  await ai(30, { status: "aborted" });
  await ai(30, { ...failed, environment: "preview" });
  assert.equal(await run(), 0);
});
test("a second start soon after sends nothing more, but an email that failed is tried again", async () => {
  await ai(12, failed);
  status = 403;
  assert.equal(await run(), 1);
  status = 200;
  assert.equal(await run(), 2);
  assert.equal(await run(), 2);
});
test("without the email settings it does nothing at all", async () => {
  await ai(12, failed);
  await db.$executeRawUnsafe('ALTER TABLE "AiRequestLog" RENAME TO "Gone"'); // asking the database would leave a log line
  try {
    for (const name of ["RESEND_API_KEY", "ALERT_EMAIL_TO"]) { const v = process.env[name]; delete process.env[name]; assert.equal(await run(), 0); process.env[name] = v; }
  } finally { await db.$executeRawUnsafe('ALTER TABLE "Gone" RENAME TO "AiRequestLog"'); }
  assert.deepEqual(noted, []);
});
test("a database that fails or never answers breaks nothing", async () => {
  await db.$executeRawUnsafe('ALTER TABLE "AiRequestLog" RENAME TO "Gone"');
  try { assert.equal(await run(), 0); } finally { await db.$executeRawUnsafe('ALTER TABLE "Gone" RENAME TO "AiRequestLog"'); }
  assert.match(noted.join("\n"), /\[error-alert\] PrismaClientKnownRequestError P2021/);
  let release, held;
  const holding = new Promise((done) => { held = done; });
  const stuck = db.$transaction(async () => { held(); await new Promise((done) => { release = done; }); }, { timeout: 20_000 }); // keeps the only connection
  await holding;
  const start = Date.now();
  assert.equal(await run(), 0);
  release();
  await stuck;
  assert.ok(Date.now() - start < 6_000);
  assert.match(noted.at(-1), /\[error-alert\] TimeoutError/);
});
test("the links job answers first and then sends it; a caller without the secret sends nothing", async () => {
  await ai(12, failed);
  const { GET } = await load("app/api/jobs/links/route.ts");
  const call = (secret) => GET(new Request("http://localhost/api/jobs/links", { headers: { authorization: `Bearer ${secret}` } }));
  assert.equal((await call("wrong")).status, 401);
  await runLater();
  assert.equal(sent.length, 0);
  assert.equal((await call("test-secret-of-the-cron")).status, 200);
  assert.equal(sent.length, 0);
  await runLater();
  assert.equal(sent.length, 1);
});
test("an error nobody caught is noted by type and route pattern only", () => {
  const request = { path: "/roles/7?name=nadia", method: "GET", headers: { cookie: "secret" } };
  const context = { routerKind: "App Router", routePath: "/roles/[id]", routeType: "render" };
  onRequestError(Object.assign(new TypeError("nadia said secret"), { code: "P1001" }), request, context);
  onRequestError({ name: "nadia@example.com" }, request, context);
  onRequestError(null, request, context);
  onRequestError(null, request, undefined);
  assert.deepEqual(noted, ["[unhandled] TypeError P1001 render /roles/[id]", "[unhandled] Error  render /roles/[id]", "[unhandled] Error  render /roles/[id]"]);
});
