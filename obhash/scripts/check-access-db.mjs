// Tests that one learner can never read or change another learner's data. Two learners, A and B, each have their own rows.
// Each route is called as A (it must work, so the test can fail), as B with A's ids, signed out, and as A with
// a closed account or without a confirmed age. The real route handlers run on an empty database in memory. Only sign-in,
// cookies, file storage, push messages and AI are made up here. What that can't prove: see test-db.mjs. Also not tested:
// the sign-in service itself, and pages in the browser.
// Run: npm run check:access-db
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { beforeEach, test } from "node:test";
import { db, dropLater, empty, learner, load, runLater, setAi, setSharing } from "./test-db.mjs";

// ---- Made-up services ----
const fake = globalThis.testDb;
/** The signed-in user, or null */
let user = null;
fake.getSession = async () => ({ data: user && { user } });
const jar = new Map();
fake.cookies = async () => ({ get: (k) => jar.get(k), set: (k, value) => { if (value) jar.set(k, { value }); else jar.delete(k); } });
/** Stored files: path to text */
const files = new Map();
fake.blob = {
  list: async ({ prefix }) => ({ hasMore: false, blobs: [...files].filter(([p]) => p.startsWith(prefix)).map(([pathname, t]) => ({ pathname, size: t.length, uploadedAt: new Date() })) }),
  get: async (p) => (files.has(p) ? { statusCode: 200, stream: new Response(files.get(p)).body, blob: { contentType: "text/plain" } } : null),
  del: async (paths) => { for (const p of [paths].flat()) files.delete(p); },
  put: async (p, data) => { const pathname = p.replace(/\.(\w+)$/, "-Up1.$1"); files.set(pathname, String(data)); return { pathname }; },
};
/** Addresses that got a push message */
let pushed = [];
fake.push = async ({ endpoint }) => { pushed.push(endpoint); };

const AI = new URL("../node_modules/ai/dist/", import.meta.url).href;
const STUBS = {
  "next/server": "export const after = (w) => globalThis.testDb.after(w); export const connection = async () => {};",
  "next/headers": "export const cookies = () => globalThis.testDb.cookies();",
  "@vercel/blob": "export const { list, get, del, put } = globalThis.testDb.blob;",
  "web-push": "export const sendNotification = (d) => globalThis.testDb.push(d); export default { sendNotification };",
  // The real package, but every call to a model gets a made-up reply
  ai: `import * as real from "${AI}index.js"; export * from "${AI}index.js"; export const { generateText, embed } = globalThis.testDb;
    export const streamText = (o) => real.streamText({ ...o, model: globalThis.testDb.chatModel });`,
};
registerHooks({
  resolve: (name, context, next) => (name in STUBS && !context.parentURL?.includes("/node_modules/") ? { url: `access:${name}`, format: "module", shortCircuit: true } : next(name, context)),
  load: (url, context, next) => (url.startsWith("access:") ? { format: "module", source: STUBS[url.slice(7)], shortCircuit: true } : next(url, context)),
});
// No real secret: the code only checks that these are there.
Object.assign(process.env, {
  DATABASE_URL: "test", BLOB_READ_WRITE_TOKEN: "test", NEON_AUTH_COOKIE_SECRET: "test", VAPID_PUBLIC_KEY: "test", VAPID_PRIVATE_KEY: "test",
  AI_GATEWAY_API_KEY: "test", COACH_AI: "off", AI_LOG_TEXT: "on",
});

const { MockLanguageModelV4 } = await import(`${AI}test/index.js`);
const { simulateReadableStream } = await import(`${AI}index.js`);
const { cvFolder } = await load("lib/cv/file-owner.ts");
const { CV_CONSENT_VERSION, CV_KEEP_VERSION } = await load("lib/cv/consent.ts");
const { readProfile } = await load("lib/profile/server.ts");
const { readPublicResult } = await load("lib/uplift/public.ts");
const { SCORING_VERSION } = await load("lib/scoring.ts");
const { FORM_SIZE, POINTS, slotType } = await load("lib/assessment/plan.ts");

