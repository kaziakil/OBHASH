import type { Page } from "@playwright/test";
import type { CoachMessageInfo } from "../../lib/coach/message";
import type { CoachTask, CoachUsage, LearningPath, PathModule } from "../../store/types";
import { data, expect, open, test, type Answer, type FakeApi } from "./fixtures";

const main = (page: Page) => page.getByRole("main");
/** Next keeps the page before this one in the DOM, hidden */
const seen = (page: Page, text: string | RegExp, exact = false) => main(page).getByText(text, { exact }).filter({ visible: true }).first();
const title = (page: Page, name: string | RegExp) => page.getByRole("heading", { level: 1, name });
/** Chrome puts a space before hidden text, so "Done: SQL" is read as "Done : SQL". From the start and with capitals, so "Done: …" is never "Mark done: …". */
const named = (name: string | RegExp) => (typeof name === "string" && name.includes(": ") ? new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(": ", "\\s?: ")}`) : name);
const button = (page: Page, name: string | RegExp) => main(page).getByRole("button", { name: named(name) }).first();
const link = (page: Page, name: string | RegExp) => main(page).getByRole("link", { name: named(name) });
const LESSON = "Read rows with SELECT", PRACTICE = "Write your first query";
const PATH = "GET /api/path/:roleId", CHECK = "POST /api/path/check", PROGRESS = "PUT /api/path/progress";

/** A learning path that remembers what the learner does */
function fakePath(api: FakeApi, change: Partial<LearningPath> = {}) {
  let path = data.path(change);
  const edit = (id: string, m: Partial<PathModule>) => {
    const modules = path.modules.map((x) => (x.id === id ? { ...x, ...m } : x));
    path = { ...path, modules, unlocked: modules.filter((x) => x.doneAt).length >= path.needed };
  };
  const now = () => new Date().toISOString();
  api.on(PATH, () => ({ json: path }));
  api.on(CHECK, ({ body }) => {
    const { lessonId, answers } = body as { lessonId: string; answers: number[] };
    const right = answers.map((a) => a === 0), passed = right.every(Boolean);
    if (passed) edit(lessonId, { passed: true, doneAt: now() });
    return { json: { right, passed } };
  });
  api.on(PROGRESS, ({ body }) => {
    const { lessonId, done, reflection } = body as { lessonId: string; done?: boolean; reflection?: string };
    edit(lessonId, { ...(done !== undefined && { doneAt: done ? now() : null }), ...(reflection !== undefined && { reflection }) });
    return { json: { ok: true } };
  });
  api.on("POST /api/path/report", ({ body }) => { edit((body as { lessonId: string }).lessonId, { reported: true }); return { json: { ok: true } }; });
}

test.describe("readiness report", () => {
  test("before any test it points to the baseline", async ({ page, api }) => {
    api.signIn();
    await open(page, "/readiness");
    await expect(title(page, "No readiness report yet")).toBeVisible();
    await expect(link(page, "Go to the baseline test")).toHaveAttribute("href", "/assessment/check");
  });

  test("shows the score, how it is made, and the gaps in order", async ({ page, api }) => {
    api.signInWithResults(data.result("A", 50, { integrity: { tabSwitches: 1, pastes: 0 } }));
    await open(page, "/readiness");
    // Excel is 3 of 11 weighted skill points: 27. 0.4 x 27 + 0.6 x 50 = 41
    await expect(page.getByRole("img", { name: "Score 41 / 100" })).toBeVisible();
    await expect(seen(page, /0\.4 x 27 \+ 0\.6 x 50 = 41/)).toBeVisible();
    await expect(seen(page, /you left the window 1 time and pasted text 0 times/)).toBeVisible();
    // A table on a computer, cards on a phone
    await expect(page.getByRole("region", { name: "Your gaps, most important first" })).toHaveText(/Communication[\s\S]*SQL[\s\S]*Statistics[\s\S]*Excel/, { useInnerText: true });
    await expect(link(page, "Compare nearby roles")).toHaveAttribute("href", "/pivots");
    await link(page, "Open my learning path").click();
    await expect(title(page, "Your learning path")).toBeVisible();
  });

  test("names low skills that are not on the role's list, strengths, and answers left out of the score", async ({ page, api }) => {
    const base = data.result("A", 60, { bySkill: { sql: 90, "data-cleaning": 30 } });
    api.signInWithResults(base).on("GET /api/skills", { json: [...data.skills, { id: "data-cleaning", name: "Data cleaning" }] })
      .on("GET /api/assessment/results", { json: { ...data.results(base), leftOut: { [data.ROLE_ID]: { A: 1 } } } });
    await open(page, "/readiness");
    await expect(seen(page, /not on this role.s skill list: Data cleaning \(30%\)/)).toBeVisible();
    await expect(seen(page, "SQL (90%)")).toBeVisible();
    await expect(seen(page, "1 written answer was not scored.")).toBeVisible();
  });

  test("can be printed", async ({ page, api }) => {
    await page.addInitScript(() => { window.print = () => { document.documentElement.dataset.printed = "yes"; }; });
    api.signInWithResults(data.result("A", 50));
    await open(page, "/readiness");
    await button(page, "Print or download").click();
    await expect(page.locator("html")).toHaveAttribute("data-printed", "yes");
  });
});

test.describe("learning path", () => {
  test.beforeEach(({ api }) => { api.signInWithResults(data.result("A", 50)); });

  test("asks for a target role first", async ({ page, api }) => {
    api.signIn(data.profile({ targetRoleId: null }));
    await open(page, "/path");
    await expect(title(page, "Pick a target role first")).toBeVisible();
    await expect(link(page, "Choose a role")).toHaveAttribute("href", "/roles");
  });

  test("asks for the baseline first", async ({ page, api }) => {
    api.signIn().on("GET /api/assessment/results", { json: data.results() }).on(PATH, { json: data.path({ hasBaseline: false, skills: [], modules: [], needed: 0 }) });
    await open(page, "/path");
    await expect(title(page, "Take the baseline test first")).toBeVisible();
    await button(page, "Go to the baseline test").click();
    await expect(page).toHaveURL(/\/assessment\/check$/);
  });

  test("says when a role has no lessons", async ({ page, api }) => {
    api.on(PATH, { status: 404, json: { error: "This role has no learning path yet." } });
    await open(page, "/path");
    await expect(title(page, "No lessons for this role yet")).toBeVisible();
    await expect(link(page, "See my skill gaps")).toHaveAttribute("href", "/readiness");
  });

  test("a wrong quick check can be tried again, and a right one finishes the lesson for good", async ({ page, api }) => {
    fakePath(api);
    await open(page, "/path");
    await expect(seen(page, "0 of 2", true)).toBeVisible();
    await expect(button(page, "Check my answers")).toBeDisabled();
    await page.getByRole("radio", { name: "WHERE" }).check();
    await button(page, "Check my answers").click();
    await expect(seen(page, /^Not right yet\. Read that part again/)).toBeVisible();
    await expect(seen(page, "1 answer is not right yet.")).toBeVisible();
    await expect(button(page, `Done: ${LESSON}`)).toHaveCount(0);
    await page.getByRole("radio", { name: "SELECT" }).check();
    await button(page, "Check my answers").click();
    await expect(button(page, `Done: ${LESSON}`)).toBeVisible();
    await expect(button(page, new RegExp(`^${PRACTICE}`))).toHaveAttribute("aria-expanded", "true"); // the next one opens
    expect(api.sent(CHECK).map((c) => c.body)).toEqual([1, 0].map((a) => ({ lessonId: data.LESSON_ID, answers: [a] })));
    await page.reload();
    await expect(seen(page, "1 of 2", true)).toBeVisible();
  });

  test("a finished lesson can be undone and marked done again without a new check", async ({ page, api }) => {
    fakePath(api, { modules: [data.lesson({ passed: true, doneAt: "2026-11-05T00:00:00.000Z" }), ...data.path().modules.slice(1)] });
    await open(page, "/path");
    await button(page, `Done: ${LESSON}`).click();
    await expect(seen(page, "0 of 2", true)).toBeVisible();
    await button(page, `Mark done: ${LESSON}`).click();
    await expect(seen(page, "1 of 2", true)).toBeVisible();
    expect(api.sent(CHECK)).toHaveLength(0);
  });

  test("the re-assessment opens after enough lessons", async ({ page, api }) => {
    fakePath(api, { needed: 1 });
    await open(page, "/path");
    await expect(seen(page, "Finish 1 more lesson to open the re-assessment (1 of 2 needed).")).toBeVisible();
    await expect(button(page, "Take the re-assessment")).toBeDisabled();
    await button(page, `Mark done: ${PRACTICE}`).click();
    await expect(link(page, "Take the re-assessment")).toHaveAttribute("href", "/reassess");
    await expect(seen(page, /The re-assessment is open\. You can take it only once/)).toBeVisible();
  });

  test("a reflection and a reported problem are still there after a reload", async ({ page, api }) => {
    fakePath(api);
    await open(page, "/path");
    const note = page.getByRole("textbox", { name: "What did you learn? (optional)" });
    await note.fill("SELECT picks the columns.");
    await button(page, `Save your note on ${LESSON}`).click();
    await expect(button(page, `Saved your note on ${LESSON}`)).toBeVisible();
    await button(page, `Report a problem with ${LESSON}`).click();
    await expect(seen(page, "Thank you. You reported a problem with this lesson.")).toBeVisible();
    await page.reload();
    await expect(note).toHaveValue("SELECT picks the columns.");
    await expect(seen(page, "Thank you. You reported a problem with this lesson.")).toBeVisible();
    await expect(button(page, /^Report a problem/)).toHaveCount(0);
  });

  test("a note that can't be saved stays in the box with an error", async ({ page, api }) => {
    fakePath(api);
    api.on(PROGRESS, { abort: true });
    await open(page, "/path");
    const note = page.getByRole("textbox", { name: "What did you learn? (optional)" });
    await note.fill("My note");
    await button(page, `Save your note on ${LESSON}`).click();
    await expect(main(page).getByRole("alert")).toContainText("You seem to be offline.");
    await expect(note).toHaveValue("My note");
  });

  test("lessons appear by themselves when they are written", async ({ page, api }) => {
    api.on(PATH, { json: data.path({ skills: [{ id: "sql", name: "SQL", state: "writing", links: [] }], modules: [], needed: 0 }) });
    await open(page, "/path");
    await expect(seen(page, "Writing your lessons, 0 of 1 skills ready")).toBeVisible();
    fakePath(api);
    await expect(button(page, new RegExp(`^${LESSON}`))).toBeVisible();
  });

  test("shows unreviewed lessons, gaps without lessons and links in a new tab", async ({ page, api }) => {
    fakePath(api, { modules: [data.lesson({ reviewed: false })], noLesson: ["First aid"], needed: 1 });
    await open(page, "/path");
    await expect(seen(page, "Written by AI, not reviewed yet")).toBeVisible();
    await expect(page.getByRole("region", { name: "Gaps not on this path" })).toContainText("First aid");
    await expect(link(page, /SQL basics/)).toHaveAttribute("target", "_blank");
  });

  test("study time is saved while a lesson is open", async ({ page, api }) => {
    fakePath(api);
    await page.clock.install();
    await open(page, "/path");
    await expect(page.getByRole("radio", { name: "SELECT" })).toBeVisible();
    await page.clock.runFor(35_000);
    await expect.poll(() => api.sent("POST /api/path/time")[0]?.body).toEqual({ lessonId: data.LESSON_ID, seconds: 30 });
  });

  test("a path that fails to load can be tried again", async ({ page, api }) => {
    api.on(PATH, { status: 503, json: { error: "We couldn't load your path." } });
    await open(page, "/path");
    await expect(title(page, "We can't open your path right now")).toBeVisible();
    fakePath(api);
    await button(page, "Try again").click();
    await expect(title(page, "Your learning path")).toBeVisible();
  });
});

const TASK = "GET /api/coach", ASK = "POST /api/coach";
const usage = (change: Partial<CoachUsage> = {}): CoachUsage => ({ highest: "question", tries: 0, left: 20, ...change });
const task = (change: Partial<CoachUsage> = {}): CoachTask => ({ id: data.PRACTICE_ID, title: PRACTICE, practice: "List all customers from Dhaka.", question: "Which table holds the customers?", links: [], usage: usage(change) });
/** The stream that lib/coach/reply.ts sends */
const reply = (text: string, messageMetadata: CoachMessageInfo): Answer => ({
  contentType: "text/event-stream", headers: { "x-vercel-ai-ui-message-stream": "v1" },
  raw: [{ type: "start" }, { type: "message-metadata", messageMetadata }, { type: "text-start", id: "reply" }, { type: "text-delta", id: "reply", delta: text }, { type: "text-end", id: "reply" }, { type: "finish" }]
    .map((part) => `data: ${JSON.stringify(part)}\n\n`).join("") + "data: [DONE]\n\n",
});

test.describe("coach", () => {
  const chat = (page: Page) => page.getByRole("region", { name: "Coach conversation" });
  const said = (page: Page, text: string) => chat(page).getByRole("listitem").filter({ hasText: text });
  const box = (page: Page) => chat(page).getByRole("textbox", { name: "Your answer" });
  const press = (page: Page, name: string) => chat(page).getByRole("button", { name, exact: true });
  const helpUsed = (page: Page, label: string) => page.getByRole("complementary", { name: "About this practice" }).getByRole("listitem").filter({ hasText: label });
  const openTask = (page: Page) => open(page, `/coach?lesson=${data.PRACTICE_ID}`);

  test.beforeEach(({ api }) => { api.signInWithResults(data.result("A", 50)).on(TASK, { json: task() }); });

  test("a practice task on the path opens with the coach's first question", async ({ page, api }) => {
    fakePath(api);
    await open(page, "/path");
    await button(page, new RegExp(`^${PRACTICE}`)).click();
    await link(page, `Practice with coach: ${PRACTICE}`).click();
    await expect(page).toHaveURL(new RegExp(`/coach\\?lesson=${data.PRACTICE_ID}$`));
    await expect(said(page, "Which table holds the customers?")).toBeVisible();
    expect(api.sent(TASK)[0].query.get("lesson")).toBe(data.PRACTICE_ID);
  });

  test("a hint raises the help level, and Explain it opens after an answer", async ({ page, api }) => {
    await openTask(page);
    await expect(press(page, "Explain it")).toBeDisabled();
    api.on(ASK, reply("Look at the city column.", { kind: "coach", level: "hint", prepared: false, usage: usage({ highest: "hint", left: 19 }) }));
    await press(page, "Give me a hint").click();
    await expect(said(page, "Look at the city column.")).toBeVisible();
    await expect(helpUsed(page, "Hint")).toHaveAttribute("aria-current", "step");
    await expect(seen(page, "19 AI replies left today.")).toBeVisible();
    await expect(press(page, "Explain it")).toBeDisabled();

    api.on(ASK, reply("Good start. How do you keep only one city?", { kind: "coach", level: "question", prepared: false, usage: usage({ highest: "hint", tries: 1, left: 18 }) }));
    await box(page).fill("I select everything from the customers table");
    await press(page, "Send").click();
    await expect(said(page, "Good start.")).toBeVisible();
    await expect(box(page)).toHaveValue("");

    api.on(ASK, reply("WHERE keeps the rows that match.", { kind: "coach", level: "explain", prepared: false, usage: usage({ highest: "explain", tries: 1, left: 17 }) }));
    await press(page, "Explain it").click();
    await expect(said(page, "WHERE keeps the rows that match.")).toBeVisible();
    await expect(helpUsed(page, "Explanation")).toHaveAttribute("aria-current", "step");
    expect(api.sent(ASK).map((c) => (c.body as { ask: string }).ask)).toEqual(["hint", "answer", "explain"]);
  });

  test("a reload keeps the help level but not the conversation", async ({ page, api }) => {
    api.on(ASK, reply("Look at the city column.", { kind: "coach", level: "hint", prepared: false, usage: usage({ highest: "hint" }) }));
    await openTask(page);
    await press(page, "Give me a hint").click();
    await expect(said(page, "Look at the city column.")).toBeVisible();
    api.on(TASK, { json: task({ highest: "hint" }) });
    await page.reload();
    await expect(said(page, "Which table holds the customers?")).toBeVisible();
    await expect(said(page, "Look at the city column.")).toHaveCount(0);
    await expect(helpUsed(page, "Hint")).toHaveAttribute("aria-current", "step");
  });

  test("replies after the daily limit are marked as prepared", async ({ page, api }) => {
    api.on(TASK, { json: task({ left: 0 }) }).on(ASK, reply("Start with the table name.", { kind: "coach", level: "hint", prepared: true, usage: usage({ highest: "hint", left: 0 }) }));
    await openTask(page);
    await expect(seen(page, /No AI replies left today/)).toBeVisible();
    await press(page, "Give me a hint").click();
    await expect(said(page, "Start with the table name.")).toContainText("Prepared answer");
  });

  test("a failed reply shows why and can be tried again", async ({ page, api }) => {
    api.on(ASK, { status: 429, json: { error: "Too many messages. Wait a minute and try again." } });
    await openTask(page);
    await box(page).fill("I select everything from the customers table");
    await press(page, "Send").click();
    await expect(chat(page).getByRole("alert")).toContainText("Too many messages. Wait a minute and try again.");
    await expect(said(page, "I select everything from the customers table")).toBeVisible();
    api.on(ASK, reply("Good start.", { kind: "coach", level: "question", prepared: false, usage: usage({ tries: 1 }) }));
    await press(page, "Try again").click();
    await expect(said(page, "Good start.")).toBeVisible();
    await expect(chat(page).getByRole("alert")).toHaveCount(0);
  });

  test("a lost connection is named", async ({ page, api }) => {
    api.on(ASK, { abort: true });
    await openTask(page);
    await press(page, "Give me a hint").click();
    await expect(chat(page).getByRole("alert")).toContainText("We couldn't reach the coach. Check your connection.");
  });

  test("the fixed help message shows its helpline link", async ({ page, api }) => {
    api.on(ASK, reply("Find a free helpline: [findahelpline.com](https://findahelpline.com)", { kind: "safe" }));
    await openTask(page);
    await box(page).fill("A made-up serious message");
    await press(page, "Send").click();
    await expect(chat(page).getByRole("link", { name: /findahelpline\.com/ })).toHaveAttribute("href", /^https:\/\/findahelpline\.com/);
  });

  test("is locked while a test is open", async ({ page, api }) => {
    api.on("GET /api/assessment/open", { json: { open: { roleId: data.ROLE_ID, form: "B" } } });
    await openTask(page);
    await expect(title(page, "The coach is locked")).toBeVisible();
    await expect(link(page, "Go back to your test")).toHaveAttribute("href", "/reassess");
    expect(api.sent(TASK)).toHaveLength(0);
  });

  test("without a task it lists the practice tasks", async ({ page }) => {
    await open(page, "/coach");
    await expect(title(page, "Choose a practice task")).toBeVisible();
    await link(page, new RegExp(PRACTICE)).click();
    await expect(said(page, "Which table holds the customers?")).toBeVisible();
  });

  test("a task that is gone leads to the other tasks", async ({ page, api }) => {
    api.on(TASK, { status: 404, json: { error: "This practice task is not available. Choose another one." } });
    await openTask(page);
    await expect(seen(page, "That practice task is not available any more. Choose another one.")).toBeVisible();
    await expect(link(page, new RegExp(PRACTICE))).toBeVisible();
  });
});
