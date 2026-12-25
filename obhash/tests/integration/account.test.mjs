// /api/account/* (close, reopen, saved chats, export) and which sign-in requests /api/auth/* passes on
import { blob, call, db, learner, load, reset, route, setAuthDown, signIn } from "../helpers/server.mjs";
import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";

mock.method(console, "error", () => {}); // the failures below are on purpose
const close = await route("account/close"), aiText = await route("account/ai-text"), exporting = await route("account/export");
const auth = await route("auth/[...path]"), profile = await route("profile");
const { cvFolder } = await load("lib/cv/file-owner.ts");

const OLD = new Date("2026-01-01T00:00:00Z"), DAY = 86_400_000;
const row = (authUserId = "me") => db.learnerProfile.findUnique({ where: { authUserId } });
const LOG = { feature: "assistant", requestedModel: "m", durationMs: 1, status: "ok", environment: "test" };
const chat = (authUserId, input, more = {}) => db.aiRequestLog.create({ data: { ...LOG, authUserId, text: { create: { input, output: "Hi", ...more } } } });
const copiedChat = (authUserId, textTable) => db.aiRequestLog.create({ data: { ...LOG, authUserId, textTable } });
const tableOf = (at) => `chats_${new Date(at).toISOString().slice(0, 10).replaceAll("-", "")}`;

// signIn() gives no email address, and the export needs one.
const plainSession = globalThis.testDb.getSession;
const signInWithEmail = (id, more = {}) => {
  globalThis.testDb.getSession = async () => ({ data: { user: { id, name: "Nadia", email: `${id}@example.com`, emailVerified: true, createdAt: OLD, ...more } } });
};
beforeEach(async () => { await reset(); signIn("me", "Nadia"); });
afterEach(() => { globalThis.testDb.getSession = plainSession; });

const ALL = [close.PUT, close.DELETE, aiText.GET, aiText.PUT, aiText.DELETE, exporting.GET];

test("visitors who are signed out are refused everywhere", async () => {
  await learner("me", { updatedAt: OLD });
  const before = await row();
  signIn(null);
  for (const handler of ALL) {
    const r = await call(handler);
    assert.equal(r.status, 401);
    assert.deepEqual(r.body, { error: "Sign in first." });
    assert.equal(r.headers.get("cache-control"), "private, no-store");
  }
  assert.deepEqual(await row(), before);
});

test("it says so when sign-in or the database is not there", async () => {
  setAuthDown(true);
  for (const handler of ALL) assert.equal((await call(handler)).status, 500);
  setAuthDown(false);
  delete process.env.DATABASE_URL;
  for (const handler of ALL) assert.equal((await call(handler)).status, 503);
});

// ---- Close and reopen ----
test("closing needs a saved profile", async () => {
  await learner("other");
  for (const handler of [close.PUT, close.DELETE]) assert.equal((await call(handler)).status, 404);
  assert.equal((await row("other")).deletionRequestedAt, null);
});

test("closing sets a date, deletes nothing, and touches no other account", async () => {
  await learner("me", { skills: { create: { skillId: "sql", confidence: "high", evidence: "x", position: 0 } } });
  await learner("other");
  const r = await call(close.PUT);
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, { ok: true });
  assert.ok((await row()).deletionRequestedAt);
  assert.equal(await db.learnerSkill.count(), 1);
  assert.equal((await row("other")).deletionRequestedAt, null);
  assert.equal((await call(profile.GET)).body.closed, true);
});

test("closing twice keeps the first date", async () => {
  await learner("me", { deletionRequestedAt: OLD });
  assert.equal((await call(close.PUT)).status, 200);
  assert.deepEqual((await row()).deletionRequestedAt, OLD);
});

test("reopening gives the account back, and is harmless when it is open", async () => {
  await learner("me", { deletionRequestedAt: OLD });
  for (let i = 0; i < 2; i++) assert.deepEqual((await call(close.DELETE)).body, { ok: true });
  assert.equal((await row()).deletionRequestedAt, null);
  assert.equal((await call(profile.GET)).body.profile.profile.name, "Nadia Rahman");
});

// ---- Saved chats ----
test("without a saved profile the choice about chats is none, and stays none", async () => {
  for (const handler of [aiText.GET, aiText.PUT, aiText.DELETE]) assert.deepEqual((await call(handler)).body, { chats: "none" });
  assert.equal(await db.learnerProfile.count(), 0);
});

test("chats are saved until the learner switches that off", async () => {
  await learner("me");
  assert.deepEqual((await call(aiText.GET)).body, { chats: "on" });
  assert.deepEqual((await call(aiText.DELETE)).body, { chats: "off" });
  assert.deepEqual((await call(aiText.GET)).body, { chats: "off" });
  assert.deepEqual((await call(aiText.PUT)).body, { chats: "on" });
  assert.equal((await row()).aiTextOptOutAt, null);
});

