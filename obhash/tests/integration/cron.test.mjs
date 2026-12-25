// The daily and hourly jobs (vercel.json): who may start them, what they change, and when the team gets an email.
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { afterEach, beforeEach, test } from "node:test";
import { call, cron, db, learner, push, reset, role, route, runLater, setAi, setFetch } from "../helpers/server.mjs";

// Two replacements: the job source becomes a variable, setJobs("remotive") or setJobs(""), and BigQuery is `google` below.
registerHooks({ load(url, context, next) {
  const file = { ...next(url, context) };
  const change = (from, to) => { const source = String(file.source); assert.ok(source.includes(from), `${from} was not found`); file.source = source.replace(from, to); };
  if (url.endsWith("/lib/jobs/open.ts")) {
    change("export const jobSources =", "export let jobSources ="); change("export const jobsOpen =", "export let jobsOpen =");
    file.source += '\nglobalThis.setJobs = (name) => { jobSources = knownSources(name); jobsOpen = jobSources.length > 0; };';
  }
  if (url.endsWith("/lib/bigquery/client.ts")) change("export function bigQuery()", "export const bigQuery = () => globalThis.testGoogle;\nfunction realBigQuery()");
  return file;
} });

const JOBS = Object.fromEntries(await Promise.all(["ai-logs", "import-jobs", "links", "questions", "reminders"].map(async (name) => [name, (await route(`jobs/${name}`)).GET])));
const run = (name, headers = cron) => call(JOBS[name], { headers });
const GOOGLE = ["GCP_PROJECT_ID", "GCP_PROJECT_NUMBER", "GCP_SERVICE_ACCOUNT_EMAIL", "GCP_WORKLOAD_IDENTITY_POOL_ID", "GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID", "BIGQUERY_DATASET", "BIGQUERY_LOCATION"];
const HOUR = 3_600_000, DAY = 24 * HOUR;
const ago = (ms) => new Date(Date.now() - ms);

let emails, google;
/** Turns on the team's emails. Other requests go to `other`. */
const watchEmails = (other) => {
  Object.assign(process.env, { RESEND_API_KEY: "test", ALERT_EMAIL_TO: "team@example.com" });
  setFetch((url, init) => {
    if (url !== "https://api.resend.com/emails") return other(url);
    emails.push(JSON.parse(init.body));
    return Response.json({ id: "email-1" });
  });
};
beforeEach(async () => {
  await reset();
  for (const name of [...GOOGLE, "RESEND_API_KEY", "ALERT_EMAIL_TO"]) delete process.env[name];
  globalThis.setJobs("");
  emails = [];
  const loads = new Map(), tables = new Map();
  google = globalThis.testGoogle = {
    rows: [], erased: [],
    loadState: async (id) => loads.get(id) ?? null,
    startLoad: async (id, table, rows) => { loads.set(id, { state: "done", rows: rows.length }); tables.set(table, [...(tables.get(table) ?? []), ...rows.map((r) => r.request_id)]); google.rows.push(...rows); return "sent"; },
    requestIds: async (table) => tables.get(table) ?? null,
    erase: async (table, ids) => { google.erased.push([table, ids]); },
  };
});

afterEach(runLater); // log rows are saved after the answer, and must not land in the next test

test("no job runs without the right secret, or while the secret is too short", async () => {
  for (const name of Object.keys(JOBS)) {
    for (const headers of [{}, { authorization: "Bearer wrong" }, { authorization: cron.authorization.slice(7) }]) assert.equal((await run(name, headers)).status, 401, name);
    process.env.CRON_SECRET = "short";
    assert.equal((await run(name, { authorization: "Bearer short" })).status, 401, name);
    delete process.env.CRON_SECRET;
    assert.equal((await run(name, { authorization: "Bearer " })).status, 401, name);
    process.env.CRON_SECRET = cron.authorization.slice(7);
  }
});
test("a job without a database answers 503 and tells the team", async () => {
  watchEmails();
  globalThis.setJobs("remotive");
  delete process.env.DATABASE_URL;
  for (const name of Object.keys(JOBS)) {
    assert.equal((await run(name)).status, 503, name);
    await runLater();
    assert.equal(emails.at(-1)?.subject, `OBHASH: job ${name} failed`);
  }
  assert.equal(emails.length, 5);
});
test("a job whose database fails answers 500 without details", async () => {
  globalThis.setJobs("remotive");
  watchEmails(() => Response.json({ jobs: [{ id: 1 }] }));
  for (const [name, table] of [["ai-logs", "AiRequestText"], ["import-jobs", "Skill"], ["links", "Resource"], ["questions", "AssessmentQuestion"], ["reminders", "Reminder"]]) {
    await db.$executeRawUnsafe(`ALTER TABLE "${table}" RENAME TO "Gone"`);
    try {
      const r = await run(name);
      assert.deepEqual([name, r.status, Object.keys(r.body)], [name, 500, ["error"]]);
      assert.doesNotMatch(r.text, /prisma|relation|Gone/i);
      await runLater();
      assert.equal(emails.at(-1)?.subject, `OBHASH: job ${name} failed`);
    } finally { await db.$executeRawUnsafe(`ALTER TABLE "Gone" RENAME TO "${table}"`); }
  }
});

