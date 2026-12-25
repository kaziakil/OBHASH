// Finding and merging skills (lib/skills), role order, search, local job words and role results (lib/roles).
import { load } from "../helpers/unit.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";

const { buildSkillIndex, closestSkills, matchSkill, matchSkills, searchSkills, shareOfWords, skillsInText } = await load("lib/skills/match.ts");
const { mergeSkills } = await load("lib/skills/merge.ts");
const { applySkillOrder, moveSkill } = await load("lib/roles/order.ts");
const { PROVEN, provenSkills, resultsByRole, skillScores } = await load("lib/roles/results.ts");
const { searchRoles } = await load("lib/roles/search.ts");
const { LOCAL_WORDS } = await load("lib/roles/local-words.ts");
const { hasTest, OTHER_ROLE_ID, shownTitle } = await load("lib/roles/shared.ts");
const { roleText, sendable } = await load("lib/roles/meaning-text.ts");

const skill = (id, name, aliases, industry) => ({ id, name, ...(aliases && { aliases }), ...(industry && { industry }) });
const ids = (list) => list.map((x) => x.id);

/* ---------- Skill names ---------- */

const SKILLS = [
  skill("sql", "SQL", ["Structured Query Language"]), skill("python", "Python"), skill("react", "React", ["React.js"]), skill("excel", "Excel", ["Microsoft Excel"]),
  skill("power-bi", "Power BI", ["Microsoft Power BI"]), skill("canva", "Canva"), skill("css", "CSS"), skill("c-lang", "C"), skill("cpp", "C++"), skill("csharp", "C#"),
  skill("go-lang", "Go"), skill("indesign", "InDesign"),
];
const index = buildSkillIndex(SKILLS);
const inText = (text, tags) => ids(skillsInText(index, text, tags));

test("a skill is found by its name, id or another name, whatever the capitals and signs", () => {
  for (const [text, id] of [["sql", "sql"], ["structured query-language", "sql"], ["REACT JS", "react"], ["power-bi", "power-bi"], [" PowerBI ", "power-bi"]]) assert.equal(matchSkill(index, text)?.id, id, text);
});

test("only whole names match", () => {
  assert.deepEqual(["C", "C++", "C#", "CSS"].map((n) => matchSkill(index, n).id), ["c-lang", "cpp", "csharp", "css"]);
  for (const text of ["Canvas", "SQ", ""]) assert.equal(matchSkill(index, text), null, text);
});

test("another skill's alias never takes over a skill's own name", () => {
  const own = skill("spark", "Spark"), other = skill("apache", "Apache Tools", ["Spark"]);
  for (const list of [[own, other], [other, own]]) assert.equal(matchSkill(buildSkillIndex(list), "spark").id, "spark");
});

test("a level written with a skill is ignored, and each skill is listed once", () => {
  const found = matchSkills(index, ["basic SQL", "Structured Query Language", "Python (beginner)", "Basics of Excel", "Juggling"]);
  assert.deepEqual(found.map((f) => [f.skill.id, f.name]), [["sql", "basic SQL"], ["python", "Python (beginner)"], ["excel", "Basics of Excel"]]);
});

test("skills in an advert come in order, once, with the longest name first", () => {
  assert.deepEqual(inText("We need Microsoft Power BI and SQL. More SQL, and C++."), ["power-bi", "sql", "cpp"]);
  assert.deepEqual(inText(""), []);
});

test("ordinary words count as skills only in a list or as a tag", () => {
  assert.deepEqual(inText("You will go to clients"), []);
  assert.deepEqual(inText("Python, Go and SQL"), ["python", "go-lang", "sql"]);
  assert.deepEqual(inText("You will go to clients", ["Go"]), ["go-lang"]);
  assert.deepEqual(inText("You excel at sales. Excel in a fast team."), []);
  assert.deepEqual(inText("Good with Excel."), ["excel"]);
  assert.deepEqual(inText("Strong in design work"), [], "two words are not InDesign");
});

test("skill search puts exact names first, then starts, then words inside", () => {
  const list = [skill("my", "MySQL"), skill("adv", "Advanced SQL"), skill("server", "SQL Server"), skill("sql", "SQL"), skill("css", "CSS")];
  assert.deepEqual(ids(searchSkills(list, " Sql ")), ["sql", "server", "adv", "my"]);
  assert.deepEqual(searchSkills(list, "ql"), [], "two letters inside a word say nothing");
  assert.equal(searchSkills(list, "  "), list, "no text shows everything");
});

test("skill search understands other forms of a word and job words", () => {
  const list = [skill("weld", "Weld metal components", null, "Production"), skill("care", "Care for patients", null, "Healthcare"), skill("sql", "SQL")];
  assert.deepEqual(ids(searchSkills(list, "welding")), ["weld"]);
  assert.deepEqual(ids(searchSkills(list, "nurse")), ["care"]);
  assert.deepEqual(searchSkills(list, "astronaut"), []);
});