test("switching chats off erases the saved ones of this learner only", async () => {
  await learner("me"); await learner("other");
  await db.aiTextBatch.create({ data: { id: "batch-1", tableName: "chats_20990102", status: "loading" } });
  await chat("me", "mine, waiting");
  const moving = await chat("me", "mine, being copied", { batchId: "batch-1" });
  const copied = await copiedChat("me", "chats_20990101");
  await chat("other", "theirs");
  assert.equal((await call(aiText.DELETE)).status, 200);
  assert.deepEqual((await db.aiRequestText.findMany()).map((t) => t.input), ["theirs"]);
  assert.equal(await db.aiRequestLog.count({ where: { authUserId: "me" } }), 0);
  assert.equal(await db.aiRequestLog.count(), 4, "the basic facts stay");
  const erase = Object.fromEntries((await db.aiTextErase.findMany()).map((e) => [e.requestId, e.tableName]));
  assert.deepEqual(erase, { [moving.id]: "chats_20990102", [copied.id]: "chats_20990101" });
  await call(aiText.PUT);
  assert.equal(await db.aiRequestLog.count({ where: { authUserId: "me" } }), 0, "switching on brings nothing back");
});

test("switching off twice keeps the first date, and an open page stays up to date", async () => {
  await learner("me", { aiTextOptOutAt: OLD, updatedAt: OLD });
  await call(aiText.DELETE);
  const saved = await row();
  assert.deepEqual(saved.aiTextOptOutAt, OLD);
  assert.deepEqual(saved.updatedAt, OLD);
});

test("a closed account can still erase its chats", async () => {
  await learner("me", { deletionRequestedAt: OLD });
  await chat("me", "mine");
  assert.deepEqual((await call(aiText.DELETE)).body, { chats: "off" });
  assert.equal(await db.aiRequestText.count(), 0);
});

// ---- Export ----
test("someone without a saved profile gets their sign-in details and empty lists", async () => {
  signInWithEmail("empty");
  const r = await call(exporting.GET);
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.signIn, { id: "empty", name: "Nadia", email: "empty@example.com", emailConfirmed: true, photo: null, createdAt: OLD.toISOString() });
  assert.equal(r.body.profile, null);
  for (const key of ["skills", "testResults", "testSessions", "portfolio", "interviews", "contactMessages", "storedCvFiles"]) assert.deepEqual(r.body[key], [], key);
  assert.deepEqual(r.body.aiRequests.requests, []);
});

test("the export holds the learner's data, and nobody else's", async () => {
  for (const [id, mark] of [["owner", "zebra"], ["other", "otter"]]) {
    await learner(id, {
      name: `Name ${mark}`, skills: { create: { skillId: "sql", confidence: "high", evidence: `Quote ${mark}`, position: 0 } },
      portfolio: { create: { title: `Work ${mark}`, doneOn: OLD, importKey: `import-key-${mark}` } },
      pushDevices: { create: { endpoint: `https://push.test/${mark}`, p256dh: `p256dh-${mark}`, auth: `auth-${mark}` } },
    });
    await db.contactMessage.create({ data: { name: mark, email: `${id}@example.com`, topic: "learner", message: `Message ${mark}` } });
    await chat(id, `Chat ${mark}`);
    blob.files.set(`${cvFolder(id)}cv-File1.pdf`, { body: Buffer.from("%PDF"), contentType: "application/pdf" });
  }
  signInWithEmail("owner");
  const { status, body, text } = await call(exporting.GET);
  assert.equal(status, 200);
  assert.equal(body.profile.name, "Name zebra");
  assert.equal(body.skills[0].evidence, "Quote zebra");
  assert.equal(body.portfolio[0].title, "Work zebra");
  assert.equal(body.reminderDevices[0].endpoint, "https://push.test/zebra");
  assert.equal(body.contactMessages[0].message, "Message zebra");
  assert.equal(body.aiRequests.requests[0].waitingText.input, "Chat zebra");
  const path = `${cvFolder("owner")}cv-File1.pdf`;
  assert.deepEqual(body.storedCvFiles.map((f) => [f.pathname, f.download]), [[path, `/api/cv/file?p=${encodeURIComponent(path)}`]]);
  assert.ok(!text.includes("otter") && !text.includes(cvFolder("other")));
  for (const secret of ["p256dh-zebra", "auth-zebra", "import-key-zebra", '"learnerId"']) assert.ok(!text.includes(secret), secret);
});

