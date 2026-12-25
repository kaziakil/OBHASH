// Checks lib/cv/summary-check.ts with made-up CV summaries, without AI. Run: npm run check:cv-summary
import { readFile } from "node:fs/promises";
import { entryKeys } from "../lib/cv/entry-keys.ts";
import { milder, openingLine, plainSummary, skillNames, summaryProblem, tickedOf, tidy, wholeWords } from "../lib/cv/summary-check.ts";

const { skills } = JSON.parse(await readFile("data/onet-skills.json", "utf8"));
const names = skillNames(skills);

const full = {
  role: "Junior Data Analyst",
  jobs: [{ title: "Sales Assistant", years: "2021 – 2023" }],
  education: ["BSc in Statistics"],
  skills: [{ name: "SQL", score: 80 }, { name: "Microsoft Excel" }, { name: "Teamwork" }, { name: "C#" }],
  projects: [{ title: "Monthly sales dashboard", summary: "I cleaned 1,200 rows and made three charts." }],
};
const start = { role: "Junior Data Analyst", jobs: [], education: ["Higher secondary"], skills: [{ name: "Microsoft Excel" }], projects: [] };

// [facts, reply, the problem or null]
const cases = [
  [full, "Aspiring Junior Data Analyst with skills in SQL and Excel. Worked as a Sales Assistant from 2021 to 2023 and holds a BSc in Statistics.", null],
  [full, "Aspiring data analyst who scored 80% in an OBHASH test of SQL. Cleaned 1,200 rows and made 3 charts for a monthly sales dashboard.", null],
  [full, "Statistics graduate with a bachelor's degree, skills in SQL and spreadsheets, and one of the projects was a sales dashboard.", null],
  [full, "Data analyst with skills in SQL and C#, keen to go further and get access to real data.", null],
  [start, "Aspiring Junior Data Analyst with skills in Excel, ready to learn on the job.", null],
  // Made-up skills
  [full, "Aspiring Junior Data Analyst with skills in SQL, Excel and Tableau.", "skill"],
  [full, "Aspiring Junior Data Analyst with skills in SQL and Python 3.", "skill"],
  [full, "Aspiring Junior Data Analyst with skills in SQL and Python.", "skill"],
  [full, "Aspiring Junior Data Analyst who uses Microsoft SQL Server at work.", "skill"],
  [full, "Aspiring Junior Data Analyst with strong communication skills and SQL.", "skill"],
  [start, "Aspiring Junior Data Analyst who writes R, Go and SQL.", "skill"],
  // Made-up numbers
  [full, "Aspiring Junior Data Analyst with 5 years of work in sales and SQL.", "number"],
  [full, "Aspiring Junior Data Analyst with five years of work in sales and SQL.", "number"],
  [full, "Sales Assistant with twenty-five projects in SQL and Excel.", "number"],
  [full, "Sales Assistant who made reports 30 percent faster with SQL.", "number"],
  [full, "Sales Assistant who cleaned 1,200% more rows with SQL.", "number"],
  [full, "Sales Assistant with a decade of SQL and Excel.", "number"],
  [full, "Sales Assistant who made dozens of charts in Excel.", "number"],
  [full, "Sales Assistant with ৫ projects in SQL and Excel.", "number"],
  // Claims
  [full, "Expert in SQL and Excel, aiming for a Junior Data Analyst role.", "claim"],
  [full, "Junior Data Analyst with verified skills in SQL and Excel.", "claim"],
  [full, "Certified Junior Data Analyst with skills in SQL and Excel.", "claim"],
  [full, "Sales Assistant with a master's degree and skills in SQL.", "claim"],
  [start, "Recent graduate with skills in Excel, aiming to be a Junior Data Analyst.", "claim"],
  [start, "Aspiring Junior Data Analyst with work experience in Excel.", "claim"],
  // The job they want is not one they have
  [full, "Junior Data Analyst with a BSc in Statistics and skills in SQL.", "claim"],
  [full, "Skilled in SQL and Excel. Works as a Junior Data Analyst.", "claim"],
  [full, "Skilled in SQL. Seeking a Junior Data Analyst role.", null],
  [{ ...full, jobs: [{ title: "Junior Data Analyst", years: "2024" }] }, "Junior Data Analyst with a BSc in Statistics and skills in SQL.", null],
  // Shape
  [full, "", "shape"], [full, "SQL and Excel.", "shape"],
  [full, "My name is [name] and I have skills in SQL.", "shape"],
  [full, "Skills in SQL and Excel.\n- Sales Assistant\n- Statistics", "shape"],
  [full, "Skills in SQL and Excel, see https://example.com for more.", "shape"],
  [full, "Here is your summary: skills in SQL and Excel.", "shape"],
  [full, "Aspiring Junior Data Analyst with skills in SQL and", "shape"], // cut off
  [full, `${"Skills in SQL and Excel ".repeat(17)}.`, "shape"],
];
const wrong = cases.flatMap(([facts, reply, want]) => {
  const got = summaryProblem(tidy(reply), facts, names);
  return got === want ? [] : [`${JSON.stringify(reply.slice(0, 140))}\n  expected ${want}, got ${got}`];
});

