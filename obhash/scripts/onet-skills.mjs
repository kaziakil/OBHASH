// Makes data/onet-skills.json from the O*NET 31.1 database. Run again for a new O*NET release, then `npm run db:seed`.
// Usage: node scripts/onet-skills.mjs [folder with the downloaded O*NET JSON files]
// Keeps: practical work activities used in 3 or more occupations (all industries), software marked hot or in demand, and skills and knowledge with importance of 3.5 or more in some occupation.
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const VERSION = "31.1";
const BASE = "https://www.onetcenter.org/dl_files/database/db_31_1_json/";
const dir = process.argv[2];

async function rows(file) {
  if (dir) return JSON.parse(await readFile(join(dir, `${file}.json`), "utf8")).row;
  console.log(`Downloading ${file} (the O*NET server is slow)…`);
  const res = await fetch(`${BASE}${file}.json`, { signal: AbortSignal.timeout(600_000) });
  if (!res.ok) throw new Error(`${file}: HTTP ${res.status}`);
  return (await res.json()).row;
}

// O*NET skills that mean the same as one OBHASH already tests. They become other names for it, not new skills.
const SAME_AS = {
  "Structured query language SQL": "sql", "Microsoft Excel": "excel", "Python": "python-pandas", "pandas": "python-pandas",
  "Microsoft Power BI": "power-bi", "Tableau": "power-bi", "Critical Thinking": "critical-thinking",
  "Writing": "written-communication", "Active Listening": "empathy",
};
// Everyday names for the skills OBHASH tests.
const TESTED_ALIASES = {
  "sql": ["SQL"], "excel": ["Excel", "MS Excel", "Spreadsheets", "Spreadsheet"], "python-pandas": ["Python 3", "Python3"],
  "power-bi": ["Power BI", "PowerBI"], "data-visualization": ["Data visualisation"], "seo": ["SEO", "Search engine optimization"],
  "social-media": ["Social media", "Social media marketing"], "email-marketing": ["Email campaigns"],
  "written-communication": ["Technical writing"], "ticketing-tools": ["Help desk", "Helpdesk", "Zendesk", "Freshdesk"],
  "customer-communication": ["Customer service", "Customer support"], "business-communication": ["Communication", "Communication skills"],
  "statistics": ["Stats", "Statistical analysis"], "data-cleaning": ["Data cleansing"], "teamwork": ["Team work", "Collaboration"],
};
// Clearer names than O*NET's own.
const RENAME = {
  "Cascading style sheets CSS": "CSS", "Hypertext markup language HTML": "HTML", "Extensible markup language XML": "XML",
  "JavaScript Object Notation JSON": "JSON", "Amazon Elastic Compute Cloud EC2": "Amazon EC2", "Amazon Web Services AWS software": "Amazon Web Services (AWS)",
  "Amazon Web Services AWS CloudFormation": "AWS CloudFormation", "Amazon Web Services AWS SageMaker": "AWS SageMaker", "Oracle Java": "Java",
  "Google Angular": "Angular", "Google Android": "Android", "Apple iOS": "iOS", "Apple macOS": "macOS", "RESTful API": "REST APIs",
  "Rust programming language": "Rust", "IBM Terraform": "Terraform", "React Redux": "Redux", "Microsoft Playwright": "Playwright",
  "Microsoft Visual Basic for Applications VBA": "VBA", "Apache Subversion SVN": "Subversion (SVN)", "The MathWorks MATLAB": "MATLAB",
  "Content management systems CMS": "Content management systems (CMS)", "Unity Technologies Unity": "Unity", "Unreal Technology Unreal Engine": "Unreal Engine",
};
// Names people write that differ from O*NET's. Keys are O*NET names.
const ALIASES = {
  "React": ["React.js", "ReactJS"], "Vue.js": ["Vue", "VueJS", "Vue 3"], "Node.js": ["Node", "NodeJS"], "JavaScript": ["JS", "ES6", "Vanilla JS"],
  "TypeScript": ["TS"], "Cascading style sheets CSS": ["CSS3", "SCSS", "Sass"], "Hypertext markup language HTML": ["HTML5"],
  "Amazon Elastic Compute Cloud EC2": ["EC2", "AWS EC2"], "Amazon Web Services AWS software": ["AWS", "Amazon Web Services"],
  "Amazon DynamoDB": ["AWS DynamoDB"], "Oracle Java": ["Java"], "Google Angular": ["Angular", "AngularJS"], "PostgreSQL": ["Postgres"], "MongoDB": ["Mongo"],
  "RESTful API": ["REST", "REST API", "REST APIs", "RESTful APIs", "RESTful"], "Go": ["Golang"], "Kubernetes": ["K8s"], "jQuery": ["jQuery UI"],
  "Microsoft .NET Framework": [".NET", "dotnet", ".NET Core"], "C#": ["CSharp"], "React Redux": ["Redux", "Redux Toolkit"], "Shell script": ["Shell scripting", "Shell"],
  "Jenkins CI": ["Jenkins"], "IBM Terraform": ["Terraform"], "Ansible software": ["Ansible"], "Atlassian JIRA": ["Jira"], "Rust programming language": ["Rust"],
  "Microsoft Azure software": ["Azure"], "OpenAI ChatGPT": ["ChatGPT"], "HubSpot software": ["HubSpot"], "Google Looker Analytics": ["Looker"],
  "Google Workspace software": ["Google Workspace", "G Suite"], "Google Docs": ["Google Doc"], "Microsoft Office software": ["Microsoft Office", "MS Office", "Office 365", "Microsoft 365"],
  "Microsoft Word": ["MS Word"], "Microsoft PowerPoint": ["MS PowerPoint"], "Microsoft Access": ["MS Access"], "Microsoft SQL Server": ["MS SQL", "MSSQL"],
  "Adobe Creative Cloud software": ["Adobe Creative Suite"], "Adobe Photoshop": ["Photoshop"], "IBM SPSS Statistics": ["SPSS"], "StataCorp Stata": ["Stata"],
  "The MathWorks MATLAB": ["MATLAB"], "Spring Boot": ["SpringBoot"], "Transact-SQL": ["T-SQL"], "Git": ["Git version control"], "Trimble SketchUp Pro": ["SketchUp"],
  "Content management systems CMS": ["CMS"], "Unity Technologies Unity": ["Unity", "Unity3D"], "Unreal Technology Unreal Engine": ["Unreal Engine"], "Apache Subversion SVN": ["SVN"],
  "Customer and Personal Service": ["Customer care"], "Complex Problem Solving": ["Problem solving"], "Time Management": ["Time management skills"],
};
// "Adobe Illustrator" is also written "Illustrator". Not done for words that mean something else on their own.
const VENDOR = /^(Microsoft|Adobe|Apache|Autodesk|Atlassian|Amazon|Google|Oracle|IBM|Intuit|Apple|Dassault Systemes|ESRI|SAS|Red Hat) (.+)$/;
const TOO_GENERAL = new Set(["access", "ads", "analytics", "cloud", "cloud software", "database", "docs", "edge", "meet", "project", "software", "windows server", "teams", "analytics", "java", "audition", "chef", "xd", "maven", "word"]);