// ---- Two learners ----
const ROLE = "junior-data-analyst"; // both tests are done for this role; its interview questions are written by hand
const TESTED = "data-helper"; // A has a test open for this one, in tests that need it
const LESSON = "0197a000-0000-7000-8000-000000000001", PRACTICE = "0197a000-0000-7000-8000-000000000002";
const SKILLS = ["sql", "excel", "charts"], MIN = 60_000, DAY = 86_400_000, CLEAN = { tabSwitches: 0, pastes: 0 };

/** One learner with rows in every table about learners. `mark` is in every text of theirs. */
async function person(mark, name, email) {
  const userId = `${mark}-user-1`, marked = (s) => `${s} ${mark}`;
  const legacy = `cvs/${mark}-old-browser/cv-Old1.txt`, upload = `${cvFolder(userId)}cv-New1.txt`;
  files.set(legacy, marked("saved CV")).set(upload, marked("new CV"));
  const p = await learner(userId, {
    name: `${name} ${mark}`, targetRoleId: ROLE, cvConsent: true, cvConsentAt: new Date(), cvConsentVersion: CV_CONSENT_VERSION,
    cvProfile: { headline: marked("Shop assistant"), experience: [{ title: marked("Cashier"), company: "Corner Shop", start: "2022", end: "2024", summary: marked("Counted the till") }], education: [], allSkills: ["Excel"], certifications: [], languages: [], readAt: "2026-01-01" },
    cvFile: { pathname: legacy, name: `${mark}.txt`, size: 9, type: "txt", uploadedAt: "2026-01-01" },
  });
  const learnerId = p.id, one = { learnerId, roleId: ROLE }, endpoint = `https://fcm.googleapis.com/fcm/send/${mark}-phone`;
  await db.learnerSkill.create({ data: { learnerId, skillId: "excel", confidence: "high", evidence: marked("Made price lists"), position: 0 } });
  const results = { sql: 20, excel: 95, charts: 95 };
  for (const [form, days] of [["A", 9], ["B", 2]]) {
    await db.testResult.create({ data: { ...one, form, takenAt: new Date(Date.now() - days * DAY), scorePct: 40, bySkill: results, answers: { q: marked("my answer") }, integrity: CLEAN, scoringVersion: SCORING_VERSION } });
  }
  const done = await db.testSession.create({ data: { ...one, form: "B", startedAt: new Date(Date.now() - 2 * DAY), deadline: new Date(Date.now() - 2 * DAY), submittedAt: new Date(Date.now() - 2 * DAY), marking: "done", questionIds: [], answers: { q: marked("my answer") } } });
  const pair = { takenAt: "2026-01-01T00:00:00.000Z", scorePct: 40, bySkill: results, integrity: CLEAN };
  const publicId = mark.padEnd(22, "x");
  await db.upliftReport.create({ data: { ...one, before: pair, after: pair, cvMatchPct: 50, scoringVersion: SCORING_VERSION, publicId, sharedAt: new Date(), displayName: marked("Shared") } });
  const interview = await db.interviewSession.create({ data: { ...one, mode: "text", questionIds: [], turns: {} } });
  const item = await db.portfolioItem.create({ data: { learnerId, title: marked("Sales sheet"), summary: marked("Totals for a shop"), skillIds: ["excel"], doneOn: new Date("2026-01-01"), importKey: `${mark}-key` } });
  await db.lessonProgress.create({ data: { learnerId, lessonId: LESSON, reflection: marked("I learned"), seconds: 5, timedAt: new Date(Date.now() - DAY) } });
  await db.coachUse.create({ data: { learnerId, lessonId: PRACTICE, tries: 7, day: new Date("2026-01-01"), messagesToday: 3 } });
  await db.reminder.create({ data: { learnerId, days: [1], time: "08:00", timeZone: "UTC", nextAt: new Date(Date.now() + DAY) } });
  await db.pushDevice.create({ data: { learnerId, endpoint, p256dh: marked("key"), auth: marked("key") } });
  await db.questionReport.create({ data: { learnerId, questionId: `${ROLE}-A-0` } });
  await db.roleStart.create({ data: one });
  await db.contactMessage.create({ data: { name, email, topic: "other", message: marked("Please help") } });
  const log = { authUserId: userId, feature: "assistant", requestedModel: "m", durationMs: 1, status: "ok", environment: "test" };
  const chat = await db.aiRequestLog.create({ data: { ...log, text: { create: { input: marked("my chat"), output: marked("its reply") } } } });
  const copied = await db.aiRequestLog.create({ data: { ...log, textTable: "chats_20990101" } });
  return {
    mark, userId, learnerId, email, legacy, upload, endpoint, publicId, key: `${mark}-key`, item: item.id, interview: interview.id, chats: [chat.id, copied.id],
    user: { id: userId, name, email, emailVerified: true, createdAt: new Date() },
    secrets: [mark, userId, learnerId, email, item.id, interview.id, done.id, chat.id, copied.id],
  };
}