/* ---------- reminders ---------- */

const remind = async (id, late, data = {}) => {
  const { id: learnerId } = await learner(id, data);
  await db.reminder.create({ data: { learnerId, days: [1, 3, 5], time: "18:00", timeZone: "Asia/Dhaka", nextAt: ago(late) } });
  await db.pushDevice.create({ data: { endpoint: `https://fcm.googleapis.com/${id}`, learnerId, p256dh: "p", auth: "a" } });
  return learnerId;
};
test("a due reminder is sent once and moves to its next day", async () => {
  const learnerId = await remind("nadia", 10 * 60_000);
  await remind("later", -HOUR);
  const r = await run("reminders");
  assert.deepEqual([r.status, r.body], [200, { sent: 1, gone: 0, failed: 0, skipped: 0, left: false }]);
  assert.ok((await db.reminder.findUniqueOrThrow({ where: { learnerId } })).nextAt > new Date());
  assert.equal(push.sent.length, 1);
  assert.equal(push.sent[0][0].endpoint, "https://fcm.googleapis.com/nadia");
  assert.equal((await run("reminders")).body.sent, 0);
  assert.equal(push.sent.length, 1);
});
test("the message fits what the learner should do next, and holds nothing private", async () => {
  await role("analyst", ["sql", "excel", "charts"]);
  await remind("a", 1000);
  await remind("b", 1000, { targetRoleId: "analyst" });
  const tested = await remind("c", 1000, { targetRoleId: "analyst" });
  await db.testResult.create({ data: { learnerId: tested, roleId: "analyst", form: "A", takenAt: new Date(), scorePct: 41, bySkill: {}, answers: [], integrity: {} } });
  await run("reminders");
  const urls = Object.fromEntries(push.sent.map(([to, message]) => [to.endpoint.at(-1), JSON.parse(message).url]));
  assert.deepEqual(urls, { a: "/roles", b: "/assessment/check", c: "/path" });
  for (const [, message] of push.sent) assert.doesNotMatch(message, /nadia|analyst|41/i);
});
test("a reminder over 2 hours late, or of a closed account, is skipped but still moves on", async () => {
  await remind("late", 3 * HOUR);
  await remind("closed", 1000, { deletionRequestedAt: new Date() });
  const r = await run("reminders");
  assert.deepEqual([r.body.sent, r.body.skipped, push.sent.length], [0, 2, 0]);
  assert.equal(await db.reminder.count({ where: { nextAt: { gt: new Date() } } }), 2);
});
test("a device that is gone is removed, and a failed one is kept and reported to the team", async () => {
  watchEmails();
  await remind("gone", 1000);
  push.error = Object.assign(new Error("Gone"), { statusCode: 410 });
  assert.equal((await run("reminders")).body.gone, 1);
  assert.equal(await db.pushDevice.count(), 0);
  await remind("fails", 1000);
  push.error = Object.assign(new Error("Down"), { statusCode: 500 });
  const r = await run("reminders");
  assert.deepEqual([r.status, r.body.failed, await db.pushDevice.count()], [200, 1, 1]);
  await runLater();
  assert.deepEqual(emails.map((e) => e.subject), ["OBHASH: job reminders partly failed"]);
});
test("without the push keys, no reminder is sent or moved", async () => {
  await remind("nadia", 1000);
  delete process.env.VAPID_PUBLIC_KEY;
  assert.equal((await run("reminders")).status, 503);
  assert.equal(await db.reminder.count({ where: { nextAt: { lt: new Date() } } }), 1);
});

