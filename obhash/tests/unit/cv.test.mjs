// CVs: consent and its proof, file owner, CV sections, name removal, and the checks on an AI summary.
import { load, stub } from "../helpers/unit.mjs";
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

const fake = globalThis.cvFake = { jar: new Map(), consent: null };
stub("next/headers", `export const cookies = async () => ({
  get: (n) => (cvFake.jar.has(n) ? { value: cvFake.jar.get(n).value } : undefined),
  set: (n, value, options) => { cvFake.jar.set(n, { value, options }); },
});`);
stub("@/lib/profile/server", "export const savedCvConsent = async () => { if (cvFake.consent instanceof Error) throw cvFake.consent; return cvFake.consent; };");

const consent = await load("lib/cv/consent.ts");
const proof = await load("lib/cv/consent-proof.ts");
const { requireCvConsent } = await load("lib/cv/require-consent.ts");
const { cvFolder, ownsCvPath } = await load("lib/cv/file-owner.ts");
const { signedOutLimit } = await load("lib/cv/signed-out-limit.ts");
const { correctHistory, sections, withLines } = await load("lib/cv/sections.ts");
const { withoutName } = await load("lib/cv/without-name.ts");
const { cvForAi } = await load("lib/ai/clean-text.ts");
const { entryKeys } = await load("lib/cv/entry-keys.ts");
const check = await load("lib/cv/summary-check.ts");

const VERSION = consent.CV_CONSENT_VERSION, DAY = 86_400_000;
beforeEach(() => {
  fake.jar.clear();
  fake.consent = null;
  process.env.NEON_AUTH_COOKIE_SECRET = "test-secret";
  delete process.env.DATABASE_URL;
});

/* ---------- Consent ---------- */

test("the current and the first consent wording both count", () => {
  assert.ok(consent.CV_CONSENT_ACCEPTED.includes(VERSION));
  assert.ok(consent.CV_CONSENT_ACCEPTED.includes(consent.CV_CONSENT_FIRST));
});

test("the consent wording says what is read, who reads it and that it can be taken back", () => {
  assert.match(consent.CV_CONSENT_LABEL, /^I agree/);
  for (const part of [/AI company/, /remove your name/, /take this back/]) assert.match(consent.CV_CONSENT_NOTE, part);
  assert.match(consent.CV_KEEP_NOTE, /^Optional/, "keeping the file is a separate choice");
});

test("withdrawing consent drops CV quotes and keeps the skills and the learner's own evidence", () => {
  const skills = [{ skillId: "a", evidence: "Built SQL reports" }, { skillId: "b", evidence: "Added by you" }, { skillId: "c", evidence: "Told the assistant" }];
  assert.deepEqual(consent.withoutCvQuotes(skills).map((s) => s.evidence), ["Added by you", "Added by you", "Told the assistant"]);
  assert.equal(skills[0].evidence, "Built SQL reports", "the list that was passed in is not changed");
});

test("a consent proof is read back only for the person who gave it", async () => {
  await proof.keepConsentProof("nadia", VERSION);
  assert.equal((await proof.readConsentProof("nadia")).version, VERSION);
  assert.equal(await proof.readConsentProof("karim"), null);
  const [{ options }] = fake.jar.values();
  assert.ok(options.httpOnly && options.secure);
  await proof.dropConsentProof();
  assert.equal(await proof.readConsentProof("nadia"), null);
});

test("a changed, unsigned or unknown consent proof is refused", async () => {
  await proof.keepConsentProof("nadia", VERSION);
  const [name, cookie] = [...fake.jar][0];
  const [version, at, signature] = cookie.value.split(".");
  for (const value of [`${version}.${Number(at) + 1}.${signature}`, `${consent.CV_CONSENT_FIRST}.${at}.${signature}`, `${version}.${at}`, `${version}.${at}.x`, `${version}.soon.${signature}`, "", "..."]) {
    fake.jar.set(name, { value });
    assert.equal(await proof.readConsentProof("nadia"), null, value);
  }
  await proof.keepConsentProof("nadia", "1999-01-01");
  assert.equal(await proof.readConsentProof("nadia"), null, "a wording we never had");
});

test("a consent proof ends after a day", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-01-01T00:00:00Z") });
  await proof.keepConsentProof("nadia", VERSION);
  t.mock.timers.setTime(Date.parse("2026-01-01T00:00:00Z") + DAY - 1);
  assert.ok(await proof.readConsentProof("nadia"));
  t.mock.timers.setTime(Date.parse("2026-01-01T00:00:00Z") + DAY);
  assert.equal(await proof.readConsentProof("nadia"), null);
});