/** Everything about one learner, from every table with a learnerId, so a new table is found by itself */
async function rowsOf(p) {
  const tables = (await db.$queryRawUnsafe(`SELECT table_name::text AS t FROM information_schema.columns WHERE table_schema = 'public' AND column_name = 'learnerId' ORDER BY 1`)).map((r) => [r.t, `"learnerId" = '${p.learnerId}'`]);
  assert.ok(tables.length >= 12, "the tables were not found");
  const ids = p.chats.map((id) => `'${id}'`).join();
  const out = {};
  for (const [t, where] of [
    ...tables, ["LearnerProfile", `"id" = '${p.learnerId}'`], ["ContactMessage", `"email" = '${p.email}'`],
    ["AiRequestLog", `"id" IN (${ids})`], ["AiRequestText", `"requestId" IN (${ids})`], ["AiTextErase", `"requestId" IN (${ids})`],
  ]) out[t] = (await db.$queryRawUnsafe(`SELECT x::text AS v FROM "${t}" x WHERE ${where} ORDER BY 1`)).map((r) => r.v);
  return { ...out, files: [...files].filter(([path]) => path === p.legacy || path.startsWith(cvFolder(p.userId))).sort() };
}

/** Makes both learners, and what all learners share */
async function make() {
  await empty();
  await db.role.createMany({ data: [ROLE, TESTED].map((id, i) => ({ id, title: "Data helper", description: "", onetId: String(i), onetTitle: "", onetVersion: "1" })) });
  await db.skill.createMany({ data: SKILLS.map((id) => ({ id, name: id.toUpperCase(), kind: "tool", onetVersion: "1" })) });
  await db.roleSkill.createMany({ data: SKILLS.map((skillId, position) => ({ roleId: ROLE, skillId, label: skillId, position, importance: "core" })) });
  await db.assessmentQuestion.createMany({ data: [ROLE, TESTED].flatMap((roleId) => ["A", "B"].flatMap((form) => Array.from({ length: FORM_SIZE[form] }, (_, position) => ({
    id: `${roleId}-${form}-${position}`, roleId, form, position, batch: 0, skillId: "sql", type: "mcq", prompt: `Question ${position}?`, points: POINTS[slotType(form, position)], options: ["right", "b", "c", "d"], answerIndex: 0,
  })))) });
  await db.lessonPrep.create({ data: { skillId: "sql", status: "ready" } });
  const lesson = { skillId: "sql", why: "It helps.", body: "Read the words.", minutes: 10, checklist: [] };
  await db.lesson.createMany({ data: [
    { ...lesson, id: LESSON, position: 0, kind: "learn", title: "First steps", quiz: [{ prompt: "What comes first here?", options: ["one", "two", "three"], answerIndex: 0 }] },
    { ...lesson, id: PRACTICE, position: 1, kind: "practice", title: "Try it", practice: "Write a query.", checklist: ["Names a table"],
      coachSteps: [{ level: "question", text: "What do you need first?" }, { level: "hint", text: "Look at the table." }, { level: "explain", text: "Pick the table, then the columns." }] },
  ] });
  A = await person("zebra", "Amina", "amina@example.com");
  B = await person("otter", "Badal", "badal@example.com");
  return { people: [A, B], files: [...files] };
}

