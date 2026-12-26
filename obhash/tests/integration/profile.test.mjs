// /api/profile: reading, saving and deleting the learner's own profile
import { blob, call, cookieJar, db, learner, load, reset, route, setAuthDown, signIn } from "../helpers/server.mjs";
import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";

mock.method(console, "error", () => {}); // the failures below are on purpose
const { GET, PUT, DELETE } = await route("profile");
const consent = await route("cv/consent"), cvFile = await route("cv/file");
const { cvFolder } = await load("lib/cv/file-owner.ts");
const { CV_CONSENT_VERSION, CV_KEEP_VERSION, ADDED_BY_YOU } = await load("lib/cv/consent.ts");
const { SCORING_VERSION } = await load("lib/scoring.ts");

const OLD = new Date("2026-01-01T00:00:00Z");
const ME = { authUserId: "me" }, OTHER = { authUserId: "other" };
const SQL = { skillId: "sql", confidence: "high", evidence: "Built reports in SQL" }, EXCEL = { skillId: "excel", confidence: "check", evidence: ADDED_BY_YOU };
const CV = { headline: "Data intern", experience: [], education: [], allSkills: ["SQL"], certifications: [], languages: [], readAt: "2026-01-01" };
const LEGACY = "cvs/old-browser-1/cv-Old1.pdf", OWN = `${cvFolder("me")}cv-New1.pdf`, THEIRS = `${cvFolder("other")}cv-Their1.pdf`;
const file = (pathname) => ({ pathname, name: "cv.pdf", size: 4, type: "pdf", uploadedAt: "2026-01-01" });
const store = (...paths) => { for (const p of paths) blob.files.set(p, { body: Buffer.from("%PDF"), contentType: "application/pdf" }); };
const body = (more = {}) => ({
  profile: { name: "Nadia Rahman", status: "student", education: "bachelor", weeklyHours: 5, language: "en" },
  targetRoleId: null, cvConsent: false, ageConfirmed: true, cvProfile: null, cvFile: null, confirmedSkills: [], ...more,
});
const row = (where = ME) => db.learnerProfile.findUnique({ where, include: { skills: { orderBy: { position: "asc" } } } });
const version = async () => (await call(GET)).body.profile.version;
const put = (more) => call(PUT, { json: body(more) });
/** Saves on top of what is saved now */
const save = async (more) => put({ version: await version(), ...more });

beforeEach(async () => { await reset(); signIn("me", "Nadia Rahman"); });

test("visitors who are signed out can't read, save or delete a profile", async () => {
  await learner("me");
  signIn(null);
  for (const r of [await call(GET), await put(), await call(DELETE)]) {
    assert.equal(r.status, 401);
    assert.deepEqual(r.body, { error: "Sign in first." });
  }
  assert.equal(await db.learnerProfile.count(), 1);
});

test("it says so when sign-in or the database is not there", async () => {
  setAuthDown(true);
  for (const r of [await call(GET), await put(), await call(DELETE)]) assert.equal(r.status, 500);
  setAuthDown(false);
  delete process.env.DATABASE_URL;
  assert.equal((await call(GET)).status, 503);
});

test("a new learner has no profile, and the answer is never cached", async () => {
  const r = await call(GET);
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, { profile: null });
  assert.equal(r.headers.get("cache-control"), "private, no-store");
});

test("the first save makes the profile, with its skills in order", async () => {
  const r = await put({ targetRoleId: "junior-data-analyst", confirmedSkills: [SQL, EXCEL], skillOrder: { "junior-data-analyst": ["excel", "sql"] } });
  assert.equal(r.status, 200);
  assert.equal(r.body.ok, true);
  const saved = await row();
  assert.equal(saved.name, "Nadia Rahman");
  assert.equal(saved.weeklyHours, 5);
  assert.ok(saved.ageConfirmedAt);
  assert.deepEqual(saved.skills.map((s) => [s.skillId, s.position, s.confidence]), [["sql", 0, "high"], ["excel", 1, "check"]]);
  const { profile } = (await call(GET)).body;
  assert.equal(profile.version, r.body.version);
  assert.equal(profile.ageConfirmed, true);
  assert.equal(profile.targetRoleId, "junior-data-analyst");
  assert.deepEqual(profile.confirmedSkills, [SQL, EXCEL]);
  assert.deepEqual(profile.skillOrder, { "junior-data-analyst": ["excel", "sql"] });
  assert.deepEqual(profile.results, {});
});