test("without a secret no proof is made or trusted", async () => {
  await proof.keepConsentProof("nadia", VERSION);
  delete process.env.NEON_AUTH_COOKIE_SECRET;
  assert.equal(await proof.readConsentProof("nadia"), null);
  await assert.rejects(proof.keepConsentProof("nadia", VERSION));
  await assert.rejects(proof.keepFileProof("nadia", "cvs/a/cv.pdf", "v"));
});

test("the choice to keep a file counts only for that file and person", async () => {
  await proof.keepFileProof("nadia", "cvs/a/cv-1.pdf", consent.CV_KEEP_VERSION);
  assert.equal((await proof.readFileProof("nadia", "cvs/a/cv-1.pdf")).version, consent.CV_KEEP_VERSION);
  assert.equal(await proof.readFileProof("nadia", "cvs/a/cv-2.pdf"), null);
  assert.equal(await proof.readFileProof("karim", "cvs/a/cv-1.pdf"), null);
  assert.equal(await proof.readConsentProof("nadia"), null, "it is not a consent to read the CV");
  await proof.dropFileProof();
  assert.equal(await proof.readFileProof("nadia", "cvs/a/cv-1.pdf"), null);
});

test("a saved profile decides about consent alone, and the cookie only before there is one", async (t) => {
  t.mock.method(console, "error", () => {});
  assert.equal((await requireCvConsent("nadia")).status, 403);
  await proof.keepConsentProof("nadia", VERSION);
  assert.equal(await requireCvConsent("nadia"), null);
  process.env.DATABASE_URL = "test";
  assert.equal(await requireCvConsent("nadia"), null, "no saved profile yet");
  fake.consent = false;
  assert.equal((await requireCvConsent("nadia")).status, 403, "withdrawn on another device");
  fake.jar.clear();
  fake.consent = true;
  assert.equal(await requireCvConsent("nadia"), null);
  fake.consent = new Error("down");
  assert.equal((await requireCvConsent("nadia")).status, 503);
});

/* ---------- Files and limits ---------- */

test("a CV folder is steady, different for each account and does not show the user id", () => {
  assert.equal(cvFolder("nadia"), cvFolder("nadia"));
  assert.notEqual(cvFolder("nadia"), cvFolder("karim"));
  assert.match(cvFolder("nadia"), /^cvs\/[0-9a-f]{40}\/$/);
});

test("a CV belongs to its own account's folder or to the profile it is saved on", () => {
  const mine = `${cvFolder("nadia")}cv-1.pdf`, old = "cvs/browser-id/cv-1.pdf";
  assert.ok(ownsCvPath("nadia", mine, null));
  assert.ok(ownsCvPath("nadia", old, old));
  assert.ok(!ownsCvPath("karim", mine, null));
  assert.ok(!ownsCvPath("nadia", old, null));
  assert.ok(!ownsCvPath("nadia", `x/${mine}`, null));
  assert.ok(!ownsCvPath("nadia", cvFolder("nadia").slice(0, -1), null), "the folder's slash is part of the check");
});

test("signed-out CV requests are limited for each address, signed-in ones are not", () => {
  const from = (ip, cookie) => new Request("http://localhost/api/cv", { headers: { "x-forwarded-for": `${ip}, 10.0.0.1`, ...(cookie && { cookie }) } });
  for (let i = 0; i < 30; i++) assert.equal(signedOutLimit(from("1.1.1.1")), false);
  assert.equal(signedOutLimit(from("1.1.1.1")), true);
  assert.equal(signedOutLimit(from("2.2.2.2")), false);
  assert.equal(signedOutLimit(from("1.1.1.1", "__Secure-neon-auth.session_token=x")), false);
});

/* ---------- Sections ---------- */

const CV = "Nadia Rahman\nExperience\nSales Assistant, City Shop, 2021 - 2023\nEducation\nDiploma in Commerce, City College, 2020\nProjects:\nLibrary app";
const job = (title, company, more = {}) => ({ title, company, start: "", end: "", summary: "", ...more });
const history = (experience, text = CV, education = []) => correctHistory({ experience, education }, text);

test("a CV is split by its headings, and text before the first one is other", () => {
  assert.deepEqual(sections(CV), { other: "Nadia Rahman", work: "Sales Assistant, City Shop, 2021 - 2023", education: "Diploma in Commerce, City College, 2020", projects: "Library app" });
  assert.deepEqual(sections(""), { work: "", education: "", projects: "", other: "" });
});

