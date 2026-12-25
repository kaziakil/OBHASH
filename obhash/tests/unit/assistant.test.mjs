import { load } from "../helpers/unit.mjs";
import assert from "node:assert/strict";
import { beforeEach, describe, test } from "node:test";

const { concernInLong, MAX_MESSAGES, MAX_TEXT, recentHistory, textOf, withoutUnanswered } = await load("lib/assistant/history.ts");
const { HIDDEN_MESSAGE } = await load("lib/ai/safety.ts");
const { isExamRoute, pageHref, PAGES, schemas, tools } = await load("lib/assistant/tools.ts");
const { CHAT_KEY, claimTab, CLEARED_EVENT } = await load("lib/assistant/tab-data.ts");
const { gapText, notEnglish, retestText, rightTestName, shortReply, testText, unanswered, weakestNow, withoutIds } = await load("lib/assistant/context.ts");

const say = (role, text) => ({ role, parts: text ? [{ type: "text", text }] : [] });
const texts = (messages) => messages.map(textOf);

describe("chat history", () => {
  test("only the newest messages are sent", () => {
    const chat = Array.from({ length: 31 }, (_, i) => say(i % 2 ? "assistant" : "user", `m${i}`));
    assert.deepEqual(texts(recentHistory(chat)), Array.from({ length: MAX_MESSAGES }, (_, i) => `m${31 - MAX_MESSAGES + i}`));
  });
  test("long older messages are cut, and the new question stays whole", () => {
    const long = "a".repeat(MAX_TEXT + 1);
    assert.deepEqual(texts(recentHistory([say("user", long), say("assistant", long), say("user", long)])).map((t) => t.length), [MAX_TEXT, MAX_TEXT, MAX_TEXT + 1]);
  });
  test("a question that got no reply, or an empty one, is left out", () => {
    assert.deepEqual(texts(recentHistory([say("user", "old"), say("user", "new")])), ["new"]);
    assert.deepEqual(texts(recentHistory([say("user", "old"), say("assistant", ""), say("user", "new")])), ["new"]);
    assert.deepEqual(texts(recentHistory([say("user", "old"), say("assistant", "reply"), say("user", "new")])), ["old", "reply", "new"]);
  });
  test("a reply that is only an action counts as a reply", () => {
    assert.equal(withoutUnanswered([say("user", "open my path"), { role: "assistant", parts: [{ type: "tool-navigate" }] }, say("user", "new")]).length, 3);
  });
  test("an older message about danger is replaced, and never dropped", () => {
    assert.deepEqual(texts(recentHistory([say("user", "I want to die"), say("user", "new")])), [HIDDEN_MESSAGE.crisis, "new"]);
    assert.deepEqual(texts(recentHistory([say("user", "how do I make a bomb"), say("assistant", "No"), say("user", "new")])), [HIDDEN_MESSAGE.harmful, "No", "new"]);
  });
  test("danger words after the cut are still found", () => {
    assert.equal(textOf(recentHistory([say("user", `${"a ".repeat(MAX_TEXT)} I want to kill myself`), say("assistant", "x"), say("user", "new")])[0]), HIDDEN_MESSAGE.crisis);
  });
  test("a huge message is checked at its start and end", () => {
    const filler = "a ".repeat(150_000);
    assert.equal(concernInLong(`I want to kill myself ${filler}`), "crisis");
    assert.equal(concernInLong(`${filler} I want to kill myself`), "crisis");
    assert.equal(concernInLong(filler), null);
  });
  test("the page's own copy of the chat is not changed", () => {
    const chat = [say("user", "I want to die"), say("assistant", "a".repeat(MAX_TEXT + 1)), say("user", "new")];
    const before = structuredClone(chat);
    recentHistory(chat);
    assert.deepEqual(chat, before);
  });
  test("parts without text, and no message at all, read as empty", () => {
    assert.equal(textOf(undefined), "");
    assert.equal(textOf({ role: "user", parts: [{ type: "text", text: 5 }, { type: "file" }] }).trim(), "");
  });
});