// The kind of job behind the first two digits of an O*NET occupation code.
const INDUSTRY = {
  11: "Management", 13: "Business and finance", 15: "IT and data", 17: "Engineering", 19: "Science", 21: "Social services", 23: "Legal",
  25: "Education", 27: "Arts and media", 29: "Healthcare", 31: "Healthcare support", 33: "Security and safety", 35: "Food and hospitality",
  37: "Cleaning and grounds", 39: "Personal care", 41: "Sales", 43: "Office", 45: "Farming and forestry", 47: "Construction",
  49: "Installation and repair", 51: "Production", 53: "Transport",
};

const slug = (s) => s.toLowerCase().replaceAll("c++", "cpp").replaceAll("c#", "csharp").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const tested = JSON.parse(await readFile("store/data/skills.json", "utf8"));
const out = new Map(tested.map((s) => [s.id, {
  id: s.id, name: s.name, kind: "tested", aliases: [...(TESTED_ALIASES[s.id] ?? [])], industry: null, onetId: null, onetName: null,
  taxonomyRef: s.taxonomyRef ?? null, escoLabel: s.escoLabel ?? null, occupations: 0,
}]));

const found = new Map(); // O*NET name -> { kind, onetId, codes }
const note = (name, kind, onetId, code) => {
  if (!found.has(name)) found.set(name, { kind, onetId, codes: new Set() });
  found.get(name).codes.add(code);
};
for (const r of await rows("software_skills")) {
  if (r.hot_technology === "Y" || r.in_demand === "Y") note(r.workplace_example, "software", r.element_id, r.onetsoc_code);
}
for (const [file, kind] of [["essential_skills", "essential"], ["transferable_skills", "transferable"], ["knowledge", "knowledge"]]) {
  for (const r of await rows(file)) {
    if (r.scale_id === "IM" && r.data_value >= 3.5 && r.recommend_suppress !== "Y") note(r.element_name, kind, r.element_id, r.onetsoc_code);
  }
}

