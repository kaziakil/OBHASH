// Tests the results kept for each role, the learning path before and after the re-assessment, role titles and the reflections on /dashboard. Offline. Run: node --test scripts/check-role-results.mjs
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { latestReflections } from "../app/(learner)/dashboard/reflections.ts";
import { planWeeks, stepAfterRetest } from "../lib/path/next-step.ts";
import { provenSkills, resultsByRole } from "../lib/roles/results.ts";
import { searchRoles } from "../lib/roles/search.ts";
import { shownTitle } from "../lib/roles/shared.ts";

const result = (bySkill) => ({ bySkill });
const saved = {
  targetRoleId: "css", baseline: result({ crm: 80, excel: 20 }), reassessment: null,
  progressByRole: { jda: { baseline: result({ excel: 30, sql: 70 }), reassessment: result({ excel: 100, sql: 40 }) }, empty: { baseline: null, reassessment: null } },
};

test("only roles with a result are listed, the target role too", () => {
  assert.deepEqual(Object.keys(resultsByRole(saved)).sort(), ["css", "jda"]);
  assert.deepEqual(resultsByRole({ targetRoleId: "css", baseline: null, reassessment: null, progressByRole: {} }), {});
  assert.deepEqual(resultsByRole({ targetRoleId: null, baseline: null, reassessment: null, progressByRole: {} }), {});
});
test("a skill proven for any role counts, and a role's re-assessment replaces its baseline", () => {
  assert.deepEqual(provenSkills(resultsByRole(saved)), { crm: 80, excel: 100 });
});
test("saved notes come first, then one finished lesson without a note", () => {
  const m = (id, doneAt, reflection = "") => ({ id, doneAt, reflection });
  const ids = (list) => latestReflections(list).map((x) => x.id);
  assert.deepEqual(ids([m("a", "2026-12-01", "old note"), m("b", "2026-12-02"), m("c", "2026-12-03"), m("d", null)]), ["a", "c"]);
  assert.deepEqual(ids([m("a", "2026-12-01", "x"), m("b", "2026-12-02", "x"), m("c", null, "x"), m("d", "2026-12-04", "x"), m("e", "2026-12-05")]), ["d", "b", "a", "e"]);
  assert.deepEqual(ids([m("d", null)]), []);
});
test("a double hyphen is not shown, and both ways of writing the title find the role", () => {
  assert.equal(shownTitle("Helpers--Electricians"), "Helpers: Electricians");
  assert.equal(shownTitle("First-Line Supervisors of Retail Sales Workers"), "First-Line Supervisors of Retail Sales Workers");
  const roles = [{ id: "h", title: "Helpers--Electricians", otherTitles: [] }];
  for (const q of ["Helpers--Electricians", "Helpers: Electricians", "helpers elec"]) assert.equal(searchRoles(roles, q)[0]?.id, "h", q);
});

// ---- The learning path. lib/path/server.ts runs as it is, with a made-up database. ----
const fake = globalThis.pathFake = { results: [], done: [], session: null, started: [] };
const ROLE = "r", DAY = 24 * 3_600_000;
const SKILLS = ["a", "b", "c", "d", "e", "f", "g"];
const LESSONS = SKILLS.flatMap((s) => [1, 2].map((n) => ({ id: `${s}${n}`, skillId: s, status: "published", position: n, kind: "lesson", title: s, minutes: 30, why: "", body: "", practice: null, checklist: [], quiz: null, reviewedAt: null })));
fake.db = {
  learnerProfile: {
    findUnique: async () => ({ id: "me" }),
    findUniqueOrThrow: async ({ select }) => {
      const form = select.testResults.where?.form;
      return { weeklyHours: 5, skillOrder: null, skills: [], testResults: fake.results.filter((r) => !form || r.form === form) };
    },
  },
  roleSkill: { findMany: async () => SKILLS.map((skillId, position) => ({ skillId, position, label: skillId, importance: "core", skill: { name: skillId, kind: "tested", industry: null } })) },
  lesson: { findMany: async ({ where, distinct }) => {
    const row = (l) => ({ ...l, progress: fake.done.includes(l.id) ? [{ doneAt: new Date(), seconds: 60 }] : [] });
    const fits = (l, w) => (!w.OR || w.OR.some((o) => fits(l, o))) && (!w.skillId || w.skillId.in.includes(l.skillId)) && (!w.status || w.status === l.status) && (!w.progress || fake.done.includes(l.id));
    const found = LESSONS.filter((l) => fits(l, where)).map(row);
    return distinct ? found.filter((l, i) => found.findIndex((x) => x.skillId === l.skillId) === i) : found;
  } },
  resource: { findMany: async () => [] },
  testSession: { findFirst: async () => fake.session },
  testResult: { findFirst: async ({ where }) => fake.results.find((r) => r.roleId === where.roleId && r.form === where.form) ?? null },
};
const STUBS = {
  "server-only": "",
  "next/server": "export const after = (f) => f();",
  "@/lib/prisma": "export const db = () => pathFake.db;",
  "@/lib/path/links": "export const HIDE_AFTER = 2;",
  "@/lib/path/quiz-write": "export const prepareQuizzes = async () => {};",
  "@/lib/path/write": "export const prepareLessons = async (ids) => { pathFake.started.push(...ids); }; export const prepStates = async (ids) => new Map(ids.map((id) => [id, { state: 'ready', leased: false, retryable: false, checksComing: false }]));",
};
registerHooks({
  resolve(name, context, next) {
    if (name in STUBS) return { url: `data:text/javascript,${encodeURIComponent(STUBS[name])}`, shortCircuit: true };
    return next(name.startsWith("@/") ? new URL(`../${name.slice(2)}.ts`, import.meta.url).href : name, context);
  },
});
const { pathFor, reassessLock } = await import("../lib/path/server.ts");