// What code writes must pass the same checks.
const nothing = { role: null, jobs: [], education: [], skills: [], projects: [] };
for (const f of [full, start, { ...full, role: null }, { ...start, role: "Sales Assistant" }]) for (const tone of ["plain", "confident"]) {
  const text = plainSummary(f, tone);
  const problem = summaryProblem(text, f, names);
  if (problem) wrong.push(`Written without AI, but has a problem (${problem}): ${text}`);
}
if (openingLine(nothing) !== "") wrong.push("Nothing to say must give an empty text");
if (openingLine({ ...full, role: "sales assistant" }).startsWith("Aspiring")) wrong.push("A role the learner has worked in is not aspiring");

// An unticked education level is not in the facts, so the text written by code must not name it.
const noLevel = plainSummary({ ...start, education: [] }, "plain");
if (/education|higher secondary/i.test(noLevel) || !/Education: Higher secondary\./.test(plainSummary(start, "plain"))) wrong.push(`Education level not as ticked: ${noLevel}`);

const mild = milder("Proficient in SQL. A person experienced with Excel. Expert in SQL.");
if (mild !== "Skilled in SQL. A person skilled in Excel. Expert in SQL.") wrong.push(`Not milder as expected: ${mild}`);

// A job text that an older reader cut at 200 characters ends at a whole word. Everything else stays as it is.
const cutAt = (end) => "x ".repeat(100).slice(0, 200 - end.length) + end;
const texts = [
  [cutAt(" sites with Next.j"), / sites with…$/], [cutAt(" servers, operati"), / servers…$/], [cutAt(" whole words "), / whole words…$/],
  ["y".repeat(200), /^y{200}…$/],
  ...[cutAt(" and it ended."), cutAt(" (all of it.)"), cutAt(" কাজ শেষ।"), "Short text without an end mark", "", "z ".repeat(120)].map((t) => [t, t]),
];
for (const [text, want] of texts) {
  const got = wholeWords(text);
  if (typeof want === "string" ? got !== want : !want.test(got)) wrong.push(`Job text ends in ${JSON.stringify(got.slice(-30))}, expected ${want}`);
}

// Ticks: none sent means all, an empty list means nothing.
for (const [at, want] of [[undefined, "a,b,c"], [[], ""], [[2, 0], "a,c"]]) {
  const got = tickedOf(["a", "b", "c"], at).join();
  if (got !== want) wrong.push(`Ticks ${JSON.stringify(at)}: expected "${want}", got "${got}"`);
}

// A tick or a corrected text stays with its entry when another one is removed or moved. The same entry twice has two keys.
const [a, b] = [{ title: "Cashier", company: "A" }, { title: "Cashier", company: "B" }];
const before = entryKeys("job", [a, b, b]), after = entryKeys("job", [b, b]);
if (new Set(before).size !== 3 || after.join() !== before.slice(1).join()) wrong.push("Keys do not follow the entries");
if (entryKeys("edu", [a])[0] === before[0]) wrong.push("Two lists share a key");

console.log(wrong.length ? wrong.join("\n") : `All ${cases.length} replies handled as expected.`);
process.exitCode = wrong.length ? 1 : 0;