/* ---------- lesson links ---------- */

test("links that are new or a week old are checked, and failures are counted", async () => {
  const link = (path, data = {}) => ({ skillId: "sql", url: `https://docs.python.org/${path}`, title: path, source: "Python", ...data });
  await db.resource.createMany({ data: [
    link("works", { failures: 1 }), link("missing", { failures: 1, checkedAt: ago(8 * DAY) }), link("fresh", { checkedAt: ago(DAY) }), link("moved"), link("away"),
    link("other", { url: "https://example.com/page" }),
  ] });
  const asked = [];
  const to = (location) => new Response(null, { status: 302, headers: { location } });
  setFetch((url) => {
    asked.push(url);
    if (url.endsWith("/moved")) return to("/works");
    if (url.endsWith("/away")) return to("https://example.com/away");
    return new Response("page", { status: url.endsWith("/works") ? 200 : 404 });
  });
  const r = await run("links");
  assert.deepEqual([r.status, r.body], [200, { ok: 2, failed: 3, left: 0 }]);
  assert.ok(asked.every((url) => url.startsWith("https://docs.python.org/") && !url.endsWith("/fresh")));
  const rows = await db.resource.findMany();
  assert.deepEqual(Object.fromEntries(rows.map((x) => [x.title, x.failures])), { works: 0, missing: 2, fresh: 0, moved: 0, away: 1, other: 1 });
  assert.ok(rows.filter((x) => x.title !== "fresh").every((x) => x.checkedAt > ago(60_000)));
});
test("a link that gives no answer counts as failed, and the rest go on", async () => {
  await db.resource.createMany({ data: ["one", "two"].map((title) => ({ skillId: "sql", url: `https://docs.python.org/${title}`, title, source: "Python" })) });
  setFetch((url) => { if (url.endsWith("/one")) throw new TypeError("fetch failed"); return new Response("page"); });
  assert.deepEqual((await run("links")).body, { ok: 1, failed: 1, left: 0 });
});

/* ---------- test questions ---------- */

const questions = (roleId, waiting) => db.assessmentQuestion.createMany({ data: ["A", "B"].flatMap((form) => Array.from({ length: 18 }, (_, position) => ({
  roleId, form, position, batch: 0, skillId: "sql", type: "mcq", prompt: `Question ${form}${position}`, options: ["one", "two", "three", "four"], answerIndex: 1, points: 1,
  writtenBy: "recursive/flint-v1.1", checkState: form === "A" && position === waiting ? "waiting" : "agreed",
}))) });
test("with nothing left to check, the questions job asks no AI", async () => {
  const r = await run("questions");
  assert.deepEqual([r.status, r.body], [200, { roles: 0, workedOn: 0, questionsStillWaiting: 0 }]);
});
test("a waiting question is checked by AI, which never sees the answer key", async () => {
  await role("analyst", ["sql"]);
  await questions("analyst", 3);
  let asked;
  setAi((request) => { asked = JSON.stringify([request.system, request.prompt]); return '{"answers":[{"n":1,"why":"fits","answer":"B","ambiguous":false,"unsafe":false}]}'; });
  const r = await run("questions");
  assert.deepEqual([r.status, r.body], [200, { roles: 1, workedOn: 1, questionsStillWaiting: 0 }]);
  const row = await db.assessmentQuestion.findFirstOrThrow({ where: { form: "A", position: 3 } });
  assert.deepEqual([row.checkState, row.retiredAt], ["agreed", null]);
  assert.ok(row.checkedAt);
  assert.match(asked, /Question A3/);
  assert.doesNotMatch(asked, /answerIndex/);
});
test("a stopped test of a role without skills is marked as failed", async () => {
  await role("empty", []);
  await db.assessmentPrep.create({ data: { roleId: "empty", status: "generating", updatedAt: ago(2 * HOUR) } });
  assert.deepEqual((await run("questions")).body, { roles: 1, workedOn: 1, questionsStillWaiting: 0 });
  assert.equal((await db.assessmentPrep.findUniqueOrThrow({ where: { roleId: "empty" } })).status, "failed");
});
test("a role that another server is writing is left alone, and the team hears that nothing was done", async () => {
  watchEmails();
  await role("busy");
  await db.assessmentPrep.create({ data: { roleId: "busy", status: "generating", leaseUntil: ago(-60_000), updatedAt: ago(2 * HOUR) } });
  const r = await run("questions");
  assert.deepEqual([r.status, r.body.roles, r.body.workedOn], [200, 1, 0]);
  await runLater();
  assert.match(emails[0].text, /NothingWorkedOn/);
});

