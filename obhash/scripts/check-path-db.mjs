// Tests the learning path on the server with several learners (lib/path/server.ts, write.ts): different gaps, shared lessons,
// the lock on the re-assessment, reports and broken links. The real code runs on an empty database in memory, and the AI's
// replies are made up here. What that can't prove (such as locks between two servers): see test-db.mjs.
// Run: npm run check:path-db
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { db, empty, learner, load, runLater, setAi } from "./test-db.mjs";

const P = await load("lib/path/server.ts");
const { SCORING_VERSION } = await load("lib/scoring.ts");

const ROLE = "data-helper", SKILLS = ["sql", "excel", "talk", "charts"];
const long = (s, n) => `${s} `.repeat(Math.ceil(n / (s.length + 1))).trim();
const lesson = (title) => ({ title, why: long("It helps you at work.", 30), body: [long("Read the words with care.", 420)], example: [long("One small case, step by step.", 40)], mistake: long("Going too fast.", 40), minutes: 10 });
const reply = JSON.stringify({ lessons: [lesson("The first steps"), lesson("The next steps")], practice: {
  title: "Try it yourself", why: long("It helps you at work.", 30), task: [long("Write what you would do.", 90)], minutes: 20, checklist: ["Says what to do", "Says why it helps", "Gives one example"],
  steps: { question: "What would you do first here?", hint: "Look at the first step again.", explain: "Do the first step, then the next one." },
} });
/** Answers requests for lessons, and counts them for each skill */
let asked;
const writeLessons = () => setAi(({ prompt }) => { asked.push(/^Skill: (.*)$/m.exec(prompt)[1]); return reply; });

async function withBaseline(id, bySkill) {
  const p = await learner(id);
  await db.testResult.create({ data: { learnerId: p.id, roleId: ROLE, form: "A", takenAt: new Date(), scorePct: 40, bySkill, answers: {}, integrity: { tabSwitches: 0, pastes: 0 }, scoringVersion: SCORING_VERSION } });
  return p;
}
const weakIn = (...weak) => Object.fromEntries(SKILLS.map((s) => [s, weak.includes(s) ? 20 : 95]));
const skillsOf = (path) => path.skills.map((s) => s.id).sort();

beforeEach(async () => {
  await empty();
  asked = [];
  await db.role.create({ data: { id: ROLE, title: "Data helper", description: "", onetId: "1", onetTitle: "", onetVersion: "1" } });
  await db.skill.createMany({ data: SKILLS.map((id) => ({ id, name: id.toUpperCase(), kind: "tool", onetVersion: "1" })) });
  await db.roleSkill.createMany({ data: SKILLS.map((skillId, position) => ({ roleId: ROLE, skillId, label: skillId.toUpperCase(), position, importance: "core" })) });
});

test("two learners with other gaps get other paths", async () => {
  await withBaseline("a", weakIn("sql"));
  await withBaseline("b", weakIn("excel", "talk"));
  assert.deepEqual(skillsOf(await P.pathFor("a", ROLE)), ["sql"]);
  assert.deepEqual(skillsOf(await P.pathFor("b", ROLE)), ["excel", "talk"]);
});

test("two learners who need the same new skill at once get one set of lessons", async () => {
  await withBaseline("a", weakIn("sql"));
  await withBaseline("b", weakIn("sql"));
  writeLessons();
  await Promise.all([P.pathFor("a", ROLE), P.pathFor("b", ROLE)]);
  await runLater();
  assert.deepEqual(asked, ["SQL"]);
  assert.equal(await db.lesson.count(), 3);
  const [a, b] = await Promise.all([P.pathFor("a", ROLE), P.pathFor("b", ROLE)]);
  assert.deepEqual(a.modules.map((m) => m.id), b.modules.map((m) => m.id));
});

test("with the AI busy, saved lessons still open", async () => {
  await withBaseline("a", weakIn("sql", "excel"));
  writeLessons();
  await P.pathFor("a", ROLE);
  setAi(({ prompt }) => { if (prompt.startsWith("Skill: EXCEL")) throw Object.assign(new Error("busy"), { statusCode: 429 }); return reply; });
  await runLater();
  const path = await P.pathFor("a", ROLE);
  assert.equal(path.modules.filter((m) => m.gapSkillId === "sql").length, 3);
  assert.equal(path.skills.find((s) => s.id === "excel").state, "writing");
  assert.equal(path.unlocked, false);
});

test("the re-assessment can't be started before 60% of the lessons", async () => {
  const a = await withBaseline("a", weakIn("sql"));
  writeLessons();
  await P.pathFor("a", ROLE);
  await runLater();
  assert.match(await P.reassessLock(a.id, ROLE), /2 more lessons/);
  const [one, two] = (await P.pathFor("a", ROLE)).modules;
  await P.saveProgress("a", { lessonId: one.id, done: true });
  assert.match(await P.reassessLock(a.id, ROLE), /1 more lesson /);
  await P.saveProgress("a", { lessonId: two.id, done: true });
  assert.equal(await P.reassessLock(a.id, ROLE), null);
});

test("one learner's progress says nothing about another's", async () => {
  await withBaseline("a", weakIn("sql"));
  await withBaseline("b", weakIn("sql"));
  writeLessons();
  await P.pathFor("a", ROLE);
  await runLater();
  const [m] = (await P.pathFor("a", ROLE)).modules;
  await P.saveProgress("a", { lessonId: m.id, done: true, reflection: "PRIVATE" });
  assert.ok((await P.pathFor("a", ROLE)).modules[0].doneAt, "it is saved to the account, so a second device shows it too");
  const other = await P.pathFor("b", ROLE);
  assert.equal(other.modules[0].doneAt, null);
  assert.ok(!JSON.stringify(other).includes("PRIVATE"));
});

test("three learners' reports hide a lesson, two or one learner's three do not", async () => {
  for (const id of ["a", "b", "c"]) await withBaseline(id, weakIn("sql"));
  writeLessons();
  await P.pathFor("a", ROLE);
  await runLater();
  const { id } = (await P.pathFor("a", ROLE)).modules[0];
  for (const who of ["a", "a", "a", "b"]) assert.equal(await P.reportLesson(who, id), true);
  assert.equal((await db.lesson.findUnique({ where: { id } })).status, "published");
  await P.reportLesson("c", id);
  assert.equal((await db.lesson.findUnique({ where: { id } })).status, "hidden");
  assert.ok(!(await P.pathFor("b", ROLE)).modules.some((m) => m.id === id));
});

test("a link is hidden after two failed checks", async () => {
  await withBaseline("a", weakIn("sql"));
  const url = "https://openstax.org/books/example";
  await db.resource.create({ data: { skillId: "sql", url, title: "A page", source: "OpenStax", checkedAt: new Date(), failures: 1 } });
  const links = async () => (await P.pathFor("a", ROLE)).skills[0].links.length;
  assert.equal(await links(), 1, "one failed check can be bad luck");
  await db.resource.updateMany({ data: { failures: 2 } });
  assert.equal(await links(), 0);
});

test("a skill that is held back gets no lesson", async () => {
  await db.skill.update({ where: { id: "sql" }, data: { kind: "knowledge", name: "Medicine and Dentistry" } });
  await withBaseline("a", weakIn("sql", "excel"));
  writeLessons();
  const path = await P.pathFor("a", ROLE);
  await runLater();
  assert.deepEqual(skillsOf(path), ["excel"]);
  assert.deepEqual(path.noLesson, ["SQL"]);
  assert.deepEqual(asked, ["EXCEL"]);
});