let A, B, saved;
/** Runs one piece of SQL for every table */
const forTables = (sql) => db.$executeRawUnsafe(`DO $do$ DECLARE t text; BEGIN SET LOCAL session_replication_role = replica;
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP ${sql} END LOOP; END $do$`);
/** Puts everything back as make() left it. Making it once and copying it is many times faster than making it for each call. */
async function build(openTest = false) {
  if (!saved) {
    saved = await make();
    await db.$executeRawUnsafe("CREATE SCHEMA saved");
    await forTables("EXECUTE format('CREATE TABLE saved.%1$I AS TABLE public.%1$I', t);");
  } else {
    await forTables("EXECUTE format('DELETE FROM public.%I', t);");
    await forTables("EXECUTE format('INSERT INTO public.%1$I SELECT * FROM saved.%1$I', t);");
  }
  files.clear(); for (const [path, text] of saved.files) files.set(path, text);
  [A, B] = structuredClone(saved.people);
  jar.clear(); pushed = []; user = null; dropLater(); setAi(null); setSharing(true);
  if (openTest) {
    const s = await db.testSession.create({ data: {
      learnerId: A.learnerId, roleId: TESTED, form: "A", deadline: new Date(Date.now() + 3 * MIN), unlocked: 2,
      questionIds: [0, 1].map((n) => `${TESTED}-A-${n}`), optionOrder: {}, answers: { [`${TESTED}-A-0`]: 2 },
    } });
    A.session = s.id;
    A.secrets.push(s.id);
  }
}
const noLeak = (text, what) => { for (const s of A.secrets) assert.ok(!text.includes(s), `${what}: A's data came out (${s === A.mark ? "a text" : "an id"})`); };

// ---- The routes ----
const KEYS = { p256dh: "k".repeat(87), auth: "k".repeat(22) };
const SCHEDULE = { days: [2], time: "12:00", timeZone: "UTC" };
const WORK = { title: "Changed", summary: "Changed", skillIds: [], skillNames: [], date: "2026-02-02", url: null };
const versionOf = async (p) => (await readProfile(p.userId))?.version ?? null;
/** A profile to save. It also names A as its owner, which must count for nothing. */
const profileBody = async (me, cvFile) => {
  const mine = await readProfile(me.userId);
  delete mine.ageConfirmed; // an older page leaves it out
  return { ...mine, ...(cvFile && { cvFile: { ...mine.cvFile, pathname: cvFile } }), id: A.learnerId, learnerId: A.learnerId, authUserId: A.userId };
};
const CHAT = { page: "/dashboard", targetRole: "Data helper", baselineScore: null, readiness: null, gaps: [], reassessed: false, cvSkills: 0, skills: [], nextStep: "Read a lesson", modules: [] };
const NOBODY = 401, NO = 403, OK = 200;
const session = (rest = "") => `assessment/session/[id]${rest}`;
/** For a test that is already running: it goes on without an age answer (see openSession) */
const running = { open: true, params: () => ({ id: A.session }), other: 404, noAge: OK };