test("headings inside one long line are found, ordinary words are not", () => {
  const one = sections("Good with people. Work experience: Clerk at City Shop. Education: BSc in Statistics; Projects: Library app");
  assert.match(one.work, /^Clerk at City Shop/);
  assert.match(one.education, /^BSc in Statistics/);
  assert.equal(one.projects, "Library app");
  for (const text of ["I like it. education: is good", "Experience in sales and projects", "My Education: none"]) assert.equal(withLines(text), text);
  assert.equal(sections("Experience in sales").work, "", "a sentence that starts with the word is no heading");
});

test("made-up jobs, projects and repeated jobs are taken out of the work history", () => {
  const real = job("Sales Assistant", "City Shop");
  assert.deepEqual(history([real, { ...real }, job("Astronaut", "NASA"), job("Library app", ""), job("Project: Library app", ""), job("Library App Developer", "Library app")]).experience, [real]);
});

test("a job keeps its text only up to the next part of the CV", () => {
  const { experience: [got] } = history([job("Sales Assistant", "City Shop", { summary: "Sold phones.\nEducation: Diploma in Commerce" })]);
  assert.equal(got.summary, "Sold phones.");
});

test("missing education is read from its heading, and education that is there stays", () => {
  assert.deepEqual(history([]).education, [{ degree: "Diploma in Commerce", school: "City College", year: "2020" }]);
  const own = [{ degree: "BSc", school: "X", year: "" }];
  assert.deepEqual(history([], CV, own).education, own);
  assert.deepEqual(history([], "Education\nI like to learn").education, [], "no degree, so nothing is made up");
});

/* ---------- Names ---------- */

test("a full name is removed however it is spaced or capitalised", () => {
  for (const text of ["Md. Rahim Uddin", "md rahim uddin", "MD.  RAHIM-UDDIN", "Md_Rahim\nUddin"]) assert.equal(withoutName(`CV of ${text}, clerk`, "Md. Rahim Uddin"), "CV of [name], clerk", text);
  assert.equal(withoutName("আমি নাদিয়া রহমান।", "নাদিয়া রহমান"), "আমি [name]।");
});

test("single words, longer words and special characters in a name are safe", () => {
  assert.equal(withoutName("Will works", "Will"), "Will works");
  assert.equal(withoutName("Ann Leeds and JoAnn Lee", "Ann Lee"), "Ann Leeds and JoAnn Lee");
  assert.equal(withoutName("A(b C* here", "A(b C*"), "[name] here");
  assert.equal(withoutName("text", ""), "text");
});

test("part of the name on a short line near the top of a CV goes too", () => {
  const got = cvForAi("Curriculum\nNADIA\n\nClerk\nDhaka\nNadia\nNadia Rahman", ["Nadia Rahman"]).split("\n");
  assert.deepEqual(got, ["Curriculum", "[name]", "", "Clerk", "Dhaka", "Nadia", "[name]"]);
  assert.equal(cvForAi("Nadia sells phones in Dhaka", ["Nadia Rahman"]), "Nadia sells phones in Dhaka");
});

/* ---------- Summary ---------- */

const names = check.skillNames([
  { id: "sql", name: "SQL" }, { id: "excel", name: "Microsoft Excel", aliases: ["Excel"] }, { id: "python", name: "Python" },
  { id: "sql-server", name: "Microsoft SQL Server", aliases: ["SQL Server"] }, { id: "go", name: "Go" }, { id: "c", name: "C#" },
]);
const full = {
  role: "Junior Data Analyst", jobs: [{ title: "Sales Assistant", years: "2021 – 2023" }], education: ["BSc in Statistics"],
  skills: [{ name: "Microsoft Excel" }, { name: "SQL", score: 80 }], projects: [{ title: "Sales dashboard", summary: "I cleaned 1,200 rows and made three charts." }],
};
const start = { role: "Junior Data Analyst", jobs: [], education: ["Higher secondary"], skills: [{ name: "Microsoft Excel" }], projects: [] };
const problems = (cases) => { for (const [facts, reply, want] of cases) assert.equal(check.summaryProblem(reply, facts, names), want, reply); };

test("a summary that keeps to the saved facts passes", () => problems([
  [full, "Aspiring Junior Data Analyst with skills in SQL and Excel. Worked as a Sales Assistant from 2021 to 2023.", null],
  [full, "Aspiring data analyst who scored 80 percent in SQL, cleaned 1200 rows and made 3 charts.", null],
  [full, "Data analyst with skills in SQL, keen to go further with real data.", null],
  [{ ...full, jobs: [{ title: "Junior Data Analyst", years: "" }] }, "Junior Data Analyst with skills in SQL and Excel.", null],
]));

