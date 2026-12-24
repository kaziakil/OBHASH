// Tests the results kept for each role, role titles and the reflections on /dashboard. Offline. Run: node --test scripts/check-role-results.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { latestReflections } from "../app/(learner)/dashboard/reflections.ts";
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