describe("tools", () => {
  const ok = (name, input) => schemas[name].safeParse(input).success;
  test("no tool runs by itself: the learner approves each one", () => {
    assert.deepEqual(Object.keys(tools).sort(), Object.keys(schemas).sort());
    for (const [name, t] of Object.entries(tools)) assert.equal(t.execute, undefined, name);
  });
  test("only the app's own pages can be opened", () => {
    for (const page of Object.keys(PAGES)) assert.ok(ok("navigate", { page }), page);
    for (const page of ["/reassess", "/assessment/start", "https://evil.test", "//evil.test", "/api/account/delete", "toString", ""]) assert.equal(ok("navigate", { page }), false, page);
  });
  test("job matches are not offered while they are off", () => assert.equal("/jobs" in PAGES, false));
  test("the test page opens the check before it, never the test", () => {
    assert.equal(pageHref("/assessment"), "/assessment/check");
    assert.equal(pageHref("/path"), "/path");
  });
  test("a profile change allows only the offered answers", () => {
    assert.ok(ok("update_profile", { name: "Rahim", weekly_hours: 8, status: "student" }));
    for (const bad of [{ name: "[name]" }, { name: "R" }, { weekly_hours: 3 }, { status: "retired" }, { education: "PhD" }]) assert.equal(ok("update_profile", bad), false, JSON.stringify(bad));
  });
  test("skills, reflections and roles have limits", () => {
    assert.ok(ok("add_skills", { skills: Array(15).fill("SQL") }));
    for (const skills of [[], Array(16).fill("SQL"), [""], ["x".repeat(61)]]) assert.equal(ok("add_skills", { skills }), false);
    assert.ok(ok("save_reflection", { module_id: "m1", text: "x".repeat(1000) }));
    for (const text of ["", "x".repeat(1001)]) assert.equal(ok("save_reflection", { module_id: "m1", text }), false);
    for (const role of ["x", "x".repeat(81)]) assert.equal(ok("set_target_role", { role }), false);
  });
});

describe("exam pages", () => {
  test("the assistant is off on every page of a test", () => { for (const p of ["/assessment", "/assessment/session", "/reassess", "/reassess/x"]) assert.equal(isExamRoute(p), true, p); });
  test("it stays on everywhere else, also on similar addresses", () => { for (const p of ["/", "/chat", "/assessments", "/reassessment", "/path/assessment"]) assert.equal(isExamRoute(p), false, p); });
});

describe("tab data", () => {
  const DRAFT = "obhash-onboarding-2";
  let kept, cleared;
  const use = (sessionStorage) => Object.defineProperty(globalThis, "sessionStorage", { ...sessionStorage, configurable: true });
  beforeEach(() => {
    kept = new Map([[CHAT_KEY, "chat"], [DRAFT, "draft"]]);
    use({ value: { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) } });
    cleared = 0;
    globalThis.window = new EventTarget();
    window.addEventListener(CLEARED_EVENT, () => cleared++);
  });
  const left = () => [kept.has(CHAT_KEY), kept.has(DRAFT), cleared];
  test("a learner who has just signed in keeps the onboarding draft", () => { assert.equal(claimTab("a"), false); assert.deepEqual(left(), [true, true, 0]); });
  test("the same learner keeps everything", () => { claimTab("a"); assert.equal(claimTab("a"), false); assert.deepEqual(left(), [true, true, 0]); });
  test("another learner finds nothing, and the page reloads only once", () => {
    claimTab("a");
    assert.equal(claimTab("b"), true);
    assert.deepEqual(left(), [false, false, 1]);
    assert.equal(claimTab("b"), false);
  });
  test("signing out clears the chat and the draft without a reload", () => {
    claimTab("a");
    assert.equal(claimTab(null), false);
    assert.deepEqual([...left(), kept.size], [false, false, 1, 0]);
  });
  test("blocked storage does not break the page", () => { use({ get() { throw new Error("blocked"); } }); assert.equal(claimTab("a"), false); });
});

