// Checks that test answers stay on the server: only the server code may import the file that holds them.
// Also checks the question counts written by hand on /docs. Run: npm run check:answers
import { readFile, readdir } from "node:fs/promises";

const ANSWERS = "store/data/assessments.json";
const ALLOWED = ["lib/assessment/server.ts"]; // has `import "server-only"`, so the build stops if a browser file imports it
const wrong = [];

for (const dir of ["app", "components", "lib", "store"]) {
  for (const f of await readdir(dir, { recursive: true })) {
    const path = `${dir}/${f}`;
    if (!/\.tsx?$/.test(f) || path.startsWith("lib/generated/")) continue;
    const code = await readFile(path, "utf8");
    if (/(from|import\(|require\()\s*["'][^"']*(data\/assessments\.json|data\/questions\/)/.test(code) && !ALLOWED.includes(path)) wrong.push(`${path} imports test answers`);
  }
}
for (const path of ALLOWED) if (!(await readFile(path, "utf8")).includes('import "server-only"')) wrong.push(`${path} is not marked server-only`);

const { forms } = JSON.parse(await readFile(ANSWERS, "utf8"));
const docs = await readFile("components/docs/docs-sections.tsx", "utf8");
const want = { items: Object.values(forms).flat().length, forms: Object.keys(forms).length };
for (const [k, n] of Object.entries(want)) if (!docs.includes(`  ${k}: ${n},`)) wrong.push(`/docs should say ${k}: ${n}`);

console.log(wrong.length ? wrong.join("\n") : "Test answers are only read on the server.");
process.exitCode = wrong.length ? 1 : 0;
