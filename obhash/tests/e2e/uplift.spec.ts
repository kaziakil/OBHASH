import type { Page } from "@playwright/test";
import { SHARING_OPEN } from "../../lib/uplift/shared";
import type { TestQuestion, TestSessionState } from "../../store/types";
import { data, expect, open, test, type FakeApi } from "./fixtures";

const QUESTIONS: TestQuestion[] = [
  { id: "r-sql", skillId: "sql", type: "mcq", prompt: "Which word filters rows?", options: ["WHERE", "ORDER BY"], points: 1 },
  { id: "r-stats", skillId: "statistics", type: "short", prompt: "When is a median better than a mean?", points: 2 },
];
const START = "POST /api/assessment/:roleId/session", SUBMIT = "POST /api/assessment/session/:id/submit", REPORT = "GET /api/uplift/:roleId";
const before = data.result("A", 50), after = data.result("B", 80);

/** A re-test in memory. `later`: the written answers are marked only after `finish()`. */
function fakeRetest(api: FakeApi, { later = false } = {}) {
  const deadline = new Date(Date.now() + 20 * 60_000).toISOString(), answers: Record<number, string | number> = {};
  let unlocked = 1, submitted = false, marked = false;
  const state = (): TestSessionState => ({ sessionId: "session-b", roleId: data.ROLE_ID, form: "B", total: QUESTIONS.length, deadline, serverNow: new Date().toISOString(), unlocked, answered: Object.keys(answers).map(Number), expired: false, status: "ready" });
  api.on("GET /api/path/:roleId", { json: data.path({ unlocked: true }) });
  api.on(START, () => ({ json: state() }));
  api.on("GET /api/assessment/session/:id/question/:n", ({ path }) => { const n = Number(path.split("/").at(-1)); return { json: { n, question: QUESTIONS[n], answer: answers[n] ?? null, ...state() } }; });
  api.on("PUT /api/assessment/session/:id/answer", ({ body }) => {
    const { n, answer } = body as { n: number; answer: string | number | null };
    if (answer === null) delete answers[n]; else answers[n] = answer;
    unlocked = Math.min(Math.max(unlocked, n + 2), QUESTIONS.length);
    return { json: state() };
  });
  api.on(SUBMIT, () => { submitted = true; marked = !later; return { json: later ? { waiting: true } : { ...after, saved: true } }; });
  api.on("GET /api/assessment/results", () => ({ json: marked ? data.results(before, after) : { ...data.results(before), waiting: submitted ? [{ roleId: data.ROLE_ID, form: "B" }] : [] } }));
  api.on(REPORT, () => (marked ? { json: data.uplift() } : { status: 404, json: { error: "There is no report for this role yet." } }));
  return { answers, finish: () => { marked = true; } };
}

const main = (page: Page) => page.getByRole("main");
/** Next keeps the page before this one in the DOM, hidden */
const seen = (page: Page, text: string | RegExp, exact = false) => main(page).getByText(text, { exact }).filter({ visible: true }).first();
const title = (page: Page, name: string | RegExp) => page.getByRole("heading", { level: 1, name });
const button = (page: Page, name: string | RegExp) => main(page).getByRole("button", { name });
const link = (page: Page, name: string) => main(page).getByRole("link", { name });
const question = (page: Page, n: number) => page.getByRole("heading", { name: new RegExp(`Question ${n} of 2`) });

