// /api/cv (reading a CV with AI), /api/cv/consent, /api/cv/file and /api/cv/summary
import { blob, call as callRoute, cookieJar, db, learner, load, reset, role, route, runLater, setAi, setAuthDown, signIn } from "../helpers/server.mjs";
import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";

mock.method(console, "error", () => {}); // the failures below are on purpose
mock.method(console, "warn", () => {});
// The made-up generateText() gives only text. The CV reader asks for data, so it is read from that text. Set before the routes load.
const textOnly = globalThis.testDb.generateText;
globalThis.testDb.generateText = async (request) => {
  const answer = await textOnly(request);
  return request.output ? { ...answer, output: JSON.parse(answer.text) } : answer;
};
const read = await route("cv"), consent = await route("cv/consent"), files = await route("cv/file"), summary = await route("cv/summary"), profile = await route("profile");
const { cvFolder } = await load("lib/cv/file-owner.ts");
const { ADDED_BY_YOU, CV_CONSENT_FIRST, CV_CONSENT_VERSION, CV_KEEP_VERSION } = await load("lib/cv/consent.ts");
const { NEMOTRON } = await load("lib/ai/rate-limit.ts");

const OLD = new Date("2026-01-01T00:00:00Z");
const AGREED = { cvConsent: true, cvConsentAt: OLD, cvConsentVersion: CV_CONSENT_VERSION };
const row = (authUserId) => db.learnerProfile.findUnique({ where: { authUserId } });
let address = 0;
/** Each call comes from a new address, so the limit for signed-out visitors is met only by its own test */
async function call(handler, o = {}) {
  const r = await callRoute(handler, { ...o, headers: { "x-forwarded-for": `10.0.0.${++address}`, ...o.headers } });
  await runLater(); // saves the facts about AI requests
  return r;
}
/** Signs in as a learner who agreed to CV reading. A new id for each test: the limits per account last for the whole file. */
async function agreed(id, more = {}) { signIn(id, "Nadia Rahman"); return learner(id, { ...AGREED, ...more }); }
beforeEach(async () => { await reset(); process.env.AI_GATEWAY_API_KEY = "test"; });

/** The states in which a feature refuses someone: [status, sign in or change the profile] */
async function refusals(id, send) {
  signIn(null);
  assert.equal((await send()).status, 401, "signed out");
  await agreed(id, { deletionRequestedAt: OLD });
  assert.equal((await send()).status, 403, "closed");
  await db.learnerProfile.update({ where: { authUserId: id }, data: { deletionRequestedAt: null, ageConfirmedAt: null } });
  assert.equal((await send()).status, 403, "age not confirmed");
  setAuthDown(true);
  assert.equal((await send()).status, 503, "sign-in is down");
  setAuthDown(false);
}

// ---- Reading a CV ----
const CV = `Nadia Rahman
nadia@example.com | +8801712345678
Skills: SQL, Microsoft Excel
Experience
Data Intern, Acme Ltd, 2022 - 2023
Built weekly sales reports in SQL
Education
B.Sc. Mathematics, City College, 2021`;
const ANSWER = {
  name: "", education: "B.Sc. Mathematics", status: "graduate", allSkills: ["SQL", "Microsoft Excel", "Kubernetes"], headline: "Data intern nadia@example.com",
  experience: [{ title: "Data Intern", company: "Acme Ltd", start: "2022", end: "2023", summary: "Built weekly sales reports" }, { title: "Astronaut", company: "Moon Base", start: "", end: "", summary: "" }],
  educationHistory: [{ degree: "B.Sc. Mathematics", school: "City College", year: "2021" }], certifications: [], languages: [],
};
const readCv = (more = {}) => call(read.POST, { json: { text: CV, consent: true, ...more } });

test("reading a CV is refused when signed out, closed, without an age, or when sign-in is down", () => refusals("read-refused", readCv));

test("reading a CV needs our own record of consent, not only the page's word", async () => {
  for (const [id, more] of [["read-no-consent", { cvConsent: false }], ["read-undated", { cvConsentVersion: null }]]) {
    await agreed(id, more);
    assert.equal((await readCv()).status, 403);
  }
});