/* ---------- job adverts ---------- */

const advert = (id, data = {}) => ({ id, url: `https://remotive.com/jobs/${id}`, title: "Data Analyst", company_name: "Company", publication_date: ago(DAY).toISOString(), candidate_required_location: "Anywhere", description: "<p>You use SQL, Python and Tableau.</p>", tags: [], ...data });
const adverts = (...jobs) => setFetch((url) => { assert.equal(url, "https://remotive.com/api/remote-jobs"); return Response.json({ jobs }); });
const oldJob = (sourceId, data = {}) => db.job.create({ data: { source: "remotive", sourceId, title: "Old", company: "Company", location: "Anywhere", url: `https://remotive.com/jobs/${sourceId}`, skillIds: ["sql"], postedAt: ago(5 * DAY), lastSeenAt: new Date(), ...data } });
const openJobs = async () => { globalThis.setJobs("remotive"); await role("analyst", ["sql", "python", "tableau"]); };
test("while no source has agreed, the import asks nobody and changes nothing", async () => {
  await oldJob("1");
  const r = await run("import-jobs");
  assert.deepEqual([r.status, r.body.status, await db.job.count()], [200, "off", 1]);
});
test("the import saves usable adverts with their skills, and updates them the next time", async () => {
  await openJobs();
  const bad = [advert(2, { url: "https://example.com/jobs/2" }), advert(3, { description: "Only SQL" }), advert(4, { publication_date: ago(50 * DAY).toISOString() }), "broken"];
  adverts(advert(1, { title: "<b>Data</b> Analyst<script>alert(1)</script>" }), ...bad);
  const first = await run("import-jobs");
  assert.deepEqual([first.status, first.body], [200, { status: "done", added: 1, updated: 0, removed: 0, skipped: 4 }]);
  const row = await db.job.findFirstOrThrow();
  assert.deepEqual([row.source, row.sourceId, row.title, row.location, row.skillIds], ["remotive", "1", "Data Analyst", "Anywhere", ["sql", "python", "tableau"]]);
  adverts(advert(1, { title: "Senior Analyst", publication_date: row.postedAt.toISOString() }));
  assert.deepEqual((await run("import-jobs")).body, { status: "done", added: 0, updated: 1, removed: 0, skipped: 0 });
  assert.deepEqual((await db.job.findMany()).map((j) => j.title), ["Senior Analyst"]);
});
test("an advert leaves after three missed runs, and one from another source leaves at once", async () => {
  await openJobs();
  await oldJob("missed-once", { lastSeenAt: ago(21 * HOUR) });
  await oldJob("missed-3", { lastSeenAt: ago(61 * HOUR), missedRuns: 2 });
  await oldJob("elsewhere", { source: "another" });
  adverts(advert(1));
  assert.equal((await run("import-jobs")).body.removed, 2);
  assert.deepEqual((await db.job.findMany({ orderBy: { sourceId: "asc" } })).map((j) => [j.sourceId, j.missedRuns]), [["1", 0], ["missed-once", 1]]);
});
test("a failed, empty or unreadable list keeps the saved adverts and tells the team", async () => {
  await openJobs();
  await oldJob("1", { lastSeenAt: ago(70 * HOUR), missedRuns: 2 });
  for (const answer of [() => new Response("", { status: 500 }), () => Response.json({ jobs: [] }), () => Response.json({ jobs: ["broken"] })]) {
    emails = [];
    watchEmails(answer);
    const r = await run("import-jobs");
    assert.deepEqual([r.status, r.body.status, await db.job.count()], [500, "failed", 1]);
    await runLater();
    assert.equal(emails.length, 1);
  }
});