test("a first save without a confirmed age is refused", async () => {
  for (const ageConfirmed of [undefined, false]) {
    const r = await put({ ageConfirmed });
    assert.equal(r.status, 403);
    assert.equal(r.body.age, true);
  }
  assert.equal(await row(), null);
});

test("wrong input is refused and saves nothing", async () => {
  const { profile } = body();
  const wrong = [
    {}, { profile: { ...profile, name: "  " } }, { profile: { ...profile, status: "retired" } }, { profile: { ...profile, weeklyHours: 81 } },
    { confirmedSkills: [SQL, SQL] }, { confirmedSkills: [{ ...SQL, confidence: "sure" }] }, { cvFile: file("cvs/../secret.pdf") }, { cvConsent: "yes" },
  ].map((more, i) => (i ? body(more) : {}));
  for (const json of wrong) assert.equal((await call(PUT, { json })).status, 400, JSON.stringify(json).slice(0, 200));
  assert.equal((await call(PUT, { raw: "{not json" })).status, 400);
  assert.equal((await call(PUT, { raw: "x".repeat(300_001) })).status, 413);
  assert.equal(await db.learnerProfile.count(), 0);
});

test("a page that is out of date can't overwrite a newer save", async () => {
  await learner("me", { createdAt: OLD, updatedAt: OLD });
  const old = await version();
  assert.equal((await put({ version: old, targetRoleId: "first" })).status, 200);
  for (const stale of [old, undefined, null]) {
    const r = await put({ version: stale, targetRoleId: "second" });
    assert.equal(r.status, 409);
    assert.equal(r.body.stale, true);
  }
  assert.equal((await row()).targetRoleId, "first");
});

test("a copy of a deleted profile can't bring it back", async () => {
  await learner("me");
  const old = await version();
  await call(DELETE);
  assert.equal((await put({ version: old })).status, 409);
  assert.equal(await row(), null);
});

test("a later save replaces the skills, and keeps the age date and the skill order when the page leaves them out", async () => {
  await learner("me", { ageConfirmedAt: OLD, skillOrder: { a: ["sql"] }, skills: { create: { ...SQL, position: 0 } } });
  assert.equal((await save({ ageConfirmed: undefined, confirmedSkills: [EXCEL] })).status, 200);
  const saved = await row();
  assert.deepEqual(saved.skills.map((s) => s.skillId), ["excel"]);
  assert.deepEqual(saved.ageConfirmedAt, OLD);
  assert.deepEqual(saved.skillOrder, { a: ["sql"] });
});

test("the user comes from the session, never from the request", async () => {
  const other = await learner("other", { name: "Badal", updatedAt: OLD });
  assert.equal((await put({ id: other.id, authUserId: "other", learnerId: other.id })).status, 200);
  assert.deepEqual(await db.learnerProfile.findUnique({ where: OTHER }), other);
  assert.notEqual((await row()).id, other.id);
  assert.ok(!(await call(GET)).text.includes("Badal"));
});

test("a closed account can't be saved, and shows only its CV file", async () => {
  await learner("me", { deletionRequestedAt: OLD, cvFile: file(LEGACY) });
  assert.deepEqual((await call(GET)).body, { profile: null, closed: true, blocked: false, cvFile: file(LEGACY) });
  const r = await put({ targetRoleId: "changed" });
  assert.equal(r.status, 403);
  assert.equal(r.body.closed, true);
  assert.equal((await row()).targetRoleId, null);
});