test("wrong CV text is refused before any AI is asked", async () => {
  await agreed("read-wrong");
  for (const more of [{ consent: false }, { text: "Too short" }, { text: 5 }]) assert.equal((await readCv(more)).status, 400);
  assert.equal((await call(read.POST, { raw: "{no" })).status, 400);
  assert.equal((await readCv({ text: "a".repeat(20_001) })).status, 413);
  assert.equal((await call(read.POST, { raw: "a".repeat(150_001) })).status, 413);
  assert.equal(await db.aiRequestLog.count(), 0);
});

test("CV reading is off without an AI key", async () => {
  await agreed("read-off");
  delete process.env.AI_GATEWAY_API_KEY;
  assert.equal((await readCv()).status, 503);
});

test("a CV gives skills with quotes, jobs and education, without private details or things AI made up", async () => {
  await role();
  await agreed("read-ok");
  let prompt = "";
  setAi((request) => { prompt = request.prompt; return JSON.stringify(ANSWER); });
  const r = await readCv();
  assert.equal(r.status, 200, r.text);
  assert.equal(r.body.education, "Bachelor's degree");
  assert.equal(r.body.status, "graduate");
  assert.equal(r.body.profile.headline, "Data intern");
  assert.deepEqual(r.body.profile.experience.map((j) => [j.title, j.company]), [["Data Intern", "Acme Ltd"]]);
  assert.equal(r.body.profile.education[0].school, "City College");
  assert.deepEqual(r.body.skills.map((s) => s.id).sort(), ["excel", "sql"]);
  assert.ok(r.body.skills.every((s) => s.evidence === "Skills: SQL, Microsoft Excel"));
  for (const secret of ["Nadia", "nadia@example.com", "8801712345678"]) assert.ok(!prompt.includes(secret) && !r.text.includes(secret), secret);
  assert.match(prompt, /Data Intern, Acme Ltd/);

  const [log, ...more] = await db.aiRequestLog.findMany({ include: { text: true } });
  assert.equal(more.length, 0);
  assert.deepEqual([log.feature, log.status, log.authUserId, log.text], ["cv", "ok", "read-ok", null]);
  assert.equal((await row("read-ok")).cvProfile, null, "nothing is saved until the learner saves the profile");
});

test("during sign-up the consent cookie and the stated age are enough", async () => {
  signIn("read-new");
  setAi(() => JSON.stringify(ANSWER));
  assert.equal((await readCv({ ageConfirmed: true })).status, 403, "no consent yet");
  await call(consent.PUT, { headers: { "x-age-confirmed": "yes", "x-consent-version": CV_CONSENT_VERSION } });
  assert.equal((await readCv()).status, 403, "no age");
  assert.equal((await readCv({ ageConfirmed: true })).status, 200);
  assert.equal((await db.aiRequestLog.findFirstOrThrow()).authUserId, null, "no profile, so no user in the log");
  signIn("read-new-2");
  assert.equal((await readCv({ ageConfirmed: true })).status, 403, "the cookie counts for one person");
});

test("when the first model fails, the free one reads the CV", async () => {
  await agreed("read-second");
  setAi((request) => { if (request.model !== NEMOTRON) throw new Error("down"); return JSON.stringify(ANSWER); });
  assert.equal((await readCv()).status, 200);
  const logs = await db.aiRequestLog.findMany();
  assert.deepEqual(logs.map((l) => [l.requestedModel === NEMOTRON, l.status]).sort(), [[false, "error"], [true, "ok"]]);
  assert.equal(await db.aiRequest.count({ where: { model: NEMOTRON } }), 1);
});

test("when no model can read the CV, the learner is told what to do", async () => {
  await agreed("read-fails");
  setAi(() => { throw new Error("down"); });
  assert.equal((await readCv()).status, 422);
  setAi(() => { throw Object.assign(new Error("busy"), { statusCode: 429 }); });
  const r = await readCv();
  assert.equal(r.status, 429);
  assert.match(r.body.error, /Lots of people/);
});

test("a learner can read five CVs a minute, and others are not held up", async () => {
  await agreed("read-busy");
  setAi(() => JSON.stringify(ANSWER));
  for (let i = 0; i < 5; i++) assert.equal((await readCv()).status, 200);
  assert.equal((await readCv()).status, 429);
  await agreed("read-calm");
  assert.equal((await readCv()).status, 200);
});

