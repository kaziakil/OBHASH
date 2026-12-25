// The public role and skill lists, the closest roles, and job adverts.
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { afterEach, beforeEach, test } from "node:test";
import { call, db, learner, load, reset, role, route, runLater, setEmbed, setSwitch, signIn } from "../helpers/server.mjs";

// The job source is fixed when lib/jobs/open.ts loads. This makes it a variable: setJobs("remotive") or setJobs("").
registerHooks({ load(url, context, next) {
  const file = next(url, context);
  if (!url.endsWith("/lib/jobs/open.ts")) return file;
  const source = String(file.source).replace("export const jobSources =", "export let jobSources =").replace("export const jobsOpen =", "export let jobsOpen =");
  return { ...file, source: `${source}\nglobalThis.setJobs = (name) => { jobSources = knownSources(name); jobsOpen = jobSources.length > 0; };` };
} });

const { GET: ROLES } = await route("roles");
const { GET: ROLE } = await route("roles/[id]");
const { POST: NEAR } = await route("roles/near");
const { GET: SKILLS } = await route("skills");
const { GET: JOBS } = await route("job-matches");
const { MEANING_MODEL, MEANING_SIZE } = await load("lib/roles/meaning-text.ts");

const search = async (q) => (await call(ROLES, { query: q === undefined ? {} : { q } })).body;
const near = (json) => call(NEAR, { json });
const ids = (list) => list.map((r) => r.id);
beforeEach(async () => { await reset(); setSwitch("MEANING_SEARCH_OPEN", false); globalThis.setJobs(""); });
afterEach(runLater); // log rows are saved after the answer, and must not land in the next test

test("without a search text, visitors get the main roles in their fixed order", async () => {
  await role("software-engineer", [], { title: "Software Engineer" });
  await role("plumber", [], { title: "Plumbers" });
  await role("junior-data-analyst", []);
  const r = await call(ROLES);
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, [
    { id: "junior-data-analyst", title: "Junior Data Analyst", description: "Works with data.", hasTest: true },
    { id: "software-engineer", title: "Software Engineer", description: "Works with data.", hasTest: true },
  ]);
  assert.equal(r.headers.get("cache-control"), "public, max-age=300");
});
test("a search finds titles, other titles and small spelling mistakes", async () => {
  await role("role-1", [], { title: "Helpers--Electricians", otherTitles: ["Wiring Assistant"] });
  await role("role-2", [], { title: "Accountants" });
  assert.deepEqual((await search("accountant")).map((r) => [r.id, r.matchedTitle]), [["role-2", undefined]]);
  assert.deepEqual((await search("wiring")).map((r) => [r.id, r.title, r.matchedTitle]), [["role-1", "Helpers: Electricians", "Wiring Assistant"]]);
  assert.deepEqual(ids(await search("acountants")), ["role-2"]);
  assert.deepEqual(await search("zzzzzz"), []);
});
test("a search gives 20 roles at most", async () => {
  await db.role.createMany({ data: Array.from({ length: 25 }, (_, i) => ({ id: `r${i}`, title: `Tester ${i}`, description: "", onetId: `r${i}`, onetTitle: "Tester", onetVersion: "1" })) });
  assert.equal((await search("tester")).length, 20);
});
test("search by meaning sends nothing while it is off, and finds roles when it is on", async () => {
  const point = Array.from({ length: MEANING_SIZE }, (_, i) => Number(i === 0));
  await role("role-1", [], { title: "Computer Repairers" });
  await db.$executeRaw`INSERT INTO "RoleMeaning" VALUES ('role-1', ${MEANING_MODEL}, 'x', ${JSON.stringify(point)}::vector)`;
  const sent = [];
  setEmbed((text) => { sent.push(text); return point; });
  assert.deepEqual([await search("fixes broken laptops"), sent], [[], []]);
  setSwitch("MEANING_SEARCH_OPEN", true);
  assert.deepEqual((await search("fixes broken laptops")).map((r) => [r.id, r.byMeaning]), [["role-1", true]]);
  await runLater();
  const log = await db.aiRequestLog.findFirstOrThrow();
  assert.deepEqual([sent, log.feature, log.authUserId, await db.aiRequestText.count()], [["fixes broken laptops"], "role_search", null, 0]);
});
test("one role has its skills in order, its tasks and whether it has a path", async () => {
  await role("analyst", ["sql", "excel", "charts", "python"], { tasks: ["Clean data"] });
  await role("small", ["sql"]);
  const r = await call(ROLE, { params: { id: "analyst" } });
  assert.equal(r.status, 200);
  assert.deepEqual([r.body.id, r.body.tasks, r.body.hasPath, r.body.hasTest], ["analyst", ["Clean data"], true, true]);
  assert.deepEqual(r.body.skills.map((s) => [s.skillId, s.importance, s.position]), [["sql", "core", 0], ["excel", "core", 1], ["charts", "core", 2], ["python", "important", 3]]);
  assert.equal((await call(ROLE, { params: { id: "small" } })).body.hasPath, false);
});
test("the role Other has no test, and an unknown role answers 404", async () => {
  await role("other", [], { title: "Other" });
  assert.equal((await call(ROLE, { params: { id: "other" } })).body.hasTest, false);
  assert.equal((await call(ROLE, { params: { id: "nothing" } })).status, 404);
});