// own: A's own call. other: B with A's ids. out: signed out. closed, noAge: A's own call in that state.
// shows: A's own reply holds A's text, and B's holds B's text. keeps: A's own call changes nothing.
const ROUTES = [
  [session(), "GET", { ...running }],
  [session("/question/[n]"), "GET", { ...running, params: () => ({ id: A.session, n: "0" }) }],
  [session("/answer"), "PUT", { ...running, body: () => ({ n: 0, answer: 1 }), changes: "TestSession" }],
  [session("/extend"), "POST", { ...running, changes: "TestSession" }],
  [session("/report"), "POST", { ...running, body: () => ({ n: 0 }), changes: "QuestionReport" }],
  [session("/submit"), "POST", { ...running, body: () => ({ integrity: CLEAN }), changes: "TestSession" }],
  ["assessment/[roleId]/session", "POST", { open: true, params: () => ({ roleId: TESTED }), body: () => ({ form: "A" }), noAge: OK }],
  ["assessment/open", "GET", { open: true, out: OK, closed: OK, noAge: OK, otherSays: { open: null } }],
  ["assessment/results", "GET", { shows: true, out: OK, closed: OK, noAge: OK }],
  ["interview", "GET", {}],
  ["interview/[id]", "GET", { real: true, params: () => ({ id: A.interview }), other: 404 }],
  ["interview/[id]/answer", "POST", { real: true, params: () => ({ id: A.interview }), body: () => ({ n: 0, answer: "First I opened the file and then I checked every row twice" }), other: 404, changes: "InterviewSession" }],
  ["interview/[id]/answer", "DELETE", { real: true, params: () => ({ id: A.interview }), other: 404 }],
  ["path/[roleId]", "GET", { params: () => ({ roleId: ROLE }), shows: true }],
  ["path/progress", "PUT", { body: () => ({ lessonId: LESSON, reflection: "Changed", learnerId: A.learnerId }), changes: "LessonProgress" }],
  ["path/check", "POST", { body: () => ({ lessonId: LESSON, answers: [0] }), changes: "LessonProgress" }],
  ["path/time", "POST", { body: () => ({ lessonId: LESSON, seconds: 30 }), changes: "LessonProgress" }],
  ["path/report", "POST", { body: () => ({ lessonId: LESSON }), changes: "LessonProgress" }],
  ["coach", "GET", { query: () => `?lesson=${PRACTICE}` }],
  ["coach", "POST", { body: () => ({ lessonId: PRACTICE, ask: "answer", messages: [{ role: "user", text: "I would pick the table with sales" }] }), changes: "CoachUse" }],
  ["portfolio", "GET", { shows: true }],
  ["portfolio", "POST", { own: 201, other: 201, body: () => ({ ...WORK, learnerId: A.learnerId }), changes: "PortfolioItem" }],
  ["portfolio/[id]", "PUT", { params: () => ({ id: A.item }), body: () => WORK, other: 404, changes: "PortfolioItem" }],
  ["portfolio/[id]", "DELETE", { params: () => ({ id: A.item }), body: () => ({}), other: 404, changes: "PortfolioItem" }],
  // Also with a wrong version, which answers with the saved work sample
  ["portfolio/[id]", "PUT", { label: "with an old version", params: () => ({ id: A.item }), body: () => ({ ...WORK, updatedAt: "2020-01-01T00:00:00.000Z" }), own: 409, other: 404, shown: true }],
  ["portfolio/[id]", "DELETE", { label: "with an old version", params: () => ({ id: A.item }), body: () => ({ updatedAt: "2020-01-01T00:00:00.000Z" }), own: 409, other: 404, shown: true }],
  ["portfolio/import", "POST", { body: () => ({ items: [{ id: "new-key", title: "Old work" }] }), changes: "PortfolioItem" }],
  ["reminders", "GET", { shows: true }],
  ["reminders", "PUT", { body: () => SCHEDULE, changes: "Reminder" }],
  ["reminders", "DELETE", { changes: "Reminder" }],
  ["reminders/test", "PUT", { body: () => ({ endpoint: A.endpoint }), other: 404 }],
  ["uplift/[roleId]", "GET", { params: () => ({ roleId: ROLE }), shows: true }],
  ["uplift/[roleId]/share", "PUT", { params: () => ({ roleId: ROLE }), body: () => ({ name: "none" }), changes: "UpliftReport" }],
  ["uplift/[roleId]/share", "DELETE", { params: () => ({ roleId: ROLE }), changes: "UpliftReport" }],
  // A closed account can still get its data out, erase it or open again (app/api/account/close/route.ts)
  ["cv/file", "GET", { label: "saved file", query: () => `?p=${A.legacy}`, other: 404, shown: true, closed: OK, noAge: OK }],
  ["cv/file", "GET", { label: "file in the folder", query: () => `?p=${A.upload}`, other: 404, shown: true, closed: OK, noAge: OK }],
  ["cv/file", "DELETE", { label: "saved file", query: () => `?p=${A.legacy}`, own: 204, other: 404, closed: 204, noAge: 204, changes: "files" }],
  ["cv/file", "DELETE", { label: "file in the folder", query: () => `?p=${A.upload}&unsaved=1`, own: 204, other: 404, closed: 204, noAge: 204, changes: "files" }],
  ["cv/file", "DELETE", { label: "all", closed: OK, noAge: OK, changes: "files" }],
  ["cv/file", "POST", { raw: () => "A new CV in plain text", headers: () => ({ "x-cv-consent": "yes", "x-keep-version": CV_KEEP_VERSION }), changes: "files" }],
  ["cv/consent", "PUT", { headers: async (me) => ({ "x-consent-version": CV_CONSENT_VERSION, "x-profile-version": await versionOf(me) }), changes: "LearnerProfile" }],
  ["cv/summary", "POST", { body: () => ({ tone: "plain", projectIds: [A.item] }) }],
  ["profile", "GET", { shows: true, closed: OK, noAge: OK }],
  ["profile", "PUT", { body: (me) => profileBody(me), changes: "LearnerProfile" }],
  ["profile", "DELETE", { closed: OK, noAge: OK, changes: "LearnerProfile" }],
  ["account/export", "GET", { shows: true, closed: OK, noAge: OK }],
  ["account/close", "PUT", { closed: OK, noAge: OK, changes: "LearnerProfile" }],
  ["account/close", "DELETE", { closed: OK, noAge: OK }],
  ["account/ai-text", "GET", { closed: OK, noAge: OK }],
  ["account/ai-text", "PUT", { closed: OK, noAge: OK }],
  ["account/ai-text", "DELETE", { closed: OK, noAge: OK, changes: "AiRequestText" }],
];

