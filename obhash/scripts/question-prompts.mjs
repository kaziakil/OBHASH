// Fills docs/content/question-prompt.md with each role's real context, ready to give to any AI. 20 questions per role (test A only).
// Writes data/question-prompts/<role id>.md. Save each reply as data/questions/<role id>.json, then run scripts/check-questions.mjs.
// Usage: node scripts/question-prompts.mjs [role id …]    these roles, or every role that has no questions yet
import { access, mkdir, readFile, writeFile } from "node:fs/promises";

const OUT = "data/question-prompts";
const { roles } = JSON.parse(await readFile("data/onet-roles.json", "utf8"));
const template = await readFile("docs/content/question-prompt.md", "utf8");
const ids = process.argv.slice(2);
for (const id of ids) if (!roles.some((r) => r.id === id)) throw new Error(`No role with id ${id} in data/onet-roles.json.`);
const written = (id) => access(`data/questions/${id}.json`).then(() => true, () => false);

/** Places for the right answers: each of the 4 equally often, in an order that differs per role but stays the same on every run. */
function mixed(count, seed) {
  const list = Array.from({ length: count }, (_, i) => i % 4);
  let x = (seed + 1) * 2654435761 >>> 0;
  for (let i = count - 1; i > 0; i--) {
    x = (Math.imul(x ^ (x >>> 15), 2246822519) + 3266489917) >>> 0;
    const j = x % (i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/** Fixed here, not by the AI, so every skill is covered and the right answers are spread evenly over the 4 places. */
function plan(role, n) {
  const s = role.skills;
  const rows = [
    ...s.flatMap((skill, i) => (i % 2 ? [1, 2] : [2, 3]).map((difficulty) => ({ skill, type: "mcq", difficulty }))),
    ...s.slice(1, 4).map((skill) => ({ skill, type: "short", difficulty: 2 })),
    { skill: s[0], type: "practical", difficulty: 3 },
  ];
  const places = mixed(rows.filter((r) => r.type === "mcq").length, n);
  return rows.map((r, i) => ({ ...r, id: `${role.id}-${String(i + 1).padStart(2, "0")}`, answer: r.type === "mcq" ? places[i] : "-" }));
}

await mkdir(OUT, { recursive: true });
let count = 0;
for (const [n, role] of roles.entries()) {
  if (ids.length ? !ids.includes(role.id) : await written(role.id)) continue;
  const rows = plan(role, n);
  const values = {
    COUNT: rows.length, ROLE_ID: role.id, TITLE: role.title, DESCRIPTION: role.description,
    OTHER_TITLES: role.otherTitles.slice(0, 8).join(", "),
    TASKS: role.tasks.map((t, i) => `${i + 1}. ${t}`).join("\n"),
    PLAN: ["| id | Skill | skillId | type | difficulty | answerIndex |", "|---|---|---|---|---|---|",
      ...rows.map((r) => `| ${r.id} | ${r.skill.name} | ${r.skill.id} | ${r.type} | ${r.difficulty} | ${r.answer} |`)].join("\n"),
  };
  await writeFile(`${OUT}/${role.id}.md`, template.replace(/\{\{(\w+)\}\}/g, (_, k) => values[k]));
  count++;
}
console.log(`${count} prompts written to ${OUT}/`);