const taken = (form, days, bySkill, roleId = ROLE) => ({ form, roleId, bySkill, takenAt: new Date(Date.now() - days * DAY) });
const baseline = taken("A", 20, { a: 10, b: 20, c: 30, d: 90, e: 90, f: 90, g: 90 });
const ids = (path) => path.skills.map((s) => s.id);
const setUp = (results, done = [], session = null) => Object.assign(fake, { results, done, session, started: [] });

test("before the re-assessment the path and the lessons that open it come from the baseline", async () => {
  setUp([baseline], ["a1"]);
  const path = await pathFor("u", ROLE);
  assert.deepEqual([ids(path), path.modules.length, path.needed, path.unlocked], [["a", "b", "c"], 6, 4, false]);
  assert.match(await reassessLock("me", ROLE), /Finish 3 more lessons/);
  // A re-assessment that is open, or whose written answers wait to be marked, has no result yet.
  setUp([baseline], ["a1"], { id: "open" });
  const open = await pathFor("u", ROLE);
  assert.deepEqual([ids(open), open.needed, open.unlocked], [["a", "b", "c"], 4, true]);
  // Another role's re-assessment changes nothing here.
  setUp([baseline, taken("B", 1, { a: 100, b: 100, c: 100 }, "other")], ["a1"]);
  const other = await pathFor("u", ROLE);
  assert.deepEqual([ids(other), other.needed, other.unlocked], [["a", "b", "c"], 4, false]);
});
test("after the re-assessment closed gaps go, new ones come, and finished lessons stay done", async () => {
  setUp([taken("B", 1, { a: 80, b: 70, c: 40, d: 50 }), baseline], ["a1", "a2", "c1"]);
  const path = await pathFor("u", ROLE);
  assert.deepEqual(ids(path), ["c", "d", "a"], "a is closed but has finished lessons, b is closed without any");
  assert.deepEqual(path.modules.map((m) => [m.id, !!m.doneAt]), [["c1", true], ["c2", false], ["d1", false], ["d2", false], ["a1", true], ["a2", true]]);
  assert.equal(path.unlocked, true);
  assert.equal(await reassessLock("me", ROLE), null);
  assert.deepEqual(stepAfterRetest(path), { href: "/path", label: "Continue your learning path", hint: "3 lessons left for the gaps you still have" });
});
test("only the finished lessons of a closed gap are kept", async () => {
  setUp([baseline, taken("B", 1, { a: 80, b: 90, c: 100 })], ["a1"]);
  const path = await pathFor("u", ROLE);
  assert.deepEqual(path.modules.map((m) => m.id), ["a1"]);
  assert.equal(stepAfterRetest(path).href, "/uplift", "nothing is left to learn");
});
test("closed gaps make room for the gaps that waited", async () => {
  const low = Object.fromEntries(SKILLS.map((s, i) => [s, i * 5]));
  setUp([taken("A", 20, low)], ["a1"]);
  assert.deepEqual((await pathFor("u", ROLE)).later, ["f", "g"]);
  setUp([taken("A", 20, low), taken("B", 1, { a: 90, b: 90 })], ["a1"]);
  const path = await pathFor("u", ROLE);
  assert.deepEqual([ids(path), path.later], [["c", "d", "e", "f", "g", "a"], []]);
});
test("without open lessons the next step after the re-assessment is the report", () => {
  for (const path of [null, undefined, { modules: [], skills: [] }, { modules: [{ doneAt: "x" }], skills: [{ state: "failed" }] }]) assert.equal(stepAfterRetest(path).href, "/uplift");
  assert.equal(stepAfterRetest({ modules: [{ doneAt: "x" }], skills: [{ state: "writing" }] }).href, "/path");
  assert.equal(stepAfterRetest({ modules: [{ doneAt: null }], skills: [] }).hint, "1 lesson left for the gaps you still have");
});

test("the plan counts only weeks of gaps that are still open", () => {
  const modules = [{ gapSkillId: "statistics", week: "1" }, { gapSkillId: "sql", week: "2-3" }];
  assert.equal(planWeeks(modules, undefined), 3);
  assert.equal(planWeeks(modules, { statistics: 50, sql: 100 }), 1);
  assert.equal(planWeeks([], undefined), 1);
});