/** Calls a route as `me` (null: signed out) */
async function call(path, method, o = {}, me = null) {
  // Read before signing in, with the ids the caller sends
  const [params, body, headers] = [o.params?.() ?? {}, await o.body?.(me ?? A), (await o.headers?.(me ?? A)) ?? {}];
  user = me?.user ?? null;
  const req = new Request(`http://localhost/api/${path.replace(/[[\]]/g, "")}${o.query?.() ?? ""}`, {
    method, headers: { ...(body && { "content-type": "application/json" }), ...headers }, ...(method !== "GET" && { body: o.raw?.() ?? (body && JSON.stringify(body)) }),
  });
  const res = await (await load(`app/api/${path}/route.ts`))[method](req, { params: Promise.resolve(params) });
  const text = await res.text();
  await runLater(); // work after the response counts too, and must not run into the next test
  return { status: res.status, text };
}
/** A fresh start for one call. `real`: an interview made by the app, because it needs its questions. */
async function fresh(o) {
  await build(o.open);
  if (o.real) {
    const { startInterview } = await load("lib/interview/session.ts");
    A.interview = (await startInterview({ userId: A.userId, name: "", names: [] }, ROLE, "text")).id;
    A.secrets.push(A.interview);
  }
  setAi(() => JSON.stringify({ points: [1, 2, 3, 4].map((n) => ({ n, quote: "", met: false })), tip: "Say what you found." }));
}

