// Writes question sets with Gemini, through the local `gemini-api` command and its saved key.
// Each reply must pass scripts/check-questions.mjs before it is saved. Existing sets are never overwritten, so it can be run again to continue.
// Usage: node scripts/generate-questions.mjs <role id …>            write these roles
//        node scripts/generate-questions.mjs --verify <role id …>   answer saved sets without seeing the key, and list disagreements
// Options: --model=gemini-4-hydrogen  --parallel=3
import { execFile, spawn } from "node:child_process";
import { access, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
const args = process.argv.slice(2);
const option = (name, or) => args.find((a) => a.startsWith(`--${name}=`))?.split("=")[1] ?? or;
const MODEL = option("model", "gemini-4-hydrogen");
const PARALLEL = Number(option("parallel", "3"));
const verify = args.includes("--verify");
const ids = args.filter((a) => !a.startsWith("--"));
if (!ids.length) throw new Error("Give one or more role ids.");
const file = (id) => `data/questions/${id}.json`;
const exists = (path) => access(path).then(() => true, () => false);
const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
let stop = ""; // set when the daily limit is used up
let tokens = 0;

function ask(prompt) {
  return new Promise((resolve, reject) => {
    const p = spawn("gemini-api", ["generate", "--stdin", "--stream=false", "--output-format", "json", "-m", MODEL], { timeout: 300_000 });
    let out = "", err = "";
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (err += d));
    p.on("error", reject);
    p.on("close", (code) => {
      if (code !== 0) return reject(new Error(/"message": "([^"]*)"/.exec(err)?.[1] ?? `gemini-api stopped (${code ?? "timeout"})`));
      try {
        const d = JSON.parse(out);
        tokens += d.usage?.total_tokens ?? 0;
        const text = (d.steps ?? []).filter((s) => s.type === "model_output").flatMap((s) => s.content ?? []).filter((c) => c.type === "text").map((c) => c.text).join("");
        resolve(JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)));
      } catch { reject(new Error("the reply was not valid JSON")); }
    });
    p.stdin.on("error", () => {});
    p.stdin.end(prompt);
  });
}

/** Tries up to 4 times. Busy and per-minute limits wait longer each time; a daily limit stops the whole run. */
async function askPatiently(prompt, accept) {
  let why = "";
  for (let i = 0; i < 4 && !stop; i++) {
    if (i) await wait(/rate limit|high demand|unavailable/i.test(why) ? 30 * i : 2);
    try {
      const d = await ask(prompt);
      why = await accept(d);
      if (!why) return "";
    } catch (e) {
      why = e.message;
      if (/per day|daily|limit: 0/i.test(why)) stop = why;
    }
  }
  return why || stop;
}

async function write(id) {
  if (await exists(file(id))) return "already written";
  const prompt = await readFile(`data/question-prompts/${id}.md`, "utf8");
  const why = await askPatiently(prompt, async (d) => {
    await writeFile(file(id), JSON.stringify({ ...d, reviewed: false }, null, 2) + "\n", { flag: "wx" });
    const bad = await run("node", ["scripts/check-questions.mjs", id]).then(() => "", (e) => String(e.stdout || e.message).trim());
    if (bad) await rm(file(id));
    return bad;
  });
  if (why) throw new Error(why);
  return "written";
}

async function check(id, dir) {
  const { stdout } = await run("node", ["scripts/check-questions.mjs", "--blind", id]);
  const prompt = `You are an expert in the job these questions are about. Answer each multiple-choice question. Solve it carefully; do not guess from style or length.
Reply with one JSON object only: {"answers": {"<question id>": <index of the right option, counting from 0>}, "doubtful": {"<question id>": "<why, in one sentence>"}}
Put a question in "doubtful" only if two options could be defended, or none is right, or a fact in it is wrong.\n\n${stdout}`;
  let result = "";
  const why = await askPatiently(prompt, async (d) => {
    if (!d.answers) return "no answers in the reply";
    const path = join(dir, `${id}.json`);
    await writeFile(path, JSON.stringify(d.answers));
    result = await run("node", ["scripts/check-questions.mjs", "--compare", id, path]).then((r) => r.stdout, (e) => String(e.stdout || e.message));
    result = result.trim() + Object.entries(d.doubtful ?? {}).map(([q, w]) => `\n   doubtful ${q}: ${w}`).join("");
    return "";
  });
  if (why) throw new Error(why);
  return result;
}

const todo = [...ids], failed = [];
const dir = verify ? await mkdtemp(join(tmpdir(), "questions-")) : "";
if (!verify) await run("node", ["scripts/question-prompts.mjs", ...ids]);
await Promise.all(Array.from({ length: PARALLEL }, async () => {
  while (todo.length && !stop) {
    const id = todo.shift();
    try { console.log(`${id}: ${await (verify ? check(id, dir) : write(id))}`); }
    catch (e) { failed.push(id); console.log(`${id}: FAILED, ${e.message}`); }
  }
}));
if (dir) await rm(dir, { recursive: true });
console.log(`Finished. ${ids.length - failed.length - todo.length} of ${ids.length} done, ${tokens.toLocaleString("en")} tokens.${stop ? ` Stopped early: ${stop}` : ""}${failed.length + todo.length ? `\nLeft: ${[...failed, ...todo].join(" ")}` : ""}`);
if (failed.length + todo.length) process.exitCode = 1;