test("signed-out requests are limited per address, across reading and uploading", async () => {
  const headers = { "x-forwarded-for": "203.0.113.9" };
  for (let i = 0; i < 30; i++) assert.equal((await call(read.POST, { json: { text: CV, consent: true }, headers })).status, 401);
  assert.equal((await call(read.POST, { json: {}, headers })).status, 429);
  assert.equal((await call(files.POST, { raw: "text", headers })).status, 429);
  assert.equal((await call(read.POST, { json: { text: CV, consent: true }, headers: { ...headers, cookie: "neon-auth.session_token=x" } })).status, 401, "with a sign-in cookie it is counted per account");
});

// ---- Consent ----
const versionNow = async () => (await call(profile.GET)).body.profile.version;
const agree = (headers) => call(consent.PUT, { headers });

test("consent is refused when signed out, closed, without an age, or when sign-in is down", () => refusals("agree-refused", () => agree({ "x-consent-version": CV_CONSENT_VERSION })));

test("consent is saved with its date and wording, on this account only", async () => {
  await learner("agree-other");
  signIn("agree-ok");
  await learner("agree-ok", { cvConsentWithdrawnAt: OLD, updatedAt: OLD });
  const r = await agree({ "x-consent-version": CV_CONSENT_VERSION, "x-profile-version": await versionNow() });
  assert.equal(r.status, 200);
  assert.equal(r.body.version, await versionNow());
  const saved = await row("agree-ok");
  assert.deepEqual([saved.cvConsent, saved.cvConsentVersion, saved.cvConsentWithdrawnAt], [true, CV_CONSENT_VERSION, null]);
  assert.ok(saved.cvConsentAt > OLD);
  assert.equal((await row("agree-other")).cvConsent, false);
  assert.equal(cookieJar.size, 0);
});

test("a page from before wordings were sent counts as the first wording", async () => {
  signIn("agree-first");
  await learner("agree-first");
  assert.equal((await agree({ "x-profile-version": await versionNow() })).status, 200);
  assert.equal((await row("agree-first")).cvConsentVersion, CV_CONSENT_FIRST);
});

test("consent to another wording, or from a page that is out of date, is not saved", async () => {
  signIn("agree-old");
  await learner("agree-old");
  const r = await agree({ "x-consent-version": "2020-01-01", "x-profile-version": await versionNow() });
  assert.equal(r.status, 409);
  assert.equal(r.body.oldText, true);
  for (const old of [{ "x-profile-version": "1.0.0.1" }, {}]) {
    const stale = await agree({ "x-consent-version": CV_CONSENT_VERSION, ...old });
    assert.equal(stale.status, 409);
    assert.equal(stale.body.stale, true);
  }
  assert.equal((await row("agree-old")).cvConsent, false);
  assert.equal(cookieJar.size, 0);
});

test("without a saved profile the consent goes in a signed cookie", async () => {
  signIn("agree-new");
  const r = await agree({ "x-age-confirmed": "yes", "x-consent-version": CV_CONSENT_VERSION });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, { version: null });
  assert.match(cookieJar.get("__Secure-obhash-cv-consent"), new RegExp(`^${CV_CONSENT_VERSION}\\.\\d+\\.[0-9a-f]{64}$`));
  assert.equal(await db.learnerProfile.count(), 0);
});

// ---- The CV file ----
const LEGACY = "cvs/old-browser-1/cv-Old1.pdf";
const store = (path, body = "%PDF saved") => { blob.files.set(path, { body: Buffer.from(body), contentType: "application/pdf" }); return path; };
const own = (id, name = "New1") => `${cvFolder(id)}cv-${name}.pdf`;
const saved = (pathname) => ({ pathname, name: "cv.pdf", size: 4, type: "pdf", uploadedAt: "2026-01-01" });
const KEEP = { "x-cv-consent": "yes", "x-keep-version": CV_KEEP_VERSION };
const upload = (raw = "%PDF-1.7 hello", headers = {}) => call(files.POST, { raw, headers: { ...KEEP, ...headers } });
const download = (p) => call(files.GET, { query: { p } });
const remove = (query) => call(files.DELETE, { query });

test("uploading is refused when signed out, closed, without an age, or when sign-in is down", async () => {
  await refusals("up-refused", upload);
  assert.equal(blob.files.size, 0);
});