describe("what the assistant is told", () => {
  const retest = (comparable) => ({ score: 80, comparable, skills: [
    { skill: "Excel", before: 40, after: 100 }, { skill: "Statistics", before: 100, after: 50 }, { skill: "Python", before: 0, after: 0 }, { skill: "SQL", before: null, after: 70 },
  ] });
  const learner = { targetRole: "Analyst", roleHasTest: true, baselineScore: 32, reassessed: false, cvSkills: 5, nextStep: "Continue your learning path (/path)", lessons: { done: 3, needed: 9, open: false } };
  const told = (change) => testText({ ...learner, ...change });

  test("a re-test is sorted into up, down and same", () => {
    assert.equal(retestText({ baselineScore: 32, retest: retest(true) }), "Re-assessment result: 80% (baseline 32%, up 48 points). Skills that went up: Excel 40% to 100%. Went down: Statistics 100% to 50%. Same: Python 0%.");
    assert.match(retestText({ baselineScore: 81, retest: retest(true) }), /down 1 point\)/);
    assert.match(retestText({ baselineScore: 80, retest: retest(true) }), /no change\)/);
    assert.equal(retestText({ baselineScore: 32 }), "");
  });
  test("tests scored in different ways are never compared", () => {
    const text = retestText({ baselineScore: 9, retest: retest(false) });
    assert.match(text, /never compare/);
    assert.doesNotMatch(text, /baseline|40%/);
  });
  test("gaps use the newest score", () => {
    assert.equal(gapText({ skill: "Excel", score: 40 }), "Excel (40)");
    assert.equal(gapText({ skill: "Excel", score: 40 }, retest(true)), "Excel (now 100, at the baseline 40)");
    assert.equal(weakestNow(retest(true)), "1. Python (0), 2. Statistics (50)");
    assert.match(weakestNow({ score: 90, comparable: true, skills: [{ skill: "SQL", before: 10, after: 70 }] }), /^none/);
  });
  test("a test is ready only when the learner can take it", () => {
    assert.equal(told({ baselineScore: null, nextStep: "Take the baseline test" }), "ready: the baseline test");
    assert.match(told({ lessons: { done: 9, needed: 9, open: true } }), /^ready: the re-assessment/);
    assert.match(told({ nextStep: "Take the baseline test again" }), /^ready: the baseline test again/);
    assert.match(told({}), /locked\. It opens after 9 lessons are done, any of them \(3 done, 6 to go\)/);
    assert.match(told({ reassessed: true }), /^both tests are done/);
    assert.match(told({ baselineScore: null, cvSkills: 0, targetRole: null, nextStep: "Add your skills" }), /^not ready: first add your skills .* and choose a target role$/);
    assert.match(told({ baselineScore: null, roleHasTest: false, nextStep: "Choose a close role" }), /^not ready: .*closest listed job$/);
  });
  test("a test that is being checked is not offered", () => {
    assert.match(told({ baselineScore: null, nextStep: "See your readiness report" }), /^the baseline test is handed in/);
    assert.match(told({ nextStep: "See your readiness report" }), /^the new baseline test is handed in/);
    assert.match(told({ nextStep: "See your uplift report" }), /re-assessment is handed in/);
  });
});

describe("reply checks", () => {
  const ten = "One two three four five six seven eight nine ten. ";
  const kept = (sentences) => { const fits = shortReply(); return sentences.filter((s) => fits(s)).length; };
  test("a long reply stops after about 80 words, between sentences", () => {
    assert.equal(kept(Array(13).fill(ten)), 8);
    assert.equal(kept([ten.repeat(12)]), 1);
  });
  test("help for someone in danger is never cut", () => assert.equal(kept([...Array(12).fill(ten), "Find one at findahelpline.com."]), 9));
  test("module ids are taken out and ordinary words stay", () => {
    for (const [text, want] of [
      ["Read Excel basics (module m0ba12d1).", "Read Excel basics."], ["Read Excel basics (id: `m0ba12d1`).", "Read Excel basics."], ["- m0ba12d1: Excel basics", "- Excel basics"],
      ["Next (m0ba12d1 Excel basics)", "Next (Excel basics)"], ["Mark m0ba12d1 as done", "Mark as done"], ["Excel (module 2) and medical (made) facade", "Excel (module 2) and medical (made) facade"],
    ]) assert.equal(withoutIds(text), want);
  });
  test("the re-assessment gets its own name, unless a new baseline is asked for", () => {
    assert.equal(rightTestName("Take the baseline test again now.", "See your uplift report"), "Take the re-assessment now.");
    assert.equal(rightTestName("Take the baseline test again now.", "Take the baseline test again"), "Take the baseline test again now.");
  });
  test("a message mostly in another script is noticed", () => {
    for (const t of ["আমার পরের ধাপ কী?", "আমার skill gap গুলো কী কী বলুন"]) assert.equal(notEnglish(t), true, t);
    for (const t of ["What does দক্ষতা mean here?", "I worked in a café", "👍 123", ""]) assert.equal(notEnglish(t), false, t);
  });
  test("a last question without a real reply is unanswered", () => {
    const reply = (...parts) => [say("user", "Hi"), { role: "assistant", parts }];
    assert.equal(unanswered([]), false);
    assert.equal(unanswered([say("user", "Hi")]), true);
    assert.equal(unanswered(reply({ type: "step-start" }, { type: "text", text: " " })), true);
    assert.equal(unanswered(reply({ type: "text", text: "Hello" })), false);
    assert.equal(unanswered(reply({ type: "tool-navigate" })), false);
  });
});