test("the share of words found ignores small words and endings", () => {
  assert.equal(shareOfWords("SQL and Python", "I know python"), 0.5);
  assert.equal(shareOfWords("welding", "worked as a welder"), 1);
  assert.equal(shareOfWords("used with the", "used with the"), 0, "only small words prove nothing");
  assert.equal(shareOfWords("", "text"), 0);
});

test("the closest skills share words with the text and fit its industry", () => {
  const list = [skill("weld", "Weld metal components"), skill("factory", "Record patients", null, "Production"), skill("ward", "Record patients", null, "Healthcare")];
  assert.deepEqual(ids(closestSkills(list, "As a nurse I record patients", 5)), ["ward", "factory"]);
  assert.deepEqual(ids(closestSkills(list, "As a nurse I record patients", 1)), ["ward"]);
  assert.deepEqual(ids(closestSkills(list, "As a nurse I record patients", 5, 0.3)), ["ward"], "close fits only: no other industry");
  assert.deepEqual(ids(closestSkills(list, "metal", 5)), ["weld"]);
  assert.deepEqual(closestSkills(list, "metal", 5, 0.3), [], "one word of three is not close");
  assert.deepEqual(closestSkills(list, "nothing shared", 5), []);
});

/* ---------- Merging the skill list ---------- */

const mine = (skillId, evidence = "Added by you", confidence = "high") => ({ skillId, evidence, confidence });

test("without unsaved edits the page follows the saved skills", () => {
  const before = [mine("a", "CV line"), mine("b")];
  assert.deepEqual(mergeSkills(before, before, [mine("a", "CV line", "low"), mine("c")]), [mine("a", "CV line", "low"), mine("c")]);
  assert.deepEqual(mergeSkills(before, before, []), []);
  assert.deepEqual(mergeSkills([], [], []), []);
});

test("unsaved edits stay when the skills were saved elsewhere", () => {
  const before = [mine("a"), mine("b")];
  const merged = mergeSkills([mine("a", "My edit"), mine("new")], before, [...before, mine("c")]);
  assert.deepEqual(merged, [mine("a", "My edit"), mine("new"), mine("c")], "b was removed on this page and stays removed");
  assert.deepEqual(mergeSkills([mine("c")], [], [mine("c")]), [mine("c")], "added in both places is listed once");
});

/* ---------- Role order, titles and results ---------- */

const s = (...list) => list.map((skillId) => ({ skillId }));

test("the learner's own order ignores old skills and puts new ones last", () => {
  const skills = s("a", "b", "c", "d");
  assert.deepEqual(applySkillOrder(skills, ["c", "gone", "a", "c"]), s("c", "a", "b", "d"));
  assert.equal(applySkillOrder(skills, undefined), skills);
  assert.equal(applySkillOrder(skills, []), skills);
});

test("a skill moves one step and never past the ends", () => {
  const order = ["a", "b", "c"];
  assert.deepEqual(moveSkill(order, "b", -1), ["b", "a", "c"]);
  assert.deepEqual(moveSkill(order, "b", 1), ["a", "c", "b"]);
  for (const [id, by] of [["a", -1], ["c", 1], ["gone", 1], ["gone", -1]]) assert.deepEqual(moveSkill(order, id, by), ["a", "b", "c"]);
  assert.deepEqual(order, ["a", "b", "c"], "the given list is not changed");
});

test("titles are shown without a double hyphen, and only Other has no test", () => {
  assert.equal(shownTitle("Helpers--Electricians"), "Helpers: Electricians");
  assert.equal(shownTitle("First-Line Supervisors"), "First-Line Supervisors");
  assert.equal(hasTest(OTHER_ROLE_ID), false);
  assert.equal(hasTest("data-scientist"), true);
});

const result = (bySkill) => ({ bySkill });

test("results of the target role are listed with those of the other roles", () => {
  const old = { baseline: result({ sql: 50 }), reassessment: null }, none = { baseline: null, reassessment: null };
  const baseline = result({ sql: 90 });
  assert.deepEqual(resultsByRole({ targetRoleId: "now", baseline, reassessment: null, progressByRole: { old, none } }), { old, now: { baseline, reassessment: null } });
  assert.deepEqual(resultsByRole({ targetRoleId: null, baseline: null, reassessment: null, progressByRole: { none } }), {});
});

test("a re-test replaces the first score of a skill, also when it is lower", () => {
  assert.deepEqual(skillScores({ baseline: result({ sql: 80, excel: 40 }), reassessment: result({ sql: 50 }) }), { sql: 50, excel: 40 });
  assert.deepEqual(skillScores({ baseline: null, reassessment: null }), {});
});