test("uploading needs the choice to keep the file, its current wording, and consent to CV reading", async () => {
  await agreed("up-choice");
  assert.equal((await upload(undefined, { "x-cv-consent": "no" })).status, 400);
  assert.equal((await upload(undefined, { "x-keep-version": "2020-01-01" })).status, 409);
  await db.learnerProfile.update({ where: { authUserId: "up-choice" }, data: { cvConsent: false } });
  assert.equal((await upload()).status, 403);
  assert.equal(blob.files.size, 0);
});

test("PDF, Word and text files are kept in the account's own folder, with the type read from the file", async () => {
  await agreed("up-ok");
  const word = Buffer.concat([Buffer.from([0x50, 0x4b, 3, 4, 0, 0]), Buffer.from("[Content_Types].xml word/document.xml")]);
  for (const [raw, ext, type] of [["%PDF-1.7 hello", "pdf", /^application\/pdf/], [word, "docx", /wordprocessingml/], ["Plain CV text", "txt", /^text\/plain/]]) {
    const r = await upload(raw, { "content-type": "application/x-anything" });
    assert.equal(r.status, 200, r.text);
    assert.equal(r.body.type, ext);
    assert.equal(r.body.size, raw.length);
    assert.ok(r.body.pathname.startsWith(cvFolder("up-ok")) && r.body.pathname.endsWith(`.${ext}`));
    assert.match(blob.files.get(r.body.pathname).contentType, type);
  }
  assert.equal(blob.files.size, 3);
  assert.ok(cookieJar.has("__Secure-obhash-cv-keep"));
});

test("empty, too large and other kinds of files are refused", async () => {
  await agreed("up-wrong");
  assert.equal((await upload("")).status, 400);
  assert.equal((await upload(new Uint8Array(4_500_001).fill(65))).status, 413);
  assert.equal((await upload("small", { "content-length": "9000000" })).status, 413);
  assert.equal((await upload(Buffer.concat([Buffer.from([0x50, 0x4b, 3, 4]), Buffer.from("photo.jpg")]))).status, 415, "a zip that is not Word");
  assert.equal((await upload(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0]))).status, 415, "a picture");
  assert.equal(blob.files.size, 0);
});

test("an account can keep twenty files at most", async () => {
  await agreed("up-full");
  for (let i = 0; i < 20; i++) store(own("up-full", `File${i}`));
  assert.equal((await upload()).status, 409);
  assert.equal(blob.files.size, 20);
});

test("a learner can upload ten times a minute", async () => {
  await agreed("up-busy");
  for (let i = 0; i < 10; i++) assert.equal((await upload()).status, 200);
  assert.equal((await upload()).status, 429);
});

test("uploads say so when storage is down or not set up", async () => {
  await agreed("up-down");
  blob.fail = true;
  assert.equal((await upload()).status, 502);
  delete process.env.BLOB_READ_WRITE_TOKEN;
  assert.equal((await upload()).status, 503);
  assert.equal((await download(own("up-down"))).status, 503);
  assert.equal((await remove({ p: own("up-down") })).status, 503);
});

test("the owner can download a kept file, also when the account is closed", async () => {
  await agreed("down-ok", { cvFile: saved(LEGACY), deletionRequestedAt: OLD });
  for (const path of [store(own("down-ok")), store(LEGACY)]) {
    const r = await download(path);
    assert.equal(r.status, 200);
    assert.equal(r.text, "%PDF saved");
    assert.equal(r.headers.get("content-type"), "application/pdf");
    assert.match(r.headers.get("content-disposition"), /^attachment; filename="Nadia-Rahman-CV\.pdf"/);
    assert.equal(r.headers.get("x-content-type-options"), "nosniff");
    assert.equal(r.headers.get("cache-control"), "private, no-store");
  }
});

test("nobody else can download or delete a file, and it looks like a missing one", async () => {
  const theirs = store(own("file-owner")); store(LEGACY);
  await learner("file-owner", { cvFile: saved(LEGACY) });
  await agreed("file-thief");
  for (const p of [theirs, LEGACY, own("file-thief", "Missing"), "cvs/../secret.pdf", "other/cv-A1.pdf", ""]) {
    const r = await download(p);
    assert.equal(r.status, 404, p);
    assert.deepEqual(r.body, { error: "Not found." });
  }
  for (const p of [theirs, LEGACY]) assert.equal((await remove({ p })).status, 404);
  signIn(null);
  assert.equal((await download(theirs)).status, 401);
  assert.equal((await remove({ p: theirs })).status, 401);
  assert.equal((await remove()).status, 401);
  assert.equal(blob.files.size, 2);
});

