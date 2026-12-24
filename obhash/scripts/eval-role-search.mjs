// Scores the role search against data/eval/role-search.json. Offline, except with --meaning. Open steps: docs/planning/todo.md.
// Usage: npm run eval:search               scores, and the failed searches of the "tune" part
//        npm run eval:search -- --review   every search with its correct jobs, for a person to check
//        npm run eval:search -- --check    also lists the failed searches of the "check" part. Only look at the very end
//        npm run eval:search -- --blind    scores of the blind test, written by someone who had not seen our word list.
//                                          Shows no searches: once we fix them one by one, the score means nothing
//        npm run eval:search -- --meaning [--blind] [--model openai/text-embedding-3-large]
//                                          also tries the search by meaning, for searches that find nothing. Uses PAID AI,
//                                          about a cent: it sends every role once. No database
import { readFile } from "node:fs/promises";
import { LOCAL_WORDS } from "../lib/roles/local-words.ts";
import { MAX_FOUND, MEANING_MODEL, MIN_ALIKE, roleText, sendable } from "../lib/roles/meaning-text.ts";
import { searchRoles } from "../lib/roles/search.ts";

const json = async (file) => JSON.parse(await readFile(new URL(`../data/${file}`, import.meta.url), "utf8"));
const blind = process.argv.includes("--blind");
const { roles } = await json("onet-roles.json"); // the file the database is loaded from
const { reviewed, searches } = await json(blind ? "eval/role-search-blind.json" : "eval/role-search.json");
const titles = new Map(roles.map((r) => [r.id, r.title]));
const LIMIT = 20; // as many as findRoles in lib/roles/server.ts returns

for (const s of searches) {
  const unknown = s.correct.filter((id) => !titles.has(id));
  if (!s.correct.length || unknown.length) throw new Error(`"${s.search}" has no correct jobs, or unknown ones: ${unknown.join(", ")}`);
}

const unknownWords = Object.keys(LOCAL_WORDS).filter((id) => !titles.has(id));
if (unknownWords.length) throw new Error(`lib/roles/local-words.ts has unknown jobs: ${unknownWords.join(", ")}`);

if (process.argv.includes("--review")) {
  for (const s of searches) console.log(`${s.group.padEnd(9)} ${s.search.padEnd(28)} ${s.correct.map((id) => titles.get(id)).join(" | ")}`);
  process.exit();
}

// The same steps as findRoles in lib/roles/server.ts, with the switch on
const byMeaning = new Map();
if (process.argv.includes("--meaning")) {
  const [{ cosineSimilarity, embedMany }, { config }] = await Promise.all([import("ai"), import("dotenv")]);
  config({ path: [".env.local", ".env"], quiet: true });
  if (!process.env.AI_GATEWAY_API_KEY) throw new Error("AI_GATEWAY_API_KEY is not set.");
  const model = process.argv.includes("--model") ? process.argv[process.argv.indexOf("--model") + 1] : MEANING_MODEL;
  const empty = searches.filter((s) => !searchRoles(roles, s.search, LIMIT).length && sendable(s.search));
  const { embeddings } = await embedMany({ model, values: [...roles.map(roleText), ...empty.map((s) => sendable(s.search))] });
  empty.forEach((s, i) => {
    const alike = roles.map((r, n) => ({ id: r.id, score: cosineSimilarity(embeddings[n], embeddings[roles.length + i]) })).sort((a, b) => b.score - a.score);
    byMeaning.set(s.search, alike.filter((a) => a.score >= MIN_ALIKE).slice(0, MAX_FOUND).map((a) => a.id));
    if (!blind) console.log(`"${s.search}": ${alike.slice(0, 3).map((a) => `${titles.get(a.id)} ${a.score.toFixed(2)}`).join(" | ")}`);
  });
  console.log(`${empty.length} searches tried by meaning with ${model}.\n`);
}

// Every third search is kept apart. Changes are designed on the rest ("tune"), so "check" shows if they work on new searches.
const results = searches.map((s, i) => {
  const byWords = searchRoles(roles, s.search, LIMIT).map((h) => h.id);
  const found = byWords.length ? byWords : (byMeaning.get(s.search) ?? []);
  const recall = (k) => s.correct.filter((id) => found.slice(0, k).includes(id)).length / s.correct.length;
  const first = found.findIndex((id) => s.correct.includes(id));
  return { ...s, found, top5: first >= 0 && first < 5 ? 1 : 0, part: i % 3 === 2 ? "check" : "tune", hit1: first === 0 ? 1 : 0, recall5: recall(5), recall20: recall(20), mrr: first < 0 ? 0 : 1 / (first + 1) };
});

const mean = (rows, key) => rows.reduce((n, r) => n + r[key], 0) / rows.length;
const percent = (n) => `${Math.round(n * 100)}%`.padStart(8);
const line = (name, rows) => console.log(
  name.padEnd(12) + String(rows.length).padStart(8) + ["hit1", "top5", "recall5", "recall20"].map((k) => percent(mean(rows, k)).padStart(11)).join("")
  + mean(rows, "mrr").toFixed(2).padStart(8) + String(rows.filter((r) => !r.found.length).length).padStart(13) + String(rows.filter((r) => r.found.length && !r.mrr).length).padStart(12));

if (!reviewed) console.log("Draft: nobody has reviewed the correct answers yet.\n");
console.log("group".padEnd(12) + "searches".padStart(8) + "first is ok".padStart(12) + "any in 5".padStart(10) + "recall@5".padStart(11) + "recall@20".padStart(11) + "MRR".padStart(8) + "no results".padStart(13) + "wrong only".padStart(12));
for (const g of new Set(results.map((r) => r.group))) line(g, results.filter((r) => r.group === g));
if (!blind) for (const p of ["tune", "check"]) line(p, results.filter((r) => r.part === p));
line("all", results);
if (blind) process.exit();

const failed = results.filter((r) => r.recall5 < 1 && (r.part === "tune" || process.argv.includes("--check")));
console.log(`\n${failed.length} searches that miss a correct job in the top 5${process.argv.includes("--check") ? "" : " (tune part only)"}:`);
for (const r of failed) {
  const missing = r.correct.filter((id) => !r.found.slice(0, 5).includes(id)).map((id) => titles.get(id));
  console.log(`- [${r.group}] "${r.search}"\n    missing: ${missing.join(" | ")}\n    top 3:   ${r.found.slice(0, 3).map((id) => titles.get(id)).join(" | ") || "nothing"}`);
}
