// Runs our security checks and writes the results to a dated file in docs/compliance/evidence/. Policies: docs/compliance/s9-soc-2.md.
// It reads no .env values and no personal data: the repository and its workflow files are public.
// Run: npm run evidence:soc2. Exit code 1 when a required check fails. Records are never edited or dated back.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";

const REPO = "kaziakil/OBHASH";
const LIVE = "https://obhash.mahmudunnabikajal.com";
const DIR = "docs/compliance/evidence";

// High or critical advisories we looked at and accept for now. After `until` they fail the check again.
const ACCEPTED = {
  "GHSA-7589-6fvf-x4pw": { until: "2027-03-23", why: "Only in the Prisma command line tool, with our own config as input" },
  "GHSA-f763-mv98-7rv9": { until: "2027-03-23", why: "A MySQL driver. We use Postgres and never load it" },
};

const REQUIRED_HEADERS = [
  "Content-Security-Policy", "Strict-Transport-Security", "X-Frame-Options", "X-Content-Type-Options",
  "Referrer-Policy", "Permissions-Policy", "Cross-Origin-Opener-Policy",
];

const SECRETS = [
  /AKIA[0-9A-Z]{16}/, /AIza[\w-]{35}/, /-----BEGIN [A-Z ]*PRIVATE KEY/, /postgres(?:ql)?:\/\/[^\s:@/]+:[^\s@]+@(?!localhost|127\.)/,
  /vercel_blob_rw_\w{10}/, /\bgh[pousr]_[A-Za-z0-9]{30}/, /\bvck_[A-Za-z0-9]{20}/, /\bnpg_[A-Za-z0-9]{10}/,
];

const now = new Date();
const today = now.toISOString().slice(0, 10);
const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 1e8 }).trim();

const results = []; // [check, "pass" | "fail" | "not checked" | "info", detail]
const add = (name, result, detail = "") => { results.push([name, result, detail]); console.log(`${result.padEnd(12)} ${name}${detail ? `: ${detail}` : ""}`); };

function run(name, script) {
  const r = spawnSync("npm", ["run", "-s", script], { encoding: "utf8", maxBuffer: 1e8 });
  add(name, r.status === 0 ? "pass" : "fail", `npm run ${script}`);
  if (r.status !== 0) console.log(`${r.stdout}\n${r.stderr}`.slice(-4000)); // on screen only
}

function audit() {
  const name = "Known security problems in packages";
  // "npm run" hands down a personal "allow-scripts" setting, and "npm audit" then refuses to start.
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^npm_config_allow[_-]scripts$/i.test(k)));
  let report;
  try { report = JSON.parse(spawnSync("npm", ["audit", "--package-lock-only", "--json"], { encoding: "utf8", maxBuffer: 1e8, env }).stdout); } catch { /* below */ }
  if (!report?.metadata?.vulnerabilities) return add(name, "fail", "the audit service did not answer");
  const n = report.metadata.vulnerabilities;
  const serious = new Map();
  for (const v of Object.values(report.vulnerabilities)) for (const via of v.via) {
    if (typeof via === "object" && ["high", "critical"].includes(via.severity)) serious.set(via.url.split("/").pop(), via.severity);
  }
  const open = [...serious.keys()].filter((id) => !(ACCEPTED[id]?.until >= today));
  add(name, open.length ? "fail" : "pass",
    `${n.critical} critical, ${n.high} high, ${n.moderate} moderate, ${n.low} low packages. ${serious.size} serious advisories, ${serious.size - open.length} of them accepted${open.length ? `. Not accepted: ${open.join(", ")}` : ""}`);
}

async function headers() {
  const { default: config } = await import("../next.config.ts");
  const rules = await config.headers();
  const all = rules.find((r) => r.source === "/:path*")?.headers ?? [];
  const missing = REQUIRED_HEADERS.filter((h) => !all.some((x) => x.key === h && x.value));
  add("Security headers in the code", missing.length ? "fail" : "pass", missing.length ? `missing ${missing.join(", ")}` : `all ${REQUIRED_HEADERS.length}`);
  try {
    const live = await fetch(LIVE, { method: "HEAD", signal: AbortSignal.timeout(15_000) });
    const gone = REQUIRED_HEADERS.filter((h) => !live.headers.get(h));
    // Not a failure: the live site can be one release behind the code.
    add("Security headers on the live site", "info", `status ${live.status}, ${REQUIRED_HEADERS.length - gone.length} of ${REQUIRED_HEADERS.length}${gone.length ? `. Not live yet: ${gone.join(", ")}` : ""}`);
  } catch { add("Security headers on the live site", "not checked", "no answer"); }
}

async function secrets() {
  const files = git("ls-files", "--full-name", ":/").split("\n");
  const root = git("rev-parse", "--show-toplevel");
  const env = files.filter((f) => /(^|\/)\.env(\.|$)/.test(f) && !f.endsWith(".env.example"));
  let hits = env.length;
  for (const f of files) {
    if (/\.(png|jpe?g|webp|mp4|ico|woff2?|pdf)$/i.test(f)) continue;
    const text = await readFile(`${root}/${f}`, "utf8").catch(() => "");
    if (SECRETS.some((re) => re.test(text))) { hits++; console.log(`possible secret in ${f}`); }
  }
  add("No secrets in the code", hits ? "fail" : "pass", `${files.length} files looked at${hits ? `, ${hits} to check` : ""}`);
}

function branches() {
  for (const branch of ["main", "develop"]) {
    const r = spawnSync("gh", ["api", `repos/${REPO}/branches/${branch}`, "--jq", ".protected"], { encoding: "utf8", timeout: 30_000 });
    const answer = { true: "on", false: "off" }[r.stdout?.trim()];
    add(`Branch protection on ${branch}`, answer ? "info" : "not checked", answer ?? "GitHub did not answer");
  }
}

run("Type check", "check:types");
run("Lint", "lint");
run("Safety replies", "check:safety");
run("Private details filter", "check:private");
run("Question files", "check:questions");
run("Test answers stay on the server", "check:answers");
run("security.txt is not about to expire", "check:security-txt");
audit();
await headers();
await secrets();
branches();

const failed = results.filter(([, r]) => r === "fail").length;
const changed = git("status", "--porcelain", "--untracked-files=no") ? "yes" : "no";
const where = process.env.GITHUB_RUN_ID ? `GitHub Actions, run ${process.env.GITHUB_RUN_ID}` : "A developer's computer";
const stamp = now.toISOString().slice(0, 16).replace("T", "-").replace(":", "");
const file = `${DIR}/${stamp}.md`;
await mkdir(DIR, { recursive: true });
await writeFile(file, `# Security check record, ${now.toISOString().slice(0, 16).replace("T", " ")} UTC

Written by \`npm run evidence:soc2\`. Do not edit it. Rules: [s9-soc-2.md](../s9-soc-2.md).

| Fact | Value |
|---|---|
| Commit | \`${git("rev-parse", "HEAD")}\` |
| Uncommitted changes | ${changed} |
| Run on | ${where} |
| Node | ${process.version} |
| Result | ${failed ? `${failed} failed` : "All required checks passed"} |

| Check | Result | Detail |
|---|---|---|
${results.map((r) => `| ${r.join(" | ")} |`).join("\n")}
${Object.keys(ACCEPTED).length ? `
Accepted advisories:

| Advisory | Accepted until | Why |
|---|---|---|
${Object.entries(ACCEPTED).map(([id, a]) => `| ${id} | ${a.until} | ${a.why} |`).join("\n")}
` : ""}`);
console.log(`\n${file}`);
process.exitCode = failed ? 1 : 0;
