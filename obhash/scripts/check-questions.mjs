// Checks the question files in data/questions/ against data/onet-roles.json. Rules: docs/content/question-writing.md.
// Usage: node scripts/check-questions.mjs [role id …]          check all files, or only these roles
//        node scripts/check-questions.mjs --blind <role id>    print the questions without answers, for a second check
//        node scripts/check-questions.mjs --compare <role id> <file with {"question id": answer index}>
import { readFile, readdir } from "node:fs/promises";

const DIR = "data/questions";
const args = process.argv.slice(2);
const load = async (id) => JSON.parse(await readFile(`${DIR}/${id}.json`, "utf8"));
const mcqs = (d) => d.questions.filter((q) => q.type === "mcq");

if (args[0] === "--blind") {
  const d = await load(args[1]);
  console.log(JSON.stringify(mcqs(d).map(({ id, prompt, options }) => ({ id, prompt, options })), null, 1));
} else if (args[0] === "--compare") {
  const d = await load(args[1]);
  const given = JSON.parse(await readFile(args[2], "utf8"));
  const bad = mcqs(d).filter((q) => given[q.id] !== q.answerIndex);
  for (const q of bad) console.log(`${q.id}: ours "${q.options[q.answerIndex]}", second check "${q.options[given[q.id]] ?? "no answer"}"\n   ${q.prompt}`);
  console.log(`${mcqs(d).length - bad.length} of ${mcqs(d).length} agree`);
  if (bad.length) process.exitCode = 1;
} else {
  const roles = new Map(JSON.parse(await readFile("data/onet-roles.json", "utf8")).roles.map((r) => [r.id, r]));
  const ids = args.length ? args : (await readdir(DIR)).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5));
  let failed = 0;
  for (const id of ids) {
    const errors = check(await load(id), roles.get(id), id);
    console.log(errors.length ? `✗ ${id}\n   ${errors.join("\n   ")}` : `✓ ${id}`);
    failed += errors.length ? 1 : 0;
  }
  console.log(`${ids.length - failed} of ${ids.length} roles passed (${roles.size} roles in the list)`);
  if (failed) process.exitCode = 1;
}

function check(d, role, id) {
  if (!role) return ["this role is not in data/onet-roles.json"];
  const e = [];
  const qs = d.questions;
  if (d.roleId !== id) e.push("roleId does not match the file name");
  if (new Set(qs.map((q) => q.id)).size !== qs.length) e.push("question ids repeat");
  const plain = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  if (new Set(qs.map((q) => plain(q.prompt))).size !== qs.length) e.push("a question repeats");
  const skills = new Set(role.skills.map((s) => s.id));
  for (const q of qs) {
    const no = (why) => e.push(`${q.id}: ${why}`);
    if (!String(q.id).startsWith(`${id}-`)) no("id must start with the role id");
    if (!skills.has(q.skillId)) no(`skill ${q.skillId} is not one of this role's skills`);
    if (!["A", "B"].includes(q.form)) no("form must be A or B");
    if (![1, 2, 3].includes(q.difficulty)) no("difficulty must be 1, 2 or 3");
    if (!q.prompt?.trim()) no("no question text");
    if (q.type === "mcq") {
      if (q.options?.length !== 4 || new Set(q.options.map(plain)).size !== 4 && new Set(q.options).size !== 4) no("needs 4 different options");
      if (!Number.isInteger(q.answerIndex) || q.answerIndex < 0 || q.answerIndex > 3) no("answerIndex must be 0 to 3");
      if (q.options?.some((o) => /\b(all|none|both) of the above\b/i.test(o))) no("no 'all of the above'");
      if (!q.explanation?.trim()) no("needs an explanation");
      if (q.points !== 1) no("multiple choice is worth 1 point");
    } else if (q.type === "short" || q.type === "practical") {
      const points = q.type === "short" ? 3 : 5;
      if (q.checklist?.length !== points || q.points !== points) no(`needs ${points} points and ${points} checklist items`);
    } else no(`unknown type ${q.type}`);
  }
  // A role may have only test A for now. When it has both, they must match in skills and difficulty, or before and after cannot be compared.
  const plan = (form) => qs.filter((q) => q.form === form && q.type === "mcq").map((q) => `${q.skillId} ${q.difficulty}`).sort().join("|");
  const forms = qs.some((q) => q.form === "B") ? ["A", "B"] : ["A"];
  if (forms.length === 2 && plan("A") !== plan("B")) e.push("tests A and B differ in skills or difficulty");
  for (const form of forms) {
    const f = qs.filter((q) => q.form === form);
    for (const s of skills) if (f.filter((q) => q.skillId === s && q.type === "mcq").length !== 2) e.push(`test ${form}: ${s} needs 2 multiple-choice questions`);
    if (f.filter((q) => q.type === "short").length !== 3 || f.filter((q) => q.type === "practical").length !== 1) e.push(`test ${form}: needs 3 short answers and 1 practical task`);
  }
  // Give-aways: the answer is always in the same place, or is always the longest.
  const m = mcqs(d);
  for (let i = 0; i < 4; i++) if (m.filter((q) => q.answerIndex === i).length > m.length * 0.4) e.push(`option ${i + 1} is the answer too often`);
  const longest = m.filter((q) => q.options?.every((o, i) => i === q.answerIndex || o.length < q.options[q.answerIndex].length));
  if (longest.length > m.length * 0.4) e.push(`the answer is the longest option in ${longest.length} of ${m.length} questions`);
  return e;
}
