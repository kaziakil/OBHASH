// Makes data/onet-roles.json: every O*NET role with the skills we test (5 to 8) and its most important tasks.
// Questions are written from this list, see docs/content/question-writing.md. Skill ids come from data/onet-skills.json.
// Usage: node scripts/onet-roles.mjs <folder with the downloaded O*NET JSON files>
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const dir = process.argv[2];
if (!dir) throw new Error("Give the folder with the O*NET JSON files.");
const rows = async (file) => JSON.parse(await readFile(join(dir, `${file}.json`), "utf8")).row;

// Roles with our own id, title and hand-picked skills. O*NET lists 30 in-demand tools for developers, too many to test.
const OWN = {
  "15-2051.01": { id: "junior-data-analyst", title: "Junior Data Analyst", skills: ["sql", "excel", "data-cleaning", "data-visualization", "power-bi", "statistics", "python-pandas", "critical-thinking"] },
  "13-1161.00": { id: "digital-marketing-associate", title: "Digital Marketing Associate", skills: ["social-media", "content-marketing", "campaign-analytics", "seo", "email-marketing", "written-communication", "data-visualization", "excel"] },
  "43-4051.00": { id: "customer-support-specialist", title: "Customer Support Specialist", skills: ["customer-communication", "empathy", "ticketing-tools", "written-communication", "conflict-resolution", "product-knowledge", "teamwork", "business-communication"] },
  "15-1252.00": { id: "software-engineer", title: "Software Engineer", skills: ["python-pandas", "sql", "sw-javascript", "sw-git", "sw-restful-api", "onet-programming", "onet-systems-analysis", "critical-thinking"] },
  "15-2051.00": { id: "data-scientist", title: "Data Scientist", skills: ["python-pandas", "sql", "statistics", "data-cleaning", "data-visualization", "onet-mathematics", "sw-scikit-learn", "critical-thinking"] },
};
// Tools nearly every office job lists, and knowledge too broad to test.
const SKIP = new Set(["sw-microsoft-office-software", "sw-microsoft-outlook", "sw-microsoft-word", "sw-microsoft-windows", "onet-english-language"]);

const { source, version, skills } = JSON.parse(await readFile("data/onet-skills.json", "utf8"));
const byId = new Map(skills.map((s) => [s.id, s]));
const byName = new Map(skills.flatMap((s) => [...s.aliases.map((a) => [a, s]), [s.name, s]]));
for (const s of skills) if (s.onetName) byName.set(s.onetName, s);
const byActivity = new Map(skills.filter((s) => s.kind === "work").map((s) => [s.onetId, s]));

const group = (list) => {
  const m = new Map();
  for (const r of list) m.set(r.onetsoc_code, [...(m.get(r.onetsoc_code) ?? []), r]);
  return m;
};
const tools = (await rows("software_skills")).filter((r) => r.in_demand === "Y");
const usedBy = new Map(); // tool + job family -> how many occupations in that family want it
for (const r of tools) { const k = r.onetsoc_code.slice(0, 2) + r.workplace_example; usedBy.set(k, (usedBy.get(k) ?? 0) + 1); }
const toolsOf = group(tools);
const rated = async (file) => (await rows(file)).filter((r) => r.scale_id === "IM" && r.data_value >= 3.5 && r.recommend_suppress !== "Y");
const knowledgeOf = group(await rated("knowledge"));
const abilityOf = group([...(await rated("transferable_skills")), ...(await rated("essential_skills"))]);
const importance = new Map((await rows("task_ratings")).filter((r) => r.scale_id === "IM").map((r) => [`${r.onetsoc_code} ${r.task_id}`, r.data_value]));
const tasksOf = group(await rows("task_statements"));
const activitiesOf = group(await rows("tasks_to_dwas"));
const titlesOf = group(await rows("job_titles"));
const reportedOf = group(await rows("sample_of_reported_titles"));

const roles = [], left = [];
for (const o of await rows("occupation_data")) {
  const code = o.onetsoc_code;
  const own = OWN[code];
  const rank = (t) => (t.task_type === "Core" ? 10 : 0) + (importance.get(`${code} ${t.task_id}`) ?? 0);
  const tasks = [...(tasksOf.get(code) ?? [])].sort((a, b) => rank(b) - rank(a));
  const order = new Map(tasks.map((t, i) => [t.task_id, i]));
  const unique = (list) => [...new Map(list.filter((s) => s && !SKIP.has(s.id)).map((s) => [s.id, s])).values()];
  const top = (map) => unique([...(map.get(code) ?? [])].sort((a, b) => b.data_value - a.data_value).map((r) => byName.get(r.element_name)));
  const software = unique([...(toolsOf.get(code) ?? [])]
    .sort((a, b) => usedBy.get(code.slice(0, 2) + b.workplace_example) - usedBy.get(code.slice(0, 2) + a.workplace_example))
    .map((r) => byName.get(r.workplace_example)));
  const work = unique([...(activitiesOf.get(code) ?? [])].sort((a, b) => (order.get(a.task_id) ?? 99) - (order.get(b.task_id) ?? 99)).map((r) => byActivity.get(r.dwa_element_id)));
  const knowledge = top(knowledgeOf), ability = top(abilityOf);

  // A mix first, so a role is not tested on tools alone; then fill up to 8, practical job skills first.
  const picked = own?.skills
    ? own.skills.map((id) => byId.get(id) ?? (() => { throw new Error(`${own.id}: unknown skill ${id}`); })())
    : unique([...work.slice(0, 3), ...software.slice(0, 2), ...knowledge.slice(0, 2), ...ability.slice(0, 1), ...work.slice(3), ...knowledge.slice(2), ...software.slice(2), ...ability.slice(1)])
      .filter((s, i, all) => !all.slice(0, i).some((t) => s.name.startsWith(t.name) || t.name.startsWith(s.name))).slice(0, 8);
  const usesPandas = (toolsOf.get(code) ?? []).some((r) => r.workplace_example === "pandas");
  const label = (s) => (s.id === "python-pandas" && !usesPandas && own?.id !== "junior-data-analyst" ? "Python" : s.name);
  const reported = (reportedOf.get(code) ?? []).map((r) => r.reported_job_title ?? r.job_title);
  const titles = [...new Set([...reported, ...(titlesOf.get(code) ?? []).map((r) => r.job_title)])].filter((t) => t && t !== o.title);
  if (picked.length < 5 || tasks.length < 3) { left.push(`${code} ${o.title}`); continue; }
  roles.push({
    id: own?.id ?? `onet-${code.replace(".", "-")}`, title: own?.title ?? o.title, onetId: code, onetTitle: o.title, description: o.description,
    otherTitles: titles, skills: picked.map((s) => ({ id: s.id, name: label(s) })), tasks: tasks.slice(0, 10).map((t) => t.task),
  });
}
for (const code of Object.keys(OWN)) if (!roles.some((r) => r.onetId === code)) throw new Error(`Missing role ${code}`);
roles.sort((a, b) => Number(b.onetId in OWN) - Number(a.onetId in OWN) || a.onetId.localeCompare(b.onetId));
await writeFile("data/onet-roles.json", JSON.stringify({ source, version, roles }).replaceAll('},{"id":"onet-1', '},\n{"id":"onet-1').replace(/\},\{"id":"([^"]+)","title"/g, '},\n{"id":"$1","title"') + "\n");
console.log(`${roles.length} roles written; ${left.length} left out (too little data)`);