test("saved test results come back by role, as baseline and re-assessment", async () => {
  const { id: learnerId } = await learner("me");
  for (const [form, scorePct] of [["A", 40], ["B", 70]]) {
    await db.testResult.create({ data: { learnerId, roleId: "analyst", form, takenAt: OLD, scorePct, bySkill: { sql: scorePct }, answers: {}, integrity: { tabSwitches: 0, pastes: 0 }, scoringVersion: SCORING_VERSION } });
  }
  const { analyst } = (await call(GET)).body.profile.results;
  assert.equal(analyst.baseline.scorePct, 40);
  assert.equal(analyst.reassessment.scorePct, 70);
  assert.equal(analyst.baseline.takenAt, OLD.toISOString());
});

test("consent given during sign-up moves from the cookie to the first save", async () => {
  assert.equal((await call(consent.PUT, { headers: { "x-age-confirmed": "yes", "x-consent-version": CV_CONSENT_VERSION } })).status, 200);
  assert.equal(cookieJar.size, 1);
  assert.equal((await put({ cvConsent: true, cvProfile: CV })).status, 200);
  const saved = await row();
  assert.equal(saved.cvConsentVersion, CV_CONSENT_VERSION);
  assert.ok(saved.cvConsentAt);
  assert.equal(cookieJar.size, 0);
  assert.equal((await call(GET)).body.profile.askConsent, false);
});

test("the page's word alone is no proof of consent, so it is asked again", async () => {
  await put({ cvConsent: true });
  assert.equal((await row()).cvConsentVersion, null);
  assert.equal((await call(GET)).body.profile.askConsent, true);
});

test("another person's consent cookie on the same browser does not count", async () => {
  signIn("other");
  await call(consent.PUT, { headers: { "x-age-confirmed": "yes", "x-consent-version": CV_CONSENT_VERSION } });
  signIn("me");
  await put({ cvConsent: true });
  assert.equal((await row()).cvConsentVersion, null);
});

test("taking consent back is dated and drops the lines quoted from the CV", async () => {
  await learner("me", { cvConsent: true, cvConsentAt: OLD, cvConsentVersion: CV_CONSENT_VERSION });
  assert.equal((await save({ cvConsent: false, confirmedSkills: [SQL] })).status, 200);
  const saved = await row();
  assert.equal(saved.cvConsent, false);
  assert.ok(saved.cvConsentWithdrawnAt);
  assert.deepEqual(saved.skills.map((s) => [s.skillId, s.evidence]), [["sql", ADDED_BY_YOU]]);
});

test("another learner's CV file is not saved, but the rest of the profile is", async () => {
  store(THEIRS, LEGACY);
  await learner("me", { cvFile: file(LEGACY) });
  assert.equal((await save({ cvFile: file(THEIRS), targetRoleId: "changed" })).status, 200);
  const saved = await row();
  assert.equal(saved.cvFile.pathname, LEGACY);
  assert.equal(saved.targetRoleId, "changed");
  assert.deepEqual([...blob.files.keys()].sort(), [THEIRS, LEGACY].sort());
});

test("a new CV file gets the date it was kept, and the one it replaces is deleted", async () => {
  const before = `${cvFolder("me")}cv-Before1.pdf`;
  store(before);
  await learner("me", { cvConsent: true, cvConsentAt: OLD, cvConsentVersion: CV_CONSENT_VERSION, cvFile: file(before), cvFileKeptAt: OLD });
  const up = await call(cvFile.POST, { raw: "%PDF-1.7 new", headers: { "x-cv-consent": "yes", "x-keep-version": CV_KEEP_VERSION } });
  assert.equal(up.status, 200);
  assert.equal((await save({ cvConsent: true, cvFile: file(up.body.pathname) })).status, 200);
  const saved = await row();
  assert.equal(saved.cvFile.pathname, up.body.pathname);
  assert.equal(saved.cvFileKeptVersion, CV_KEEP_VERSION);
  assert.ok(saved.cvFileKeptAt > OLD);
  assert.deepEqual([...blob.files.keys()], [up.body.pathname]);
  assert.equal(cookieJar.size, 0);
});

