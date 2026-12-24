// Checks how question files become tests, without a database or AI: which 18 questions are used (scripts/question-set.mjs),
// and that form B, which AI writes later, ends up with the same skills and types (missingInB in lib/assessment/plan.ts).
// Run: npm run check:question-sets
import { FORM_SIZE, POINTS, isLoaded, missingInB, nextBatch, slotDifficulty, slotType } from "../lib/assessment/plan.ts";
import { pickForm, readSets, toRows } from "./question-set.mjs";

const wrong = [];
const expect = (ok, what) => { if (!ok) wrong.push(what); };
const count = (list, key) => list.reduce((n, x) => ({ ...n, [key(x)]: (n[key(x)] ?? 0) + 1 }), {});
const mix = (rows) => rows.map((r) => `${r.skillId} ${r.type} ${r.difficulty}`).sort().join();

// ---- The rule, on a made-up file ----
const skillIds = Array.from({ length: 8 }, (_, i) => `s${i}`);
const mcq = (skillId, n, difficulty) => ({ id: `r-${skillId}-${n}`, form: "A", type: "mcq", skillId, difficulty, prompt: "?", options: ["a", "b", "c", "d"], answerIndex: 2 });
const open = (skillId, type) => ({ id: `r-${skillId}-${type}`, form: "A", type, skillId, difficulty: 2, prompt: "?", checklist: ["one", "two", "three"] });
const made = [
  ...skillIds.flatMap((s) => (s === "s6" ? [mcq(s, 1, 3), mcq(s, 2, 2)] : s === "s7" ? [mcq(s, 1, 1), mcq(s, 2, 3)] : [mcq(s, 1, 1), mcq(s, 2, 2)])),
  open("s1", "short"), open("s2", "short"), open("s3", "short"), open("s0", "practical"),
];
const picked = pickForm(made, skillIds, "A").map((q) => q.id);
expect(picked.length === 18 && new Set(picked).size === 18, "made-up file: 18 different questions");
expect(!picked.includes("r-s6-1") && picked.includes("r-s6-2"), "the question closest to normal work stays");
expect(picked.includes("r-s7-1") && !picked.includes("r-s7-2"), "when both are as close, the first one stays");
expect(["s0", "s1", "s2", "s3", "s4", "s5"].every((s) => picked.includes(`r-${s}-1`) && picked.includes(`r-${s}-2`)), "the 6 most important skills keep both");
const rows = toRows({ roleId: "r", questions: made }, skillIds);
expect(rows[17].rubric === "one; two; three" && rows[17].points === POINTS.practical, "a checklist becomes a rubric, with the app's points");
expect(rows[0].rubric === null && rows[0].answerIndex === 2, "a multiple-choice question keeps its key and has no rubric");
for (const [what, bad] of [["a missing short answer", made.filter((q) => q.id !== "r-s1-short")], ["too few multiple-choice questions", made.slice(4)]]) {
  let stopped = false;
  try { pickForm(bad, skillIds, "A"); } catch { stopped = true; }
  expect(stopped, `${what} must stop the load`);
}

expect(rows.every((r) => [1, 2, 3].includes(r.difficulty)), "every row keeps its difficulty");

// ---- Difficulty: form B copies form A ----
const s = (difficulty, skillId = "x") => ({ skillId, type: "mcq", difficulty });
const left = (a, b) => missingInB(a, b).map((x) => `${x.skillId}${x.difficulty}`).join();
expect(left([s(1), s(2)], [s(2)]) === "x1", "the difficulty that form B lacks is asked for, not the first in the list");
expect(left([s(1), s(2)], [s(null)]) === "x2", "an older form B question without a difficulty still counts");
expect(left([s(null), s(null)], [s(null)]) === "xnull", "older forms without difficulties still pair by skill and type");
expect(left([s(1), s(3, "y")], [s(3), s(1, "y")]) === "", "a difference in difficulty alone never adds a question");
const own = Array.from({ length: FORM_SIZE.A }, (_, i) => slotDifficulty(slotType("A", i), i));
expect(own[0] === 1 && own[17] === 3 && [1, 2, 3].every((d) => own.filter((x) => x === d).length >= 3), "a test written by AI starts basic and has every difficulty");

// ---- Every real file ----
const { sets } = await readSets();
for (const { roleId, file, skills, rows } of sets) {
  const no = (ok, what) => expect(ok, `${roleId}: ${what}`);
  no(JSON.stringify(toRows(file, skills.map((s) => s.id))) === JSON.stringify(rows), "the same file must give the same form");
  for (const form of new Set(rows.map((r) => r.form))) {
    const f = rows.filter((r) => r.form === form);
    no(f.length === FORM_SIZE[form] && f.every((r, i) => r.position === i && r.type === slotType(form, i) && r.points === POINTS[r.type]), `form ${form}: size, places, types or points`);
    const bySkill = count(f, (r) => r.skillId);
    const got = skills.map((s) => bySkill[s.id] ?? 0);
    no(got.every((n) => n > 0), `form ${form}: a skill has no question`);
    no(Math.min(...got.slice(0, 3)) >= Math.max(...got.slice(6)), `form ${form}: a core skill has fewer questions than a useful one`);
  }
  no(rows.every((r) => isLoaded(roleId, r.id)), "ids must start with the role id, so the app knows the form was loaded");
  no(rows.every((r) => r.type === "mcq" ? r.options.length === 4 && r.options[r.answerIndex] : r.rubric && r.rubric.length <= 1000), "an answer key or rubric is missing");
  const b = rows.filter((r) => r.form === "B");
  if (b.length) no(mix(b) === mix(rows.filter((r) => r.form === "A")), "forms A and B differ in skills, types or difficulty");
}
expect(!isLoaded("data-scientist", "0198f3a2-7c1e-7b7a-9d35-1f0f6f2f9a11"), "an AI-written question must not count as loaded");

// ---- Form B: AI writes it in batches, and some of its questions are dropped ----
for (const drop of [() => false, (n) => n % 4 === 1, (n) => n % 3 === 0]) {
  const a = sets[0].rows.filter((r) => r.form === "A"), b = [];
  expect(nextBatch({ A: a.length, B: 0 })?.form === "B", "after a loaded form A, only form B is written");
  let written = 0;
  for (let next; (next = nextBatch({ A: a.length, B: b.length })) && written < 200;) {
    b.push(...missingInB(a, b).slice(0, next.to - next.from).filter(() => !drop(written++)));
  }
  expect(b.length === FORM_SIZE.B && mix(b) === mix(a), "form B must match form A in skills, types and difficulty, also after dropped questions");
}

const all = sets.flatMap((s) => s.rows);
console.log(`${sets.length} roles, ${all.length} questions. Types: ${JSON.stringify(count(all, (r) => r.type))}.`);
console.log(`Difficulty of the multiple-choice questions used: ${JSON.stringify(count(all.filter((r) => r.type === "mcq"), (r) => r.difficulty))}.`);
console.log(wrong.length ? wrong.join("\n") : "Every file gives a full test.");
process.exitCode = wrong.length ? 1 : 0;