test("a summary with a skill the learner does not have is refused", () => problems([
  [full, "Aspiring Junior Data Analyst with skills in SQL and Python.", "skill"],
  [full, "Aspiring Junior Data Analyst with skills in SQL Server and Excel.", "skill"],
  [start, "Aspiring Junior Data Analyst with skills in Excel and Go.", "skill"],
]));

test("a summary with a number that is not in the facts is refused", () => problems([
  [full, "Sales Assistant with twenty-five charts in SQL and Excel.", "number"],
  [full, "Sales Assistant who cleaned 1,200% more rows with SQL.", "number"],
  [full, "Sales Assistant with ৫ projects in SQL and Excel.", "number"],
  [full, "Sales Assistant who made dozens of charts in Excel.", "number"],
]));

test("a summary that claims more than the facts is refused", () => problems([
  [full, "Expert in SQL and Excel, aiming for a data role.", "claim"],
  [full, "Sales Assistant with verified skills in SQL and Excel.", "claim"],
  [full, "Sales Assistant with a master's degree and skills in SQL.", "claim"],
  [full, "Junior Data Analyst with skills in SQL and Excel.", "claim"],
  [start, "Recent graduate with skills in Excel, ready to learn.", "claim"],
  [start, "Aspiring Junior Data Analyst with work experience in Excel.", "claim"],
]));

test("a summary in the wrong shape is refused", () => problems([
  [full, "", "shape"], [full, "SQL and Excel.", "shape"], [full, "Skills in SQL and Excel and", "shape"],
  [full, "My name is [name] and I know SQL.", "shape"], [full, "Skills in SQL.\n- Sales Assistant for a shop.", "shape"],
  [full, "Skills in SQL and Excel, see example.com for more.", "shape"], [full, "Here is your summary: skills in SQL and Excel.", "shape"],
  [full, `${"word ".repeat(81).trim()}.`, "shape"],
]));

test("a summary written by code passes its own checks and shows the tested skill first", () => {
  for (const f of [full, start, { ...full, role: null }]) for (const tone of ["plain", "confident"]) assert.equal(check.summaryProblem(check.plainSummary(f, tone), f, names), null, tone);
  assert.equal(check.openingLine(full), "Aspiring Junior Data Analyst with skills in SQL and Microsoft Excel.");
  assert.match(check.plainSummary(full, "confident"), /Scored 80% for SQL in an OBHASH test\.$/);
  assert.doesNotMatch(check.plainSummary(full, "plain"), /Scored/);
});

test("a role the learner has worked in is not aspiring, and no facts give no text", () => {
  assert.equal(check.openingLine({ ...start, role: "sales assistant", jobs: full.jobs, skills: [] }), "sales assistant.");
  assert.equal(check.plainSummary({ role: null, jobs: [], education: [], skills: [], projects: [] }, "confident"), "");
});

test("a target role alone is not a fact", () => {
  assert.equal(check.hasFacts({ ...start, education: [], skills: [] }), false);
  assert.equal(check.hasFacts(start), true);
});

test("a reply is tidied and strong words are made milder", () => {
  assert.equal(check.tidy('  "Skills  in SQL."  '), "Skills in SQL.");
  assert.equal(check.milder("Highly proficient in SQL and experienced with Excel."), "Skilled in SQL and skilled in Excel.");
});

test("years are joined, and missing or equal ones are not repeated", () => {
  for (const [from, to, want] of [["2021", " 2023 ", "2021 – 2023"], ["2021", "2021", "2021"], ["", "2023", "2023"], ["", "", ""]]) assert.equal(check.yearsText(from, to), want);
});

test("only ticked entries are used, and all of them when an old page sends no ticks", () => {
  assert.deepEqual(check.tickedOf(["a", "b", "c"], [2, 0, 9]), ["a", "c"]);
  assert.deepEqual(check.tickedOf(["a", "b"], []), []);
  assert.deepEqual(check.tickedOf(["a", "b"]), ["a", "b"]);
});

test("a job text cut at the limit ends at a whole word", () => {
  const cut = (end) => "x ".repeat(100).slice(0, 200 - end.length) + end;
  assert.match(check.wholeWords(cut(" servers, operati")), / servers…$/);
  for (const whole of [cut(" it ended."), cut(" কাজ শেষ।"), "Short text without an end", ""]) assert.equal(check.wholeWords(whole), whole);
});

test("CV entries get keys from their text, also when one is there twice", () => {
  const keys = entryKeys("job", [{ a: 1 }, { a: 2 }, { a: 1 }]);
  assert.equal(new Set(keys).size, 3);
  assert.equal(entryKeys("job", [{ a: 2 }])[0], keys[1], "removing another entry does not change a key");
  assert.notEqual(entryKeys("school", [{ a: 2 }])[0], keys[1]);
});
