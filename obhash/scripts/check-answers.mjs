// Checks that test answers stay on the server: the app reads them from the database, and no app file may import the files that hold them.
// Also checks the question counts written by hand on /docs. Run: npm run check:answers
import { readFile, readdir } from "node:fs/promises";

const ANSWERS = "data/tests/junior-data-analyst.json";
const wrong = [];

for (const dir of ["app", "components", "lib", "store"]) {
  for (const f of await readdir(dir, { recursive: true })) {
    const path = `${dir}/${f}`;
    if (!/\.tsx?$/.test(f) || path.startsWith("lib/generated/")) continue;
    const code = await readFile(path, "utf8");
    if (/(from|import\(|require\()\s*["'][^"']*(data\/tests\/|data\/questions\/|data\/answer-check\/)/.test(code)) wrong.push(`${path} imports test answers`);
  }
}

const { forms } = JSON.parse(await readFile(ANSWERS, "utf8"));
const docs = await readFile("components/docs/docs-sections.tsx", "utf8");
const want = { items: Object.values(forms).flat().length, forms: Object.keys(forms).length };
for (const [k, n] of Object.entries(want)) if (!docs.includes(`  ${k}: ${n},`)) wrong.push(`/docs should say ${k}: ${n}`);

console.log(wrong.length ? wrong.join("\n") : "No app file imports test answers.");
process.exitCode = wrong.length ? 1 : 0;