test("deleting one file leaves the others, and an unsaved upload is never the file the profile uses", async () => {
  const used = store(own("del-one", "Used")), extra = store(own("del-one", "Extra"));
  await agreed("del-one", { cvFile: saved(used) });
  assert.equal((await remove({ p: used, unsaved: "1" })).status, 409);
  assert.equal((await remove({ p: extra, unsaved: "1" })).status, 204);
  assert.deepEqual([...blob.files.keys()], [used]);
  blob.fail = true;
  assert.equal((await remove({ p: used })).status, 502);
  blob.fail = false;
  assert.equal((await remove({ p: used })).status, 204);
  assert.equal(blob.files.size, 0);
});

test("deleting all CV data removes every file and what we read, and keeps the skills without quotes", async () => {
  store(own("del-all")); store(own("del-all", "Unsaved")); store(LEGACY);
  const theirs = store(own("del-other"));
  await agreed("del-all", { cvFile: saved(LEGACY), cvProfile: { headline: "x" }, updatedAt: OLD, skills: { create: [
    { skillId: "sql", confidence: "high", evidence: "Built reports in SQL", position: 0 }, { skillId: "excel", confidence: "check", evidence: "Told the assistant", position: 1 },
  ] } });
  const was = await versionNow(), r = await remove();
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, { was, version: await versionNow() });
  assert.notEqual(r.body.version, was);
  const after = await row("del-all");
  assert.deepEqual([after.cvConsent, after.cvProfile, after.cvFile], [false, null, null]);
  assert.ok(after.cvConsentWithdrawnAt);
  assert.deepEqual((await db.learnerSkill.findMany({ orderBy: { position: "asc" } })).map((s) => s.evidence), [ADDED_BY_YOU, "Told the assistant"]);
  assert.deepEqual([...blob.files.keys()], [theirs]);
  assert.equal((await readCv()).status, 403, "the CV can't be read again without a new consent");
});

test("deleting all CV data works before a profile is saved, and forgets the consent cookie", async () => {
  signIn("del-new");
  await agree({ "x-age-confirmed": "yes", "x-consent-version": CV_CONSENT_VERSION });
  store(own("del-new"));
  assert.deepEqual((await remove()).body, { was: null, version: null });
  assert.equal(blob.files.size + cookieJar.size, 0);
});

test("when the files can't be deleted, the profile still points to them", async () => {
  await agreed("del-down", { cvFile: saved(store(own("del-down"))) });
  blob.fail = true;
  assert.equal((await remove()).status, 502);
  const after = await row("del-down");
  assert.equal(after.cvConsent, true);
  assert.equal(after.cvFile.pathname, own("del-down"));
});

// ---- The summary ----
const GOOD = "Seeking a first job with data. Skilled in sql.";
const rewrite = (more = {}) => call(summary.POST, { json: { tone: "plain", projectIds: [], ...more } });
const SKILL = { skills: { create: { skillId: "sql", confidence: "high", evidence: "x", position: 0 } } };

test("a summary is refused when signed out, closed, without an age, or when sign-in is down", async () => {
  await refusals("sum-refused", rewrite);
  delete process.env.DATABASE_URL;
  assert.equal((await rewrite()).status, 503);
});

test("wrong choices for a summary are refused", async () => {
  await agreed("sum-wrong");
  for (const more of [{ tone: "funny" }, { projectIds: "all" }, { projectIds: Array(11).fill("p") }, { jobs: [0, 0] }, { jobs: [-1] }, { education: [40] }]) {
    assert.equal((await rewrite(more)).status, 400, JSON.stringify(more));
  }
  assert.equal((await call(summary.POST, { raw: "{no" })).status, 400);
  assert.equal((await rewrite({ projectIds: ["p".repeat(80)], extra: "x".repeat(2_000) })).status, 400, "too long");
});