test("the closest roles share the most important skills, and roles without a shared skill are left out", async () => {
  await role("half", ["sql", "art"], { title: "Half" });
  await role("full", ["sql"], { title: "Full" });
  await role("none", ["cooking"], { title: "None" });
  const r = await near({ skillIds: ["sql"] });
  assert.deepEqual([r.status, ids(r.body)], [200, ["full", "half"]]);
  assert.equal(r.headers.get("cache-control"), "private, no-store");
  assert.deepEqual(ids((await near({ skillIds: ["sql"], exclude: "full" })).body), ["half"]);
  assert.deepEqual((await near({ skillIds: [] })).body, []);
});
test("three closest roles are given at most", async () => {
  for (const id of ["a", "b", "c", "d"]) await role(id, ["sql"], { title: id });
  assert.deepEqual(ids((await near({ skillIds: ["sql"] })).body), ["a", "b", "c"]);
});
test("a wrong list of skills is refused", async () => {
  for (const json of [undefined, {}, { skillIds: "sql" }, { skillIds: [1] }, { skillIds: Array(501).fill("sql") }, { skillIds: ["a".repeat(121)] }]) assert.equal((await near(json)).status, 400);
});

test("the skill list has tested skills first, then the most common ones, without empty fields", async () => {
  const skill = (id, kind, occupations, data = {}) => ({ id, name: id, kind, occupations, onetVersion: "1", ...data });
  await db.skill.createMany({ data: [skill("rare", "software", 1), skill("common", "work", 90, { industry: "Office", aliases: ["usual"] }), skill("sql", "tested", 5)] });
  const r = await call(SKILLS);
  assert.deepEqual([r.status, r.body], [200, [{ id: "sql", name: "sql", kind: "tested" }, { id: "common", name: "common", kind: "work", aliases: ["usual"], industry: "Office" }, { id: "rare", name: "rare", kind: "software" }]]);
});
test("lists that were never filled answer 503, not an empty list", async () => {
  for (const [handler, options] of [[ROLES, {}], [NEAR, { json: { skillIds: ["sql"] } }], [SKILLS, {}]]) {
    const r = await call(handler, options);
    assert.deepEqual([r.status, typeof r.body.error], [503, "string"]);
  }
});

const DAY = 86_400_000;
const job = (sourceId, days = 1, data = {}) => ({ source: "remotive", sourceId, title: `Job ${sourceId}`, company: "Company", location: "Remote", url: `https://remotive.com/${sourceId}`, skillIds: ["sql"], postedAt: new Date(Date.now() - days * DAY), lastSeenAt: new Date(), ...data });
test("job matches don't exist while no source has agreed, also for a learner", async () => {
  await learner("nadia"); signIn("nadia");
  await db.job.create({ data: job("1") });
  assert.deepEqual([(await call(JOBS)).status, (await call(JOBS)).body], [404, { error: "Not found." }]);
});
test("job matches are only for learners who may use the app", async () => {
  globalThis.setJobs("remotive");
  await learner("closed", { deletionRequestedAt: new Date() });
  await learner("young", { ageConfirmedAt: null });
  for (const [who, status] of [[null, 401], ["closed", 403], ["young", 403]]) { signIn(who); assert.equal((await call(JOBS)).status, status); }
  delete process.env.DATABASE_URL;
  assert.equal((await call(JOBS)).status, 503);
});
test("learners get current adverts of the approved source, newest first", async () => {
  globalThis.setJobs("remotive");
  await learner("nadia"); signIn("nadia");
  await db.job.createMany({ data: [job("older", 9), job("newer", 2), job("too-old", 46), job("unseen", 3, { lastSeenAt: new Date(Date.now() - 8 * DAY) }), job("elsewhere", 1, { source: "another" })] });
  const r = await call(JOBS);
  assert.deepEqual([r.status, r.body.map((j) => j.title)], [200, ["Job newer", "Job older"]]);
  const { id, postedAt } = await db.job.findFirstOrThrow({ where: { sourceId: "newer" } });
  assert.deepEqual(r.body[0], { id, title: "Job newer", company: "Company", location: "Remote", url: "https://remotive.com/newer", skills: ["sql"], postedAt: postedAt.toISOString(), source: "Remotive" });
});
test("adverts of all approved sources come together, and a job on two sites shows once", async () => {
  globalThis.setJobs("remotive,jobicy");
  await learner("nadia"); signIn("nadia");
  await db.job.createMany({ data: [job("1", 3), job("2", 4), job("1", 2, { source: "jobicy", title: "JOB 1" }), job("9", 5, { source: "jobicy" })] });
  assert.deepEqual((await call(JOBS)).body.map((j) => [j.title, j.source]), [["JOB 1", "Jobicy"], ["Job 2", "Remotive"], ["Job 9", "Jobicy"]]);
});
