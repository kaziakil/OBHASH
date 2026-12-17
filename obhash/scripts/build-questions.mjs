// Turns a short answer file into data/questions/<role id>.json, using the question plan in data/question-prompts/<role id>.md.
// Input: a JSON array in plan order. mcq: [prompt, right option, wrong, wrong, wrong, explanation]. short/practical: [prompt, [checklist]].
// The right option is put at the planned answerIndex; the wrong ones keep their order.
// Usage: node scripts/build-questions.mjs <role id> <answer file>
import { readFile, writeFile } from "node:fs/promises";

const [id, file] = process.argv.slice(2);
const md = await readFile(`data/question-prompts/${id}.md`, "utf8");
const rows = md.split("\n").filter((l) => l.startsWith(`| ${id}-`)).map((l) => l.split("|").slice(1, -1).map((c) => c.trim()));
const items = JSON.parse(await readFile(file, "utf8"));
if (rows.length !== items.length) throw new Error(`${id}: plan has ${rows.length} rows, file has ${items.length}`);
const questions = rows.map(([qid, , skillId, type, difficulty, answer], i) => {
  const it = items[i];
  if (!it || (type === "mcq" ? it.length !== 6 || it.some((x) => typeof x !== "string") : typeof it[0] !== "string" || !Array.isArray(it[1]))) throw new Error(`${id}: item ${i + 1} (${qid}) is not a valid ${type} entry`);
  const base = { id: qid, skillId, form: "A", type, difficulty: Number(difficulty), prompt: it[0] };
  if (type === "mcq") {
    const options = it.slice(2, 5);
    options.splice(Number(answer), 0, it[1]);
    return { ...base, options, answerIndex: Number(answer), explanation: it[5], points: 1 };
  }
  return { ...base, checklist: it[1], points: type === "short" ? 3 : 5 };
});
await writeFile(`data/questions/${id}.json`, JSON.stringify({ roleId: id, reviewed: false, questions }, null, 1) + "\n");
console.log(`${id}: ${questions.length} questions`);