test("answers from finished tests can be read, but answer keys and marking notes stay on the server", async () => {
  const { id: learnerId } = await learner("tester");
  const q = { roleId: "analyst", form: "A", batch: 0, skillId: "sql", points: 5 };
  await db.assessmentQuestion.createMany({ data: [
    { ...q, id: "q-0", position: 0, type: "mcq", prompt: "Which one filters rows?", options: ["ORDER BY", "WHERE"], answerIndex: 1 },
    { ...q, id: "q-1", position: 1, type: "short", prompt: "What is a join?", options: [], rubric: "SECRET RUBRIC" },
    { ...q, id: "q-2", position: 2, type: "short", prompt: "NOT ANSWERED YET", options: [], rubric: "SECRET RUBRIC" },
  ] });
  const answers = { "q-0": 0, "q-1": "It combines tables" };
  await db.testResult.create({ data: { learnerId, roleId: "analyst", form: "A", takenAt: OLD, scorePct: 25, bySkill: { sql: 25 }, answers, integrity: {} } });
  await db.testSession.create({ data: {
    learnerId, roleId: "analyst", form: "A", deadline: OLD, submittedAt: OLD, questionIds: ["q-0", "q-1"], answers,
    sheet: { "q-0": { skillId: "sql", points: 5, share: 0 }, "q-1": { skillId: "sql", points: 5, share: 0.5, met: [true, false] } },
  } });
  signInWithEmail("tester");
  const { body, text } = await call(exporting.GET);
  assert.deepEqual(body.testResults[0].answersInWords, [{ question: "Which one filters rows?", yourAnswer: "ORDER BY" }, { question: "What is a join?", yourAnswer: "It combines tables" }]);
  assert.deepEqual(body.testSessions[0].writtenAnswerMarks, [{ question: "q-1", pointsCovered: 1, pointsPossible: 2 }]);
  for (const secret of ["SECRET RUBRIC", "NOT ANSWERED YET", "answerIndex", '"sheet"', '"share"']) assert.ok(!text.includes(secret), secret);
});

test("contact messages are left out when the email address is not confirmed", async () => {
  await db.contactMessage.create({ data: { name: "A", email: "unsure@example.com", topic: "other", message: "Hello" } });
  signInWithEmail("unsure", { emailVerified: false });
  assert.deepEqual((await call(exporting.GET)).body.contactMessages, []);
  signInWithEmail("unsure", { email: "Unsure@Example.com" });
  assert.equal((await call(exporting.GET)).body.contactMessages.length, 1);
});

test("the export says which chats are still in BigQuery", async () => {
  const now = await copiedChat("copied", tableOf(Date.now())), old = await copiedChat("copied", tableOf(Date.now() - 70 * DAY));
  const erased = await copiedChat("copied", tableOf(Date.now()));
  await db.aiTextErase.create({ data: { requestId: erased.id, tableName: erased.textTable, doneAt: new Date() } });
  signInWithEmail("copied");
  const { requests } = (await call(exporting.GET)).body.aiRequests;
  assert.deepEqual(Object.fromEntries(requests.map((r) => [r.id, r.textInBigQuery])), { [now.id]: true, [old.id]: false, [erased.id]: false });
});

test("a closed account can export, also when file storage is down", async () => {
  await learner("closed", { deletionRequestedAt: OLD });
  signInWithEmail("closed");
  blob.fail = true;
  const r = await call(exporting.GET);
  assert.equal(r.status, 200);
  assert.equal(r.body.profile.name, "Nadia Rahman");
  assert.match(r.body.storedCvFiles, /couldn't list your CV files/);
});

test("a learner can export ten times a minute, and others are not held up", async () => {
  signInWithEmail("busy");
  for (let i = 0; i < 10; i++) assert.equal((await call(exporting.GET)).status, 200);
  assert.equal((await call(exporting.GET)).status, 429);
  signInWithEmail("calm");
  assert.equal((await call(exporting.GET)).status, 200);
});

// ---- Sign-in requests ----
const post = (path) => call(auth.POST, { json: {}, params: { path: path.split("/") } });

test("Google sign-in and sign-out are passed on", async () => {
  for (const path of ["sign-in/social", "sign-out"]) {
    const r = await post(path);
    assert.equal(r.status, 200, path);
    assert.deepEqual(r.body, { passedOn: true });
  }
  assert.deepEqual((await call(auth.GET, { params: { path: ["get-session"] } })).body, { passedOn: true });
});

test("every other way to sign in, sign up or set a password is refused", async () => {
  for (const path of ["sign-up", "sign-up/email", "Sign-Up/email", "sign-in", "sign-in/email", "SIGN-IN/email", "sign-in/email-otp", "sign-in/social/x", "forget-password", "reset-password", "change-password", "email-otp/reset-password"]) {
    const r = await post(path);
    assert.equal(r.status, 404, path);
    assert.deepEqual(r.body, { error: "Not found." });
  }
});
