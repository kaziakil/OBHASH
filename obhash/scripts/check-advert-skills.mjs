// Checks skillsInText() in lib/skills/match.ts with short made-up advert lines. Run: npm run check:advert-skills
import { readFile } from "node:fs/promises";
import { buildSkillIndex, skillsInText } from "../lib/skills/match.ts";

// The same skill kinds as the import (lib/jobs/import.ts)
const { skills } = JSON.parse(await readFile("data/onet-skills.json", "utf8"));
const index = buildSkillIndex(skills.filter((s) => ["tested", "software", "knowledge"].includes(s.kind)).map((s) => ({ ...s, aliases: s.aliases ?? [] })));

// [text, the names to find (any name of the skill), tags]
const cases = [
  ["You know SQL, Excel and Microsoft Power BI.", ["SQL", "Excel", "Power BI"]],
  ["Power BI, power bi and PowerBI", ["Power BI"]],
  ["Experience with Python, Go, R and SQL", ["Python", "Go", "R", "SQL"]],
  ["Experience with R, Python or SQL", ["R", "Python", "SQL"]],
  ["Go to our site. R you ready? See plan C.", []],
  ["Go above and beyond\nPython", ["Python"]],
  ["We care about R&D, SQL and people", ["SQL"]],
  ["A backend role", ["Go"], ["go", "golang"]],
  ["You excel at teamwork and react to change", ["Teamwork"]],
  ["Excel in a fast team", []],
  ["Senior React developer", ["React"]],
  ["Experience in design and Figma", ["Design", "Figma"]],
  ["Experience in design. Figma helps", ["Figma"]],
  ["Skills in design systems", []],
  ["Adobe InDesign and Photoshop", ["InDesign", "Photoshop"]],
  ["C++, C# and C", ["C++", "C#", "C"]],
  ["Node.js, ASP.NET, PL/SQL", ["Node.js", "ASP.NET", "PL/SQL"]],
  ["A net salary and the rest of the office", []],
  ["We use .NET.", [".NET"]],
  ["Clear communication, good writing", []],
  ["Strong communication skills", ["Communication skills"]],
  ["Meet us on Zoom or Google", []],
  ["Microsoft. Excel", ["Excel"]],
  ["Canvas and Javanese", []],
  ["SQL-based reports, SQL again", ["SQL"]],
  ["", []],
];

const names = (list) => list.map((s) => s.name).sort().join(" | ");
const wrong = cases.flatMap(([text, want, tags]) => {
  const missing = want.filter((n) => !buildHas(n));
  if (missing.length) return [`not in the skill list: ${missing.join(", ")}`];
  const a = names([...new Set(want.map(buildHas))]);
  const b = names(skillsInText(index, text, tags));
  return a === b ? [] : [`${JSON.stringify(text)}\n   expected: ${a || "none"}\n   got:      ${b || "none"}`];
});
function buildHas(name) { return skillsInText(index, "", [name])[0]; }

console.log(wrong.length ? wrong.join("\n") : `All ${cases.length} advert texts handled as expected.`);
if (wrong.length) process.exitCode = 1;