for (const [path, method, o] of ROUTES) {
  const { own = OK, other = OK, out = NOBODY, closed = NO, noAge = NO } = o;
  test(`${method} ${path}${o.label ? ` (${o.label})` : ""}`, async (t) => {
    await t.test("the owner's own call works", async () => {
      await fresh(o);
      const before = await rowsOf(A), r = await call(path, method, o, A);
      assert.equal(r.status, own, r.text);
      if (o.shows || o.shown) assert.ok(r.text.includes(A.mark), "it shows the owner's data");
      if (o.changes) assert.notDeepEqual((await rowsOf(A))[o.changes], before[o.changes], "it changes the owner's data");
    });
    await t.test("another learner gets nothing and changes nothing", async () => {
      await fresh(o);
      const before = await rowsOf(A), r = await call(path, method, o, B);
      assert.equal(r.status, other, r.text);
      noLeak(r.text, "reply");
      if (o.shows) assert.ok(r.text.includes(B.mark), "B still sees B's own data");
      if (o.otherSays) assert.deepEqual(JSON.parse(r.text), o.otherSays);
      assert.deepEqual(await rowsOf(A), before);
      assert.ok(!pushed.includes(A.endpoint));
    });
    // The world of the last call is used again when nothing may change: a new one takes most of the time.
    await t.test("signed out", async () => {
      const before = await rowsOf(A), r = await call(path, method, o);
      assert.equal(r.status, out, r.text);
      noLeak(r.text, "reply");
      assert.deepEqual(await rowsOf(A), before);
    });
    for (const [state, status, data] of [["closed account", closed, { deletionRequestedAt: new Date() }], ["age not confirmed", noAge, { deletionRequestedAt: null, ageConfirmedAt: null }]]) {
      await t.test(state, async () => {
        if (status !== NO) await fresh(o);
        await db.learnerProfile.update({ where: { id: A.learnerId }, data });
        const before = await rowsOf(A), r = await call(path, method, o, A);
        assert.equal(r.status, status, r.text);
        if (status !== NO) return;
        noLeak(r.text, "reply");
        assert.deepEqual(await rowsOf(A), before);
      });
    }
  });
}

// ---- Cases with more than one step ----
beforeEach(() => build());

test("both learners have rows in every table about learners", async () => {
  for (const p of [A, B]) for (const [table, rows] of Object.entries(await rowsOf(p))) if (table !== "AiTextErase") assert.ok(rows.length, `${table} is empty: add a row for it in person()`);
});

test("deleting B's account removes all of B and nothing of A", async () => {
  const before = await rowsOf(A);
  assert.equal((await call("profile", "DELETE", {}, B)).status, OK);
  assert.deepEqual(await rowsOf(A), before);
  const left = await rowsOf(B);
  for (const [table, rows] of Object.entries(left)) {
    // Contact messages stay, the request facts stay without the user, and the copied chat waits to be erased.
    if (table === "AiRequestLog") assert.ok(!rows.join().includes(B.userId));
    else assert.equal(rows.length, { ContactMessage: 1, AiTextErase: 1 }[table] ?? 0, table);
  }
});

test("an export with A's email that is not confirmed holds none of A's messages", async () => {
  const claim = (emailVerified) => call("account/export", "GET", {}, { ...B, user: { ...B.user, email: A.email, emailVerified } });
  assert.ok(!(await claim(false)).text.includes(A.mark));
  assert.ok((await claim(true)).text.includes(A.mark), "with a confirmed email the messages are there, so the check above can fail");
});

test("B can't put A's CV file on B's profile, and so can't open or delete it", async () => {
  const before = await rowsOf(A);
  for (const path of [A.legacy, A.upload]) {
    const r = await call("profile", "PUT", { body: (me) => profileBody(me, path) }, B);
    assert.equal(r.status, OK, r.text);
    assert.equal((await readProfile(B.userId)).cvFile.pathname, B.legacy);
    assert.equal((await call("cv/file", "GET", { query: () => `?p=${path}` }, B)).status, 404);
  }
  assert.deepEqual(await rowsOf(A), before);
});

test("B importing old work with A's key gets a work sample of B's own", async () => {
  const before = await rowsOf(A);
  assert.equal((await call("portfolio/import", "POST", { body: () => ({ items: [{ id: A.key, title: "Mine" }] }) }, B)).status, OK);
  assert.deepEqual(await rowsOf(A), before);
  assert.equal(await db.portfolioItem.count({ where: { learnerId: B.learnerId } }), 2);
});

test("a new CV summary never holds A's work, also with A's ids", async () => {
  const asked = async (me) => {
    let prompt = "";
    setAi((r) => { prompt += r.prompt; return "Seeking a data role. Skilled in EXCEL."; });
    const r = await call("cv/summary", "POST", { body: () => ({ tone: "plain", projectIds: [A.item] }) }, me);
    assert.equal(r.status, OK, r.text);
    return prompt;
  };
  assert.match(await asked(A), /Project: Sales sheet/);
  const prompt = await asked(B);
  assert.match(prompt, /^Skill: EXCEL/m, "B's own facts are there");
  assert.ok(!prompt.includes("Project:"));
  noLeak(prompt, "request to AI");
});