test("one failing source does not stop another, and adverts that end soon are left out", async () => {
  await openJobs();
  globalThis.setJobs("remotive,jobicy");
  await oldJob("kept");
  const job = (id, days) => ({ id, url: `https://jobicy.com/jobs/${id}`, jobTitle: "Data Analyst", companyName: "Company", pubDate: ago(DAY).toISOString(), expiryDate: ago(-days * DAY).toISOString(), jobDescription: "SQL, Python and Tableau" });
  setFetch((url) => (url.startsWith("https://jobicy.com/") ? Response.json({ jobs: [job(1, 20), job(2, 3)], nextCursor: null }) : new Response("", { status: 500 })));
  const r = await run("import-jobs");
  assert.deepEqual([r.status, r.body], [500, { status: "failed", added: 1, updated: 0, removed: 0, skipped: 1, problem: "remotive: fetch: Error", part: true }]);
  assert.deepEqual((await db.job.findMany({ orderBy: { source: "asc" } })).map((j) => [j.source, j.sourceId]), [["jobicy", "1"], ["remotive", "kept"]]);
});

/* ---------- AI text ---------- */

const chat = async (id, data = {}, textData = {}) => {
  await db.aiRequestLog.create({ data: { id, feature: "assistant", requestedModel: "model-1", durationMs: 1, status: "ok", environment: "production", ...data } });
  await db.aiRequestText.create({ data: { requestId: id, input: "Question", output: "Answer", ...textData } });
};
const setUpGoogle = () => { for (const name of GOOGLE) process.env[name] = "test"; };
test("with no text waiting, nothing is copied and no settings are needed", async () => {
  const r = await run("ai-logs");
  assert.deepEqual([r.status, r.body], [200, { status: "nothing_waiting", expired: 0 }]);
});
test("text waits in the database while BigQuery is not set up, but never longer than 60 days", async () => {
  await chat("new"); await chat("old", {}, { createdAt: ago(61 * DAY) });
  const r = await run("ai-logs");
  assert.deepEqual([r.status, r.body.status, r.body.missing, r.body.expired], [503, "not_set_up", GOOGLE, 1]);
  assert.deepEqual((await db.aiRequestText.findMany()).map((t) => t.requestId), ["new"]);
});
test("waiting text is copied and then deleted here, except that of a closed account", async () => {
  setUpGoogle();
  await learner("closed", { deletionRequestedAt: new Date() });
  await chat("one"); await chat("two", { authUserId: "closed" });
  const r = await run("ai-logs");
  assert.deepEqual([r.status, r.body.status, r.body.copied, r.body.problems], [200, "done", 1, []]);
  assert.deepEqual(google.rows.map((x) => [x.request_id, x.model, x.input, x.output]), [["one", "model-1", "Question", "Answer"]]);
  assert.deepEqual((await db.aiRequestText.findMany()).map((t) => t.requestId), ["two"]);
  assert.match((await db.aiRequestLog.findUniqueOrThrow({ where: { id: "one" } })).textTable, /^ai_request_text_\d{8}$/);
});
test("text a learner asked to erase is erased from its table", async () => {
  setUpGoogle();
  await db.aiTextErase.create({ data: { requestId: "gone", tableName: "ai_request_text_20250101" } });
  const r = await run("ai-logs");
  assert.deepEqual([r.status, r.body.erased, google.erased], [200, 1, [["ai_request_text_20250101", ["gone"]]]]);
  assert.ok((await db.aiTextErase.findFirstOrThrow()).doneAt);
});
test("when the copy fails, the text stays, the job shows as failed and no text is in the answer or the email", async () => {
  watchEmails();
  setUpGoogle();
  await chat("one", {}, { input: "Secret words" });
  google.startLoad = async () => { throw Object.assign(new Error("Secret words"), { name: "ApiError", code: 403 }); };
  const r = await run("ai-logs");
  assert.deepEqual([r.status, r.body.status, r.body.problems], [500, "partial", [{ step: "copy", type: "ApiError", code: "403" }]]);
  assert.equal(await db.aiRequestText.count(), 1);
  await runLater();
  assert.equal(emails[0].subject, "OBHASH: job ai-logs partly failed");
  assert.match(emails[0].text, /ApiError 403/);
  assert.doesNotMatch(r.text + JSON.stringify(emails), /secret/i);
});
