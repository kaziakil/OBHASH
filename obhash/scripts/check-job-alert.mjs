// Tests the email alert for failed jobs (lib/job-alert.ts and the routes in app/api/jobs) without sending any. Run: npm run check:job-alert
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { beforeEach, test } from "node:test";
import { db, empty, load, runLater } from "./test-db.mjs";

const { alertJobFailed } = await load("lib/job-alert.ts");
const JOBS = [...new Set(JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8")).crons.map((c) => c.path.split("/").pop()))];
const SECRET = "test-secret-of-the-cron";
let sent, replies;
globalThis.fetch = async (url, init) => { assert.equal(url, "https://api.resend.com/emails"); sent.push({ ...init, body: JSON.parse(init.body) }); const status = replies.shift() ?? 200; if (status === "offline") throw new TypeError("fetch failed"); return new Response('{"id":"email-1"}', { status }); };
beforeEach(async () => {
  await empty(); sent = []; replies = [];
  Object.assign(process.env, { RESEND_API_KEY: "test", ALERT_EMAIL_TO: "a@example.com", CRON_SECRET: SECRET, DATABASE_URL: "none" });
});
const run = async (job, secret = SECRET) => {
  const { GET } = await load(`app/api/jobs/${job}/route.ts`);
  const res = await GET(new Request(`http://localhost/api/jobs/${job}`, { headers: { authorization: `Bearer ${secret}` } }));
  const before = sent.length;
  await runLater();
  return { status: res.status, body: await res.text(), before };
};

test("the email has the job, the time and the error's type, and never its message", async () => {
  alertJobFailed("links", { error: Object.assign(new Error("nadia@example.com said secret words"), { name: "PrismaError", code: "P1001" }) });
  await runLater();
  assert.equal(sent.length, 1);
  const { subject, text } = sent[0].body;
  assert.equal(subject, "OBHASH: job links failed");
  assert.match(text, /Job: links\nTime: \d{4}-\d\d-\d\dT[\d:.]+Z \(UTC\)\nError type: PrismaError P1001\n/);
  assert.doesNotMatch(JSON.stringify(sent[0].body), /nadia|secret words/i);
  assert.ok(sent[0].signal instanceof AbortSignal);
});
test("a name or code that looks like a message is left out", async () => {
  for (const error of [{ name: "nadia@example.com", code: "key=abc" }, null, "secret words"]) { alertJobFailed("links", { error }); await runLater(); }
  assert.equal(sent.length, 3);
  for (const s of sent) { assert.match(s.body.text, /Error type: Error\n/); assert.doesNotMatch(s.body.text, /nadia|abc|secret/); }
});
test("nothing is sent without the settings", async () => {
  for (const name of ["RESEND_API_KEY", "ALERT_EMAIL_TO"]) { const v = process.env[name]; delete process.env[name]; alertJobFailed("links", { type: "NotSetUp" }); await runLater(); process.env[name] = v; }
  assert.equal(sent.length, 0);
});
test("a failed email is tried twice at most, never throws, and is logged", async () => {
  replies = ["offline", "offline"];
  alertJobFailed("links", { type: "NotSetUp" });
  await runLater();
  assert.equal(sent.length, 2);
  const rows = await db.emailLog.findMany();
  assert.deepEqual(rows.map((r) => [r.kind, r.status, r.tries, r.errorType]), [["job_alert", "failed", 2, "TypeError"]]);
});
test("every job in vercel.json sends one email when its settings are missing, after the answer", async () => {
  delete process.env.DATABASE_URL;
  for (const job of JOBS.filter((j) => j !== "import-jobs")) { // that one does nothing while no source is approved
    sent = [];
    const r = await run(job);
    assert.deepEqual([job, r.status, r.before, sent.length], [job, 503, 0, 1]);
    assert.equal(sent[0].body.subject, `OBHASH: job ${job} failed`);
  }
});
test("a job whose database fails sends one email, and its answer is the same with and without alerts", async () => {
  await db.$executeRawUnsafe('ALTER TABLE "AssessmentQuestion" RENAME TO "Gone"');
  try {
    const on = await run("questions");
    assert.deepEqual([on.status, sent.length], [500, 1]);
    replies = [403];
    const refused = await run("questions");
    delete process.env.RESEND_API_KEY;
    const off = await run("questions");
    assert.equal(sent.length, 2);
    assert.deepEqual([refused.status, refused.body, off.status, off.body], [on.status, on.body, on.status, on.body]);
  } finally { await db.$executeRawUnsafe('ALTER TABLE "Gone" RENAME TO "AssessmentQuestion"'); }
});
test("a job that goes well, or a caller without the secret, sends nothing", async () => {
  assert.equal((await run("questions")).status, 200);
  assert.equal((await run("import-jobs")).status, 200);
  for (const job of JOBS) assert.equal((await run(job, "wrong")).status, 401);
  assert.equal(sent.length, 0);
});
test("every job in vercel.json alerts from its catch", () => {
  for (const job of JOBS) assert.match(readFileSync(new URL(`../app/api/jobs/${job}/route.ts`, import.meta.url), "utf8"), new RegExp(`catch \\(e\\) \\{\\n.*\\n\\s+alertJobFailed\\("${job}", \\{ error: e \\}\\)`));
});