test("a chat is saved for the learner who wrote it, and AI gets nothing of A", async () => {
  const before = await rowsOf(A);
  const sent = [];
  fake.chatModel = new MockLanguageModelV4({ doStream: async (request) => {
    sent.push(JSON.stringify(request.prompt));
    return { stream: simulateReadableStream({ chunks: [
      { type: "stream-start", warnings: [] }, { type: "text-start", id: "1" }, { type: "text-delta", id: "1", delta: "Read your next lesson. " }, { type: "text-end", id: "1" },
      { type: "finish", finishReason: { unified: "stop", raw: "stop" }, usage: { inputTokens: { total: 1 }, outputTokens: { total: 1 } } },
    ] }) };
  } });
  const o = { body: () => ({ userId: A.userId, messages: [{ id: A.chats[0], role: "user", parts: [{ type: "text", text: "What is my next lesson?" }] }], context: CHAT }) };
  const r = await call("assistant", "POST", o, B);
  assert.equal(r.status, OK, r.text);
  assert.match(r.text, /Read your next lesson/);
  noLeak(r.text, "reply");
  assert.equal(sent.length, 1);
  noLeak(sent[0], "request to AI");
  assert.deepEqual(await rowsOf(A), before);
  assert.equal(await db.aiRequestLog.count({ where: { authUserId: A.userId } }), 2);
  assert.equal(await db.aiRequestLog.count({ where: { authUserId: B.userId, text: { input: "What is my next lesson?" } } }), 1);
  assert.equal((await call("assistant", "POST", o)).status, NOBODY);
  for (const data of [{ deletionRequestedAt: new Date() }, { deletionRequestedAt: null, ageConfirmedAt: null }]) {
    await db.learnerProfile.update({ where: { id: B.learnerId }, data });
    assert.equal((await call("assistant", "POST", o, B)).status, NO);
  }
});

test("on a shared browser, A's CV consent does not count for B", async () => {
  for (const p of [A, B]) await db.learnerProfile.delete({ where: { id: p.learnerId } });
  const { keepConsentProof } = await load("lib/cv/consent-proof.ts"), { requireCvConsent } = await load("lib/cv/require-consent.ts");
  await keepConsentProof(A.userId, CV_CONSENT_VERSION);
  assert.equal(await requireCvConsent(A.userId), null);
  assert.equal((await requireCvConsent(B.userId)).status, NO);
});

test("a shared result shows no other data, and closing the account hides it", async () => {
  const page = await readPublicResult(A.publicId);
  assert.equal(page.name, "Shared zebra");
  for (const s of A.secrets.slice(1)) assert.ok(!JSON.stringify(page).includes(s));
  await call("account/close", "PUT", {}, A);
  assert.equal(await readPublicResult(A.publicId), null);
});

test("only our own server can continue writing a test", async () => {
  assert.equal((await call("assessment/[roleId]/continue", "POST", { params: () => ({ roleId: ROLE }) }, B)).status, NO);
});

// One browser has one push address, so it moves to whoever turned reminders on last (lib/reminders/server.ts). The address
// is a long secret that only the browser knows. This test keeps that rule visible: B gets the device, but nothing about A.
test("a browser that changes hands sends B's reminders, not A's", async () => {
  const r = await call("reminders", "PUT", { body: () => ({ ...SCHEDULE, device: { endpoint: A.endpoint, keys: KEYS } }) }, B);
  assert.equal(r.status, OK, r.text);
  assert.equal((await db.pushDevice.findUniqueOrThrow({ where: { endpoint: A.endpoint } })).learnerId, B.learnerId);
  assert.equal((await db.reminder.findUniqueOrThrow({ where: { learnerId: A.learnerId } })).time, "08:00");
  assert.ok(!r.text.includes(A.learnerId) && !r.text.includes(A.userId));
  assert.equal((await call("reminders/test", "PUT", { body: () => ({ endpoint: A.endpoint }) }, A)).status, 404);
});