test("a skill is proven from 60 in any role, with the best score", () => {
  const roles = {
    a: { baseline: result({ sql: PROVEN, excel: PROVEN - 1, talk: 95 }), reassessment: result({ talk: 30 }) },
    b: { baseline: result({ sql: 75 }), reassessment: null },
  };
  assert.equal(PROVEN, 60);
  assert.deepEqual(provenSkills(roles), { sql: 75 });
});

/* ---------- Role search ---------- */

const role = (id, title, ...otherTitles) => ({ id, title, otherTitles });
const NURSE = role("rn", "Registered Nurses", "Staff Nurse"), FARM = role("farm", "Farm Managers", "Nursery Manager");
const DOCTOR = role("onet-29-1216-00", "General Internal Medicine Physicians"), CHAUFFEUR = role("onet-53-3053-00", "Shuttle Drivers and Chauffeurs");

test("role titles come before other titles, and the matched title is told", () => {
  assert.deepEqual(searchRoles([FARM, NURSE], "nurse"), [{ id: "rn", matchedTitle: undefined }, { id: "farm", matchedTitle: "Nursery Manager" }]);
  assert.equal(searchRoles([FARM, NURSE], "nurse", 1).length, 1);
});

test("a whole word comes before a longer word, and school teachers before university ones", () => {
  assert.deepEqual(ids(searchRoles([role("em", "Engineering Managers"), role("se", "Software Engineers")], "engineer")), ["se", "em"]);
  assert.deepEqual(ids(searchRoles([role("uni", "Art Teachers, Postsecondary"), role("school", "Elementary School Teachers")], "teacher")), ["school", "uni"]);
});

test("a broad word puts jobs with local names first, then the common ones", () => {
  assert.deepEqual(ids(searchRoles([role("pile", "Pile Drivers"), role("route", "Route Drivers", "Van Driver", "Milk Driver"), CHAUFFEUR], "driver")), [CHAUFFEUR.id, "route", "pile"]);
});

test("words around the job are left out only when the whole text finds nothing", () => {
  assert.equal(searchRoles([NURSE], "I want to work as a nurse")[0].id, "rn");
  assert.deepEqual(searchRoles([NURSE], "job"), []);
});

test("small spelling mistakes are fixed, but not in very short words", () => {
  const list = [NURSE, role("dev", "Software Developers")];
  assert.equal(searchRoles(list, "nusre")[0]?.id, "rn");
  assert.equal(searchRoles(list, "sofware")[0]?.id, "dev");
  for (const q of ["nrs", "zzzzzz", "", " !? "]) assert.deepEqual(searchRoles(list, q), [], q);
});

test("accents and signs in a title don't matter", () => {
  assert.equal(searchRoles([role("cafe", "Café Managers")], "cafe managers")[0].id, "cafe");
  assert.equal(searchRoles([role("h", "Helpers--Electricians")], "Helpers: Electricians")[0].id, "h");
});

test("local job words find the role, in both scripts and by what the person does", () => {
  for (const q of ["daktar", "ডাক্তার"]) assert.deepEqual(searchRoles([NURSE, DOCTOR], q), [{ id: DOCTOR.id, matchedTitle: q }]);
  assert.deepEqual(searchRoles([NURSE, CHAUFFEUR], "family car"), [{ id: CHAUFFEUR.id, matchedTitle: undefined }]);
});

test("every local name finds its own role", () => {
  for (const [id, { names }] of Object.entries(LOCAL_WORDS)) {
    for (const name of names.split(",")) {
      assert.ok(name.trim(), `${id} has an empty name`);
      assert.equal(searchRoles([role(id, "Zzz")], name)[0]?.id, id, `${id}: ${name}`);
    }
  }
});

test("a search by meaning never sends private or dangerous text", () => {
  assert.equal(sendable("teacher rahim@example.com"), "teacher");
  assert.equal(sendable("I want to kill myself"), null);
  assert.equal(sendable("rahim@example.com"), null);
  assert.equal(sendable("sew"), null, "too short to mean anything");
  assert.equal(sendable("  cook   food "), "cook food");
  assert.equal(sendable("শিক্ষক"), "শিক্ষক");
  assert.equal(sendable("long ".repeat(50)).length, 80);
});

test("the text of a role holds at most 20 other titles", () => {
  assert.equal(roleText({ title: "Cook", description: "Makes food.", otherTitles: [] }), "Cook. Makes food.");
  const text = roleText({ title: "Cook", description: "Makes food.", otherTitles: Array.from({ length: 25 }, (_, i) => `T${i + 1}`) });
  assert.ok(text.endsWith("T19, T20."));
});
