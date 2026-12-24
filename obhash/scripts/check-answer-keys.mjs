// A second check of the answer keys in the prepared question sets, without a person: AI answers the multiple-choice
// questions the app uses, without seeing our key. Where it disagrees, a second model answers too. When both disagree
// with us, our key is probably wrong. No database, and no learner data.
// Every answer is saved at once in data/answer-check/answers.json, so a stopped run carries on where it was, and only
// new or changed questions are asked again. The disagreements are in data/answer-check/disagreements.json; a "verdict"
// written there stays until the question or the answers change.
// Usage: npm run check:answer-keys -- [role id …] [--sample 10] [--per-minute 3] [--report]
//        no role id: all roles     --sample: this many roles, spread over the list     --report: only write the report, no AI
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { mkdir, readFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { generateText } from "ai";
import { config } from "dotenv";
import { readSets } from "./question-set.mjs";

// The same free models as lib/ai/rate-limit.ts. They allow about 5 requests a minute for the whole account, which the
// live app uses too, so by default this takes 3.
const MODELS = ["nvidia/nemotron-3.5-lightning-free", "recursive/flint-v1.1"];
const DIR = "data/answer-check";
const BATCH = 28; // questions in one request: 2 roles
const AT_ONCE = 4; // a request takes about a minute, so several run side by side; they still start one by one
const MAX_FAILED = 8; // requests in a row; others use the same limit, so a few refusals are normal

const { values: opt, positionals } = parseArgs({
  allowPositionals: true,
  options: { sample: { type: "string" }, "per-minute": { type: "string", default: "3" }, report: { type: "boolean" } },
});
const gapMs = 60_000 / Number(opt["per-minute"]);
if (!(gapMs >= 12_000 && gapMs < Infinity)) throw new Error("--per-minute must be from 1 to 5.");
config({ path: [".env.local", ".env"], quiet: true });
if (!opt.report && !process.env.AI_GATEWAY_API_KEY) throw new Error("AI_GATEWAY_API_KEY is not set.");

const { sets } = await readSets();
const unknown = positionals.filter((id) => !sets.some((s) => s.roleId === id));
if (unknown.length) throw new Error(`No question set for: ${unknown.join(", ")}`);
const step = opt.sample ? Math.max(1, sets.length / Number(opt.sample)) : 1;
const chosen = positionals.length ? sets.filter((s) => positionals.includes(s.roleId))
  : opt.sample ? Array.from({ length: Math.min(sets.length, Number(opt.sample)) }, (_, i) => sets[Math.floor(i * step)]) : sets;

/** Changes when the question or its options change, so an old answer no longer counts. Never holds the key. */
const print = (q) => createHash("sha256").update(JSON.stringify([q.prompt, q.options])).digest("hex").slice(0, 12);
const questionsOf = (list) => list.flatMap((s) => s.rows.filter((r) => r.type === "mcq").map((r) => ({ ...r, title: s.title, print: print(r) })));

const readJson = (file, empty) => readFile(`${DIR}/${file}`, "utf8").then(JSON.parse, (e) => { if (e.code === "ENOENT") return empty; throw e; });
/** In one go, so two answers that arrive together can't mix */
const save = (file, data) => writeFileSync(`${DIR}/${file}`, JSON.stringify(data, null, 1) + "\n");
await mkdir(DIR, { recursive: true });
/** { model: { "question id": [print, option index] } } */
const answers = await readJson("answers.json", {});
const answerOf = (model, q) => { const a = answers[model]?.[q.id]; return a?.[0] === q.print ? a[1] : undefined; };

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let nextStart = 0, requests = 0;

/** Waits until the next request may start. Checked again after each wait, as a refused request moves everyone's turn back. */
async function turn() {
  for (let ms; (ms = nextStart - Date.now()) > 0;) await wait(ms);
  nextStart = Date.now() + gapMs;
}

/** Asks one batch and saves the answers. Our key is not in the request. Returns how many it answered. */
async function ask(model, batch) {
  await turn();
  requests++;
  const { text } = await generateText({
    model,
    maxRetries: 0, // retries would go over the limit; the loop below waits instead
    temperature: 0,
    reasoning: "low",
    maxOutputTokens: 12_000,
    system: "You are an experienced professional taking a job-skills test. For each question choose the one best option, judging by accepted practice in that job. " +
      'Reply with JSON only, the question number and the option letter: {"1":"A","2":"C"}',
    prompt: batch.map((q, i) => `${i + 1}. [${q.title}] ${q.prompt}\n${q.options.map((o, n) => `${"ABCD"[n]}) ${o}`).join("\n")}`).join("\n\n"),
  });
  const found = [...text.matchAll(/"?(\d+)"?\s*:\s*"?([A-D])\b/g)];
  answers[model] ??= {};
  let got = 0;
  for (const [, n, letter] of found) {
    const q = batch[n - 1];
    if (q) { answers[model][q.id] = [q.print, "ABCD".indexOf(letter)]; got++; }
  }
  save("answers.json", answers);
  return got;
}

/** Asks every question the model has not answered yet */
async function askAll(model, questions) {
  const todo = questions.filter((q) => answerOf(model, q) === undefined);
  const batches = Array.from({ length: Math.ceil(todo.length / BATCH) }, (_, i) => todo.slice(i * BATCH, (i + 1) * BATCH));
  if (todo.length) console.log(`${model}: ${todo.length} of ${questions.length} questions to ask, in ${batches.length} requests.`);
  let failed = 0; // in a row
  await Promise.all(Array.from({ length: AT_ONCE }, async () => {
    for (let batch; failed < MAX_FAILED && (batch = batches.shift());) {
      const since = Date.now();
      let got = 0;
      try {
        got = await ask(model, batch);
        console.log(`  ${got} of ${batch.length} answered in ${Math.round((Date.now() - since) / 1000)} s, waiting for a turn included`);
      } catch (e) {
        const code = e.statusCode ?? e.lastError?.statusCode;
        console.log(`  request failed: ${e.name} ${code ?? ""}`);
        if (code === 429) nextStart = Math.max(nextStart, Date.now() + 60_000);
      }
      failed = got ? 0 : failed + 1;
      const left = batch.filter((q) => answerOf(model, q) === undefined);
      if (left.length) batches.push(left);
    }
  }));
  if (failed >= MAX_FAILED) throw new Error(`Stopped after ${MAX_FAILED} failed requests in a row. The answers so far are saved: run it again to carry on.`);
}

async function report() {
  const [first, second] = MODELS;
  const old = new Map((await readJson("disagreements.json", { questions: [] })).questions.map((d) => [d.id, d]));
  const checked = questionsOf(sets).filter((q) => answerOf(first, q) !== undefined);
  const list = checked.filter((q) => answerOf(first, q) !== q.answerIndex).map((q) => {
    const text = (i) => (i === undefined ? null : q.options[i]);
    const both = answerOf(second, q) !== undefined && answerOf(second, q) !== q.answerIndex;
    const row = { id: q.id, roleId: q.roleId, role: q.title, bothDisagree: both, prompt: q.prompt, ours: text(q.answerIndex), [first]: text(answerOf(first, q)), [second]: text(answerOf(second, q)) };
    const before = old.get(q.id);
    const same = before && Object.keys(row).every((k) => before[k] === row[k]);
    return same && before.verdict ? { ...row, verdict: before.verdict } : row;
  }).sort((a, b) => b.bothDisagree - a.bothDisagree);
  save("disagreements.json", { checked: checked.length, of: questionsOf(sets).length, questions: list });
  console.log(`${checked.length} of ${questionsOf(sets).length} questions checked, ${list.length} disagreements, ${list.filter((d) => d.bothDisagree).length} by both models: ${DIR}/disagreements.json`);
}

const questions = questionsOf(chosen);
try {
  if (!opt.report) {
    await askAll(MODELS[0], questions);
    await askAll(MODELS[1], questions.filter((q) => answerOf(MODELS[0], q) !== q.answerIndex));
  }
} finally {
  await report();
  if (requests) console.log(`${requests} AI requests.`);
}
