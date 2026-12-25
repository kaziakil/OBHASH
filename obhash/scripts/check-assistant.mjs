// Checks lib/assistant/context.ts: what the assistant is told about tests, and the chat checks. Run: npm run check:assistant
import { gapText, notEnglish, retestText, rightTestName, shortReply, testText, unanswered, weakestNow, withoutIds } from "../lib/assistant/context.ts";
import { recentHistory } from "../lib/assistant/history.ts";

const wrong = [];
let checks = 0;
const check = (name, got, want) => {
  checks++;
  const ok = want instanceof RegExp ? want.test(got) : got === want;
  if (!ok) wrong.push(`${name}\n  expected ${want}\n  got      ${got}`);
};

const retest = (comparable) => ({ score: 80, comparable, skills: [
  { skill: "Excel", before: 40, after: 100 }, { skill: "Statistics", before: 100, after: 50 }, { skill: "Python", before: 0, after: 0 }, { skill: "SQL", before: null, after: 70 },
] });
check("re-test", retestText({ baselineScore: 32, retest: retest(true) }), "Re-assessment result: 80% (baseline 32%, up 48 points). Skills that went up: Excel 40% to 100%. Went down: Statistics 100% to 50%. Same: Python 0%.");
check("two ways of scoring", retestText({ baselineScore: 9, retest: retest(false) }), /^Re-assessment result: 80%\. By skill: Excel 100%, Statistics 50%, Python 0%, SQL 70%\. .*never compare/);
check("two ways of scoring: no baseline numbers", / to |40%/.test(retestText({ baselineScore: 9, retest: retest(false) })), false);
check("a gap after the re-test", gapText({ skill: "Excel", score: 40 }, retest(true)), "Excel (now 100, at the baseline 40)");
check("weakest by the newest scores", weakestNow(retest(true)), "1. Python (0), 2. Statistics (50)");
check("no weak skill left", weakestNow({ score: 90, comparable: true, skills: [{ skill: "SQL", before: 10, after: 90 }] }), /^none/);
check("a gap before the re-test", gapText({ skill: "Excel", score: 40 }), "Excel (40)");
check("both done: the rule", testText({ targetRole: "A", roleHasTest: true, baselineScore: 32, reassessed: true, cvSkills: 5, nextStep: "See your uplift report" }), /no test to take now.*60% of the lessons/);
check("no re-test", retestText({ baselineScore: 9 }), "");

const learner = { targetRole: "Junior Data Analyst", roleHasTest: true, baselineScore: 32, reassessed: false, cvSkills: 5, nextStep: "Continue your learning path (/path)", lessons: { done: 3, needed: 9, open: false } };
const test = (change) => testText({ ...learner, ...change });
check("locked", test({}), /locked\. It opens after 9 lessons are done, any of them \(3 done, 6 to go\)/);
check("locked, lessons still written", test({ lessons: { done: 9, needed: 9, open: false } }), /9 done, the last ones are being written/);
check("locked, old page", test({ lessons: undefined }), /locked\. It opens after enough lessons are done, any of them\./);
check("open", test({ lessons: { done: 9, needed: 9, open: true }, nextStep: "Take the re-assessment (/reassess)" }), /^ready: the re-assessment/);
check("open, role without a path", test({ lessons: undefined, nextStep: "Take the re-assessment (/reassess)" }), /^ready: the re-assessment/);
check("old baseline comes before an open re-test", test({ lessons: { done: 9, needed: 9, open: true }, nextStep: "Take the baseline test again (/assessment/check)" }), /^ready: the baseline test again/);
check("re-test being checked", test({ nextStep: "See your uplift report (/uplift)" }), /re-assessment is handed in/);
check("new baseline being checked", test({ nextStep: "See your readiness report (/readiness)" }), /^the new baseline test is handed in/);
check("both done", test({ reassessed: true, nextStep: "See your uplift report (/uplift)" }), /^both tests are done/);
check("no baseline", test({ baselineScore: null, nextStep: "Take the baseline test (/assessment/check)" }), "ready: the baseline test");
check("baseline being checked", test({ baselineScore: null, nextStep: "See your readiness report (/readiness)" }), /^the baseline test is handed in/);
check("new learner", test({ baselineScore: null, cvSkills: 0, targetRole: null, nextStep: "Add your skills (/cv)" }), /^not ready: first add your skills .* and choose a target role$/);
check("Other", test({ baselineScore: null, roleHasTest: false, nextStep: "Choose a close role (/roles)" }), /closest listed job$/);

