// Lets the real AI mark the made-up answers in data/marking-samples.json and compares it with the marks a person would give.
// Run: npm run check:marking (all, 12 requests, about 2.5 minutes) or npm run check:marking -- C1 C2 (only these sets).
// It uses the free model and shares its 5 requests a minute with the app, so don't run it while learners are being marked.
import { readFile } from "node:fs/promises";
import { config } from "dotenv";
import { generateText } from "ai";
import { forMarking, MARKING_RULES, markingPrompt, markingTokens, readMarks, rubricPoints } from "../lib/assessment/written.ts";

config({ path: [".env.local", ".env"], quiet: true });
const read = async (p) => JSON.parse(await readFile(p, "utf8"));
const { forms } = await read("data/tests/junior-data-analyst.json");
const questions = new Map([...forms.A, ...forms.B].map((q) => [q.id, q]));
const { answers } = await read("data/marking-samples.json");
const only = process.argv.slice(2);
const sets = [...new Set(answers.map((a) => a.set))].filter((s) => !only.length || only.includes(s));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

let found = 0, missed = 0, wrong = 0, failed = 0;
await Promise.all(sets.map(async (set, i) => {
  await wait(i * 12_500);
  const list = answers.filter((a) => a.set === set);
  const asked = list.map((a) => { const q = questions.get(a.id); return { id: a.id, prompt: q.prompt, points: rubricPoints(a.id, q.rubric ?? ""), answer: forMarking(a.answer) }; });
  try {
    // An answer that only speaks to the marker is never sent, as in lib/assessment/mark.ts.
    const sent = asked.filter((a) => a.answer);
    const { text } = await generateText({ model: "nvidia/nemotron-3.5-lightning-free", system: MARKING_RULES, prompt: markingPrompt(sent), reasoning: "none", temperature: 0, maxOutputTokens: markingTokens(sent), maxRetries: 0, abortSignal: AbortSignal.timeout(30_000) });
    const marks = readMarks(text, sent);
    list.forEach((a, k) => {
      const got = (asked[k].answer ? marks[a.id] : asked[k].points.map(() => false))?.map(Number).join("");
      if (!got) { failed++; return console.log(`${set} ${a.id}: no marks`); }
      [...a.expected].forEach((e, n) => { if (e === "1" && got[n] === "1") found++; else if (e === "1") missed++; else if (got[n] === "1") wrong++; });
      if (got !== a.expected) console.log(`${set} ${a.id}: a person gives ${a.expected}, the AI ${got}. "${a.answer.slice(0, 90)}"`);
    });
  } catch (e) { failed += list.length; console.log(`${set}: ${e.name} ${e.statusCode ?? ""}`); }
}));
console.log(`Points found: ${found} of ${found + missed}. Given wrongly: ${wrong}. Answers without marks: ${failed}.`);
if (wrong > 2 || missed > (found + missed) * 0.25) process.exitCode = 1;