test.describe("re-assessment", () => {
  test("needs a baseline first", async ({ page, api }) => {
    api.signIn();
    await open(page, "/reassess");
    await expect(title(page, "Take the baseline test first")).toBeVisible();
    await expect(link(page, "Go to the baseline test")).toHaveAttribute("href", "/assessment/check");
  });

  test("stays locked until enough lessons are done", async ({ page, api }) => {
    api.signInWithResults(before);
    await open(page, "/reassess");
    await expect(title(page, "The re-assessment isn't open yet")).toBeVisible();
    await expect(seen(page, "Finish 2 more lessons on your learning path to open it. You have done 0 of 2.")).toBeVisible();
    await expect(button(page, "Start re-assessment")).toHaveCount(0);
    await expect(link(page, "Go to your learning path")).toHaveAttribute("href", "/path");
  });

  test("asks for a new baseline when the old one can't be compared", async ({ page, api }) => {
    const old = { ...before, scoringVersion: 1 };
    api.signInWithResults(old).on("GET /api/assessment/results", { json: { ...data.results(old), retake: [data.ROLE_ID] } });
    await open(page, "/reassess");
    await expect(title(page, "Take the baseline again")).toBeVisible();
  });

  test("a learner takes the re-test and lands on the report", async ({ page, api }) => {
    api.signInWithResults(before);
    const { answers } = fakeRetest(api);
    await open(page, "/reassess");
    await expect(seen(page, "3 new questions, same skills")).toBeVisible();
    await button(page, "Start re-assessment").click();
    await expect(question(page, 1)).toBeVisible();
    expect(api.sent(START)[0].body).toEqual({ form: "B" });
    await page.getByRole("radio", { name: "WHERE" }).check();
    await button(page, "Flag for review").click();
    await button(page, "Next").click();
    await expect(question(page, 2)).toBeVisible();
    const box = page.getByRole("textbox", { name: "Your answer" });
    await box.fill("When a few values are very high.");
    await box.dispatchEvent("paste"); // an event only: the clipboard is never used
    await expect(seen(page, /Tab switches 0 · Pastes 1/)).toBeVisible();
    await button(page, "Review and submit").click();
    const dialog = page.getByRole("dialog", { name: "Submit your re-assessment?" });
    await expect(dialog).toContainText("You answered 2 of 2 questions.");
    await expect(dialog).toContainText("You flagged 1 question for review.");
    await dialog.getByRole("button", { name: "Submit", exact: true }).click();
    await expect(page).toHaveURL(/\/uplift$/);
    await expect(seen(page, "+30 points")).toBeVisible();
    expect(answers).toEqual({ 0: 0, 1: "When a few values are very high." });
    expect(api.sent(SUBMIT).map((c) => c.body)).toEqual([{ integrity: { tabSwitches: 0, pastes: 1 } }]);
  });

  test("the report opens by itself when the written answers are marked", async ({ page, api }) => {
    api.signInWithResults(before);
    const retest = fakeRetest(api, { later: true });
    await open(page, "/reassess");
    await button(page, "Start re-assessment").click();
    await expect(question(page, 1)).toBeVisible();
    await button(page, "Submit test").click();
    await page.getByRole("dialog").getByRole("button", { name: "Submit", exact: true }).click();
    await expect(page).toHaveURL(/\/uplift$/);
    await expect(title(page, "Your test is saved")).toBeVisible();
    retest.finish();
    await expect(seen(page, "+30 points")).toBeVisible();
  });

  test("an open re-test can be continued", async ({ page, api }) => {
    api.signInWithResults(before);
    fakeRetest(api);
    api.on("GET /api/assessment/open", { json: { open: { roleId: data.ROLE_ID, form: "B" } } });
    await open(page, "/reassess");
    await expect(seen(page, "Your test is still open and the clock may be running.")).toBeVisible();
    await button(page, "Continue your test").first().click();
    await expect(question(page, 1)).toBeVisible();
  });

  test("can't be taken twice", async ({ page, api }) => {
    api.signInWithResults(before, after);
    await open(page, "/reassess");
    await expect(title(page, "You already took this")).toBeVisible();
    await expect(link(page, "See your uplift report")).toHaveAttribute("href", "/uplift");
    expect(api.sent(START)).toHaveLength(0);
  });

  test("a second start from another tab is refused", async ({ page, api }) => {
    api.signInWithResults(before);
    fakeRetest(api);
    api.on(START, { status: 409, json: { error: "You already took the re-assessment for this role. You can take it once." } });
    await open(page, "/reassess");
    await button(page, "Start re-assessment").click();
    await expect(title(page, "You already took this")).toBeVisible();
  });
});