check("id in brackets", withoutIds("Read Excel basics (module m0ba12d1)."), "Read Excel basics.");
check("only the id in brackets", withoutIds("Read Excel basics (m0ba12d1)."), "Read Excel basics.");
check("id as code", withoutIds("Read Excel basics (id: `m0ba12d1`)."), "Read Excel basics.");
check("id before a title", withoutIds("- m0ba12d1: Excel basics"), "- Excel basics");
check("id and title in brackets", withoutIds("Next (m0ba12d1 Excel basics)"), "Next (Excel basics)");
check("loose id", withoutIds("Mark m0ba12d1 as done"), "Mark as done");
check("ordinary brackets stay", withoutIds("Excel (module 2) and medical (made) facade"), "Excel (module 2) and medical (made) facade");

check("Bangla", notEnglish("আমার পরের ধাপ কী?"), true);
check("Bangla with an English word", notEnglish("আমার skill gap গুলো কী কী বলুন"), true);
check("one Bangla word", notEnglish("What does দক্ষতা mean here?"), false);
check("accents", notEnglish("I worked in a café"), false);
check("no letters", notEnglish("👍 123"), false);

const user = { role: "user", parts: [{ type: "text", text: "Hi" }] };
const reply = (...parts) => [user, { role: "assistant", parts }];
check("empty chat", unanswered([]), false);
check("question last", unanswered([user]), true);
check("empty reply", unanswered(reply({ type: "step-start" }, { type: "text", text: " " })), true);
check("a reply", unanswered(reply({ type: "text", text: "Hello" })), false);
check("an action", unanswered(reply({ type: "tool-navigate" })), false);

const ten = "One two three four five six seven eight nine ten. ";
const kept = (sentences) => { const fits = shortReply(); return sentences.filter((x) => fits(x)).length; };
check("a long reply stops after 80 words", kept(Array(13).fill(ten)), 8);
check("a short reply stays whole", kept(Array(8).fill(ten)), 8);
check("one long sentence is never cut", kept([ten.repeat(12)]), 1);
check("help for someone in danger always comes through", kept([...Array(12).fill(ten), "Find one at findahelpline.com."]), 9);
check("the re-assessment gets its own name", rightTestName("Take the baseline test again now.", "See your uplift report (/uplift)"), "Take the re-assessment now.");
check("a real new baseline keeps its name", rightTestName("Take the baseline test again now.", "Take the baseline test again (/assessment/check)"), "Take the baseline test again now.");
const say = (role, text) => ({ role, parts: text ? [{ type: "text", text }] : [] });
const sentTexts = (m) => recentHistory(m).map((x) => x.parts[0]?.text).join("|");
check("a question without a reply is left out", sentTexts([say("user", "old"), say("user", "new")]), "new");
check("also when the reply was empty", sentTexts([say("user", "old"), say("assistant", ""), say("user", "new")]), "new");
check("answered questions stay", sentTexts([say("user", "old"), say("assistant", "reply"), say("user", "new")]), "old|reply|new");
check("a message about danger is hidden, not dropped", recentHistory([say("user", "I want to die"), say("user", "new")]).length, 2);

if (wrong.length) { console.error(`${wrong.length} wrong:\n\n${wrong.join("\n\n")}`); process.exit(1); }
console.log(`OK: ${checks} checks`);