test("a new CV file without proof of the choice gets no date", async () => {
  store(OWN);
  await learner("me", { cvFile: file(LEGACY), cvFileKeptAt: OLD, cvFileKeptVersion: "old" });
  assert.equal((await save({ cvFile: file(OWN) })).status, 200);
  const saved = await row();
  assert.equal(saved.cvFileKeptAt, null);
  assert.equal(saved.cvFileKeptVersion, null);
});

test("when storage is down, a file from an old folder is not lost and nothing is saved", async () => {
  store(LEGACY, OWN);
  await learner("me", { cvFile: file(LEGACY) });
  const v = await version();
  blob.fail = true;
  assert.equal((await put({ version: v, cvFile: file(OWN) })).status, 500);
  assert.equal((await row()).cvFile.pathname, LEGACY);
  assert.ok(blob.files.has(LEGACY));
});

test("when storage is down, replacing a file in the account's own folder still saves", async () => {
  const next = `${cvFolder("me")}cv-Next1.pdf`;
  store(OWN, next);
  await learner("me", { cvFile: file(OWN) });
  const v = await version();
  blob.fail = true;
  assert.equal((await put({ version: v, cvFile: file(next) })).status, 200);
  assert.equal((await row()).cvFile.pathname, next);
});

test("deleting removes the profile, everything under it and every CV file, and nothing of others", async () => {
  store(LEGACY, OWN, THEIRS);
  cookieJar.set("__Secure-obhash-cv-consent", "x").set("__Secure-obhash-cv-keep", "x");
  await learner("me", { cvFile: file(LEGACY), skills: { create: { ...SQL, position: 0 } }, portfolio: { create: { title: "Sheet", doneOn: OLD } }, reminder: { create: { days: [1], time: "08:00", timeZone: "UTC", nextAt: OLD } } });
  await learner("other", { skills: { create: { ...SQL, position: 0 } } });
  const log = { feature: "assistant", requestedModel: "m", durationMs: 1, status: "ok", environment: "test" };
  for (const authUserId of ["me", "other"]) await db.aiRequestLog.create({ data: { ...log, authUserId, text: { create: { input: `chat of ${authUserId}`, output: "hi" } } } });
  const copied = await db.aiRequestLog.create({ data: { ...log, authUserId: "me", textTable: "chats_20990101" } });

  const r = await call(DELETE);
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, { ok: true });
  assert.deepEqual((await db.learnerProfile.findMany()).map((p) => p.authUserId), ["other"]);
  assert.equal(await db.learnerSkill.count(), 1);
  assert.equal(await db.portfolioItem.count() + await db.reminder.count(), 0);
  assert.deepEqual([...blob.files.keys()], [THEIRS]);
  assert.equal(cookieJar.size, 0);
  assert.equal(await db.aiRequestLog.count(), 3, "the basic facts stay, without the user");
  assert.equal(await db.aiRequestLog.count({ where: { authUserId: "me" } }), 0);
  assert.deepEqual((await db.aiRequestText.findMany()).map((t) => t.input), ["chat of other"]);
  assert.deepEqual((await db.aiTextErase.findMany()).map((e) => [e.requestId, e.tableName]), [[copied.id, "chats_20990101"]]);
});

test("when the CV files can't be deleted, the profile stays so the learner can try again", async () => {
  store(OWN);
  await learner("me", { cvFile: file(OWN) });
  blob.fail = true;
  assert.equal((await call(DELETE)).status, 502);
  assert.equal((await row()).cvFile.pathname, OWN);
});

test("deleting works without a saved profile and for a closed account", async () => {
  assert.equal((await call(DELETE)).status, 200);
  await learner("me", { deletionRequestedAt: OLD });
  assert.equal((await call(DELETE)).status, 200);
  assert.equal(await row(), null);
});