test.describe("uplift report", () => {
  test("before both tests it says what is missing, without numbers", async ({ page, api }) => {
    api.signInWithResults(before);
    await open(page, "/uplift");
    await expect(main(page).getByRole("listitem").filter({ hasText: "Baseline test" })).toContainText("Done");
    await expect(main(page).getByRole("listitem").filter({ hasText: "Re-assessment" })).toContainText("Not done");
    await expect(link(page, "Start your learning path")).toHaveAttribute("href", "/path");
    await expect(main(page).getByText(/\d%/)).toHaveCount(0);
  });

  test("shows both scores, each skill and what was counted", async ({ page, api }) => {
    api.signInWithResults(before, after).on(REPORT, { json: data.uplift() });
    await open(page, "/uplift");
    const score = page.getByRole("region", { name: "Test score" });
    for (const text of ["50%", "80%", "+30 points", "OBHASH AI was off in both tests"]) await expect(score).toContainText(text);
    await expect(seen(page, /46\s*→\s*to\s*64/)).toBeVisible(); // 40% skill match
    await expect(seen(page, "3 of 3", true)).toBeVisible();
    await expect(main(page).getByRole("row", { name: /SQL/ })).toContainText(/gap closed/i);
    await expect(page.getByRole("region", { name: "During the tests" })).toContainText("Before: 0. After: 0.");
    await expect(link(page, "Start a mock interview")).toHaveAttribute("href", "/interview");
    await expect(link(page, "Open your path")).toHaveAttribute("href", "/path");
  });

  test("a lower score is said plainly and not called progress", async ({ page, api }) => {
    const lower = data.result("B", 40), { takenAt, scorePct, bySkill, integrity } = lower;
    api.signInWithResults(before, lower).on(REPORT, { json: data.uplift({ after: { takenAt, scorePct, bySkill, integrity } }) });
    await open(page, "/uplift");
    await expect(seen(page, "-10 points")).toBeVisible();
    await expect(seen(page, /Your score was lower this time\./)).toBeVisible();
    await expect(main(page).getByRole("row", { name: /SQL/ })).toContainText(/lower/i);
    await expect(main(page).getByText(/improving|gap closed/i)).toHaveCount(0);
  });

  test("a skill that only one test asked about shows no change", async ({ page, api }) => {
    const report = data.uplift();
    api.signInWithResults(before, after).on(REPORT, { json: { ...report, after: { ...report.after, bySkill: { ...report.after.bySkill, communication: 90 } } } });
    await open(page, "/uplift");
    await expect(main(page).getByRole("row", { name: /Communication/ })).toContainText("Not tested");
  });

  test("a report that fails to load is not called missing, and can be tried again", async ({ page, api }) => {
    api.signInWithResults(before, after).on(REPORT, { status: 503, json: { error: "We couldn't load your report. Try again." } });
    await open(page, "/uplift");
    await expect(main(page).getByRole("alert")).toContainText("We couldn't load your report.");
    api.on(REPORT, { json: data.uplift() });
    await button(page, "Try again").click();
    await expect(seen(page, "+30 points")).toBeVisible();
  });

  test("can be printed", async ({ page, api }) => {
    await page.addInitScript(() => { window.print = () => { document.documentElement.dataset.printed = "yes"; }; });
    api.signInWithResults(before, after).on(REPORT, { json: data.uplift() });
    await open(page, "/uplift");
    await button(page, "Print or save as PDF").click();
    await expect(page.locator("html")).toHaveAttribute("data-printed", "yes");
  });

  test("offers no sharing while sharing is closed", async ({ page, api }) => {
    test.skip(SHARING_OPEN, "Sharing is open now: write a test that makes a link");
    api.signInWithResults(before, after).on(REPORT, { json: data.uplift() });
    await open(page, "/uplift");
    await expect(seen(page, "+30 points")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Share your result" })).toHaveCount(0);
    await expect(main(page).getByRole("switch")).toHaveCount(0);
  });

  test("a result that is already shared can be stopped", async ({ page, api }) => {
    const STOP = "DELETE /api/uplift/:roleId/share", closed = data.uplift().sharing;
    let publicId: string | null = "public-id-1";
    api.signInWithResults(before, after)
      .on(REPORT, () => ({ json: data.uplift({ sharing: { ...closed, publicId, displayName: publicId && "Nadia R." } }) }))
      .on(STOP, () => { publicId = null; return { json: { ok: true } }; });
    await open(page, "/uplift");
    await expect(page.getByRole("textbox", { name: "Your link" })).toHaveValue(/\/verify\/public-id-1$/);
    await main(page).getByRole("switch").click();
    await expect(page.getByRole("textbox", { name: "Your link" })).toHaveCount(0);
    expect(api.sent(STOP)).toHaveLength(1);
  });
});