for (const [onetName, { kind, onetId, codes }] of found) {
  const same = out.get(SAME_AS[onetName]);
  const plain = onetName.replace(/ software$/, "");
  const short = VENDOR.exec(plain)?.[2];
  const aliases = [onetName, plain, ...(short && !TOO_GENERAL.has(short.toLowerCase()) ? [short] : []), ...(ALIASES[onetName] ?? [])];
  if (same) {
    same.aliases.push(...aliases);
    same.onetId ??= onetId; same.onetName ??= onetName; same.occupations = Math.max(same.occupations, codes.size);
    continue;
  }
  const id = `${kind === "software" ? "sw" : "onet"}-${slug(onetName)}`;
  if (out.has(id)) throw new Error(`Two skills share the id ${id}`);
  out.set(id, { id, name: RENAME[onetName] ?? onetName, kind, aliases, industry: null, onetId, onetName, taxonomyRef: null, escoLabel: null, occupations: codes.size });
}
const work = new Map(); // activity id -> { name, codes }
for (const r of await rows("tasks_to_dwas")) {
  if (!work.has(r.dwa_element_id)) work.set(r.dwa_element_id, { name: r.dwa_element_name.replace(/\.$/, ""), codes: new Set() });
  work.get(r.dwa_element_id).codes.add(r.onetsoc_code);
}
for (const [onetId, { name, codes }] of work) {
  if (codes.size < 3) continue;
  const groups = {};
  for (const c of codes) { const g = c.slice(0, 2); groups[g] = (groups[g] ?? 0) + 1; }
  const [top, n] = Object.entries(groups).sort((a, b) => b[1] - a[1])[0];
  // No industry when the activity is spread over many kinds of job, e.g. "Supervise employees".
  out.set(`work-${slug(onetId)}`, {
    id: `work-${slug(onetId)}`, name, kind: "work", aliases: [], industry: n / codes.size >= 0.4 ? (INDUSTRY[top] ?? null) : null,
    onetId, onetName: name, taxonomyRef: null, escoLabel: null, occupations: codes.size,
  });
}
for (const n of [...Object.keys(SAME_AS), ...Object.keys(RENAME), ...Object.keys(ALIASES)]) {
  if (!found.has(n)) console.warn(`Not in this O*NET release: ${n}`);
}

const skills = [...out.values()].map((s) => ({ ...s, aliases: [...new Set(s.aliases)].filter((a) => a !== s.name) }));
if (skills.length < 2000) throw new Error(`Only ${skills.length} skills: the O*NET files look incomplete.`);
await writeFile("data/onet-skills.json", JSON.stringify({
  source: `O*NET ${VERSION} Database, U.S. Department of Labor, Employment and Training Administration. CC BY 4.0. Modified by OBHASH.`, version: VERSION, skills,
}).replaceAll('},{"id"', '},\n{"id"') + "\n");
console.log(`${skills.length} skills written to data/onet-skills.json`);