test("a summary comes from saved facts only, without employers, and is not saved", async () => {
  await role();
  const cvProfile = { headline: "", experience: [
    { title: "Intern at Acme Ltd", company: "Acme Ltd", start: "2022", end: "2023", summary: "" }, { title: "Cashier", company: "Corner Shop", start: "2020", end: "2021", summary: "" },
  ], education: [], allSkills: [], certifications: [], languages: [], readAt: "" };
  const other = await learner("sum-other", { portfolio: { create: { title: "Their project", doneOn: OLD } } });
  const theirs = await db.portfolioItem.findFirstOrThrow({ where: { learnerId: other.id } });
  const me = await agreed("sum-ok", { ...SKILL, cvProfile, updatedAt: OLD, portfolio: { create: { title: "Sales sheet by Nadia", doneOn: OLD } } });
  const mine = await db.portfolioItem.findFirstOrThrow({ where: { learnerId: me.id } });
  let prompt = "";
  setAi((request) => { prompt = request.prompt; return GOOD; });
  const r = await rewrite({ projectIds: [mine.id, theirs.id], jobs: [0] });
  assert.equal(r.status, 200, r.text);
  assert.deepEqual(r.body, { summary: GOOD, byAi: true });
  assert.match(prompt, /Job they had: Intern, 2022 – 2023/);
  assert.match(prompt, /Skill: sql/);
  assert.match(prompt, /Project: Sales sheet/);
  for (const out of ["Acme", "Cashier", "Nadia", "Their project"]) assert.ok(!prompt.includes(out), out);
  assert.deepEqual(await row("sum-ok"), me);
  const logs = await db.aiRequestLog.findMany();
  assert.deepEqual(logs.map((l) => [l.feature, l.status, l.authUserId]), [["cv_summary", "ok", "sum-ok"]]);
});

test("a summary that claims more than the facts is asked for once more, then replaced by our own", async () => {
  await role();
  await agreed("sum-claims", SKILL);
  let asked = 0;
  setAi(() => { asked++; return "Certified expert in sql with ten years of experience."; });
  const r = await rewrite();
  assert.equal(r.status, 200);
  assert.equal(r.body.byAi, false);
  assert.match(r.body.summary, /Skills in sql\./);
  assert.equal(asked, 2);
  assert.equal(await db.aiRequestLog.count({ where: { status: "unusable" } }), 2);
});

test("when AI is down the learner gets our own summary at once", async () => {
  await role();
  await agreed("sum-down", SKILL);
  setAi(() => { throw new Error("down"); });
  const r = await rewrite();
  assert.equal(r.status, 200);
  assert.equal(r.body.byAi, false);
  assert.equal(await db.aiRequestLog.count({ where: { status: "error" } }), 1);
});

test("after ten AI summaries in a day, code writes them and says so", async () => {
  await role();
  await agreed("sum-daily", SKILL);
  await db.aiRequestLog.createMany({ data: Array.from({ length: 10 }, () => ({ authUserId: "sum-daily", feature: "cv_summary", requestedModel: "m", durationMs: 1, status: "ok", environment: "test" })) });
  const r = await rewrite(); // no AI reply is set, so asking for one would be logged
  assert.equal(r.status, 200);
  assert.equal(r.body.limitReached, true);
  assert.equal(r.body.byAi, false);
  assert.equal(await db.aiRequestLog.count(), 10);
});

test("no summary without facts, for a CV that changed, or while a test is open", async () => {
  await role();
  const { id: learnerId } = await agreed("sum-conflict", { education: "" });
  assert.match((await rewrite()).body.error, /Add your skills/);
  const changed = await rewrite({ jobs: [3] });
  assert.equal(changed.status, 409);
  assert.match(changed.body.error, /has changed/);
  await db.testSession.create({ data: { learnerId, roleId: "analyst", form: "A", deadline: new Date(Date.now() + 600_000), questionIds: [] } });
  const open = await rewrite();
  assert.equal(open.status, 409);
  assert.match(open.body.error, /test open/);
});

test("a learner can ask for four summaries a minute", async () => {
  await role();
  await agreed("sum-busy", SKILL);
  setAi(() => GOOD);
  for (let i = 0; i < 4; i++) assert.equal((await rewrite()).status, 200);
  assert.equal((await rewrite()).status, 429);
});
