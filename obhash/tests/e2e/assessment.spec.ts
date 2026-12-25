import type { Page } from "@playwright/test";
import type { SubmitReply, TestQuestion, TestSessionState } from "../../store/types";
import { data, expect, open, test, type FakeApi } from "./fixtures";

const MINUTE = 60_000;
const QUESTIONS: TestQuestion[] = [
  { id: "q-sql", skillId: "sql", type: "mcq", prompt: "Which word chooses columns?", options: ["SELECT", "WHERE", "FROM"], points: 1 },
  { id: "q-excel", skillId: "excel", type: "mcq", prompt: "Which formula adds numbers?", options: ["SUM", "COUNT", "LEN"], points: 1 },
  { id: "q-stats", skillId: "statistics", type: "short", prompt: "What is a median?", points: 2 },
];
const START = "POST /api/assessment/:roleId/session", ANSWER = "PUT /api/assessment/session/:id/answer", SUBMIT = "POST /api/assessment/session/:id/submit";

/** A small test session in memory, with the same rules as lib/assessment/session.ts */
class FakeTest {
  deadline = Date.now() + 20 * MINUTE;
  answers: Record<number, string | number> = {};
  offline = false;
  /** Position of the question that is not written yet */
  writing: number | null = null;
  /** What handing in returns, instead of a scored result */
  submitReply: SubmitReply | null = null;
  submitted = false;
  private unlocked = 1;
  private started = false;
  private pausedAt: number | null = null;

  constructor(api: FakeApi) {
    api.on("GET /api/assessment/open", () => ({ json: { open: this.started && !this.submitted ? { roleId: data.ROLE_ID, form: "A" } : null } }));
    api.on(START, () => { this.started = true; return { json: this.state() }; });
    api.on("GET /api/assessment/session/:id/question/:n", ({ path }) => {
      const n = Number(path.split("/").at(-1));
      if (this.offline) return { abort: true };
      if (n >= this.unlocked) return { status: 403, json: { error: "Answer the current question first." } };
      if (n === this.writing) { this.pausedAt ??= Date.now(); return { status: 202, json: { waiting: true, ...this.state() } }; }
      if (this.pausedAt && n === this.unlocked - 1) { this.deadline += Date.now() - this.pausedAt; this.pausedAt = null; }
      return { json: { n, question: QUESTIONS[n], answer: this.answers[n] ?? null, ...this.state() } };
    });
    api.on(ANSWER, ({ body }) => {
      if (this.offline) return { abort: true };
      const { n, answer } = body as { n: number; answer: string | number | null };
      if (answer === null) delete this.answers[n]; else this.answers[n] = answer;
      this.unlocked = Math.min(Math.max(this.unlocked, n + 2), QUESTIONS.length);
      return { json: this.state() };
    });
    api.on("POST /api/assessment/session/:id/extend", () => { this.deadline += 5 * MINUTE; return { json: this.state() }; });
    api.on("POST /api/assessment/session/:id/report", { json: { ok: true } });
    api.on(SUBMIT, ({ body }) => {
      if (this.offline) return { abort: true };
      this.submitted = true;
      if (this.submitReply) return { json: this.submitReply };
      const answers = Object.fromEntries(Object.entries(this.answers).map(([n, a]) => [QUESTIONS[Number(n)].id, a]));
      return { json: { ...data.result("A", 50, { answers, ...(body as Pick<ReturnType<typeof data.result>, "integrity">) }), saved: true } };
    });
  }

  private state(): TestSessionState {
    const now = Date.now(), deadline = this.deadline + (this.pausedAt ? now - this.pausedAt : 0);
    return {
      sessionId: "session-a", roleId: data.ROLE_ID, form: "A", total: QUESTIONS.length, deadline: new Date(deadline).toISOString(), serverNow: new Date(now).toISOString(),
      unlocked: this.unlocked, answered: Object.keys(this.answers).map(Number), expired: now > deadline, status: this.writing === null ? "ready" : "generating", paused: this.pausedAt !== null,
    };
  }
}

const main = (page: Page) => page.getByRole("main");
/** Next keeps the page before this one in the DOM, hidden */
const seen = (page: Page, text: string | RegExp) => main(page).getByText(text).filter({ visible: true }).first();
const title = (page: Page, name: string | RegExp) => page.getByRole("heading", { level: 1, name });
const question = (page: Page, n: number) => page.getByRole("heading", { name: new RegExp(`Question ${n} of 3`) });
const button = (page: Page, name: string | RegExp) => main(page).getByRole("button", { name });
const mark = (page: Page, name: string | RegExp) => page.getByRole("navigation", { name: "Question navigator" }).getByRole("button", { name });
const startTest = async (page: Page) => { await open(page, "/assessment"); await expect(question(page, 1)).toBeVisible(); };
const openDialog = async (page: Page) => { await button(page, "Submit test").first().click(); return page.getByRole("dialog", { name: "Submit your test?" }); };

test.describe("before the test", () => {
  test("the check page says what is counted and how long the test takes, then starts it", async ({ page, api }) => {
    api.signIn();
    new FakeTest(api);
    await open(page, "/assessment/check");
    await expect(title(page, "Integrity check")).toBeVisible();
    for (const line of ["AI coach and hints", "Leaving this tab or window", "Pasting text into answers"]) await expect(seen(page, line)).toBeVisible();
    await expect(seen(page, /18 questions, takes about 20 minutes/)).toBeVisible();
    await button(page, "I understand, start the test").click();
    await expect(page).toHaveURL(/\/assessment$/);
    await expect(question(page, 1)).toBeVisible();
    expect(api.sent(START)[0].body).toEqual({ form: "A" });
  });

  test("a learner without skills is sent to add them", async ({ page, api }) => {
    api.signIn(data.profile({ confirmedSkills: [] }));
    await page.goto("/assessment/check");
    await expect(page).toHaveURL(/\/cv\?from=test$/);
  });

  for (const path of ["/assessment/check", "/assessment"]) {
    test(`${path} sends a learner without a role to choose one`, async ({ page, api }) => {
      api.signIn(data.profile({ targetRoleId: null }));
      await page.goto(path);
      await expect(page).toHaveURL(/\/roles\?from=test$/);
      expect(api.sent(START)).toHaveLength(0);
    });
  }

  test("a role without questions says that its test is being prepared", async ({ page, api }) => {
    api.signIn().on("GET /api/roles/:id", { json: { ...data.role, hasTest: false } });
    await open(page, "/assessment/check");
    await expect(title(page, "Your test is being prepared")).toBeVisible();
    await expect(button(page, /start the test/)).toHaveCount(0);
  });

  test("a finished baseline can't be taken again", async ({ page, api }) => {
    api.signInWithResults(data.result("A", 50));
    await open(page, "/assessment");
    await expect(title(page, "You already took this")).toBeVisible();
    await expect(main(page).getByRole("link", { name: "See my readiness report" })).toHaveAttribute("href", "/readiness");
    await expect(main(page).getByRole("link", { name: "Go to the re-assessment" })).toHaveAttribute("href", "/reassess");
    await open(page, "/assessment/check");
    await expect(seen(page, "Done. Your score was 50%.")).toBeVisible();
    expect(api.sent(START)).toHaveLength(0);
  });

  test("a baseline scored in an older way is asked for once more", async ({ page, api }) => {
    const old = data.result("A", 50, { scoringVersion: 1 });
    api.signInWithResults(old).on("GET /api/assessment/results", { json: { ...data.results(old), retake: [data.ROLE_ID] } });
    new FakeTest(api);
    await open(page, "/assessment/check");
    await expect(seen(page, "Please take the baseline once more.")).toBeVisible();
    await button(page, "I understand, start the test").click();
    await expect(question(page, 1)).toBeVisible();
  });

  test("with an old baseline, a failed check for an open test can be tried again", async ({ page, api }) => {
    const old = data.result("A", 50, { scoringVersion: 1 });
    api.signInWithResults(old);
    new FakeTest(api);
    api.on("GET /api/assessment/open", { status: 503, json: {} }).on("GET /api/assessment/results", { status: 503, json: {} });
    await open(page, "/assessment");
    await expect(seen(page, /We couldn.t check if you have a test open/)).toBeVisible();
    api.on("GET /api/assessment/open", { json: { open: { roleId: data.ROLE_ID, form: "A" } } }).on("GET /api/assessment/results", { json: { ...data.results(old), retake: [data.ROLE_ID] } });
    await button(page, "Try again").click();
    await expect(question(page, 1)).toBeVisible();
  });

  test("the daily limit for new roles is explained", async ({ page, api }) => {
    const error = "You can start new tests for 3 roles a day.";
    api.signIn().on(START, { status: 429, json: { error } });
    await open(page, "/assessment");
    await expect(seen(page, error)).toBeVisible();
    await expect(main(page).getByRole("link", { name: "Choose a role" })).toBeVisible();
  });

  test("a test that fails to start can be tried again", async ({ page, api }) => {
    api.signIn().on(START, { status: 503, json: { error: "The test is not available right now." } });
    await open(page, "/assessment");
    await expect(main(page).getByRole("alert")).toContainText("The test is not available right now.");
    new FakeTest(api);
    await button(page, "Try again").click();
    await expect(question(page, 1)).toBeVisible();
  });
});

test.describe("during the test", () => {
  let session: FakeTest;
  test.beforeEach(({ api }) => { api.signIn(); session = new FakeTest(api); });

  test("a learner answers every question, hands in and sees the readiness report", async ({ page, api }) => {
    await startTest(page);
    await expect(page.getByRole("timer")).toHaveAccessibleName(/Time left (19|20) minutes/);
    await expect(button(page, "Previous")).toBeDisabled();
    await page.getByRole("radio", { name: "SELECT" }).check();
    await button(page, "Next question").click();
    await expect(question(page, 2)).toBeVisible();
    await page.getByRole("radio", { name: "SUM" }).check();
    await button(page, "Previous").click();
    await expect(page.getByRole("radio", { name: "SELECT" })).toBeChecked();
    await button(page, "Next question").click();
    await expect(page.getByRole("radio", { name: "SUM" })).toBeChecked();
    await button(page, "Next question").click();
    await page.getByRole("textbox", { name: "Your answer" }).fill("The middle value of a sorted list.");
    const dialog = await openDialog(page);
    await expect(dialog).toContainText("All questions are answered.");
    await dialog.getByRole("button", { name: "Submit now" }).click();
    await expect(page).toHaveURL(/\/readiness$/);
    await expect(title(page, "Your readiness report")).toBeVisible();
    expect(session.answers).toEqual({ 0: 0, 1: 0, 2: "The middle value of a sorted list." });
    expect(api.sent(SUBMIT)).toHaveLength(1);
    // Back never shows a frozen test
    await page.goBack();
    await expect(title(page, "You already took this")).toBeVisible();
  });

  test("the dialog counts blank and flagged questions, and Keep working changes nothing", async ({ page, api }) => {
    await startTest(page);
    await page.getByRole("radio", { name: "WHERE" }).check();
    await button(page, "Flag for review").click();
    await expect(mark(page, "Question 1, answered, flagged")).toBeVisible();
    await expect(mark(page, "Question 3, not reached yet")).toBeDisabled();
    const dialog = await openDialog(page);
    await expect(dialog).toContainText("You have 2 unanswered questions");
    await expect(dialog).toContainText("You flagged 1 question for review.");
    await dialog.getByRole("button", { name: "Keep working" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("radio", { name: "WHERE" })).toBeChecked();
    expect(api.sent(SUBMIT)).toHaveLength(0);
  });

  test("a question can be skipped and answered later", async ({ page, api }) => {
    await startTest(page);
    await button(page, "Skip to next question").click();
    await expect(question(page, 2)).toBeVisible();
    expect(api.sent(ANSWER)[0].body).toEqual({ n: 0, answer: null });
    await mark(page, "Question 1").click();
    await page.getByRole("radio", { name: "SELECT" }).check();
    await expect.poll(() => session.answers[0]).toBe(0);
  });

  test("a refresh keeps answers, flags and the clock", async ({ page }) => {
    session.deadline = Date.now() + 12 * MINUTE;
    await startTest(page);
    await page.getByRole("radio", { name: "FROM" }).check();
    await button(page, "Flag for review").click();
    await button(page, "Next question").click();
    await expect(question(page, 2)).toBeVisible();
    await page.reload();
    await expect(question(page, 2)).toBeVisible(); // the first one without an answer
    await expect(page.getByRole("timer")).toHaveAccessibleName(/Time left (09|10|11) minutes/);
    await mark(page, "Question 1, answered, flagged").click();
    await expect(page.getByRole("radio", { name: "FROM" })).toBeChecked();
  });

  test("leaving the window counts once each time, and a paste is counted", async ({ page, api }) => {
    await startTest(page);
    await button(page, "Skip to next question").click();
    await expect(question(page, 2)).toBeVisible();
    await button(page, "Skip to next question").click();
    // An event only: a real paste would use the clipboard of whoever watches the test
    await page.getByRole("textbox", { name: "Your answer" }).dispatchEvent("paste");
    await page.evaluate(() => { for (const e of ["blur", "blur", "focus", "blur", "focus"]) window.dispatchEvent(new Event(e)); });
    await (await openDialog(page)).getByRole("button", { name: "Submit now" }).click();
    await expect(seen(page, /you left the window 2 times and pasted text 1 time\./)).toBeVisible();
    expect(api.sent(SUBMIT)[0].body).toEqual({ integrity: { tabSwitches: 2, pastes: 1 } });
  });

  test("AI help is locked on the test page", async ({ page }) => {
    await startTest(page);
    await expect(seen(page, "AI is off for this test.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Coach", exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Open assistant" })).toHaveCount(0);
    await expect(page.getByRole("complementary", { name: "Assistant sidebar" })).toHaveCount(0);
  });

  test("a problem with a question can be reported without leaving it", async ({ page, api }) => {
    await startTest(page);
    await button(page, "Report this question").click();
    await expect(button(page, "Question reported")).toBeVisible();
    await expect(seen(page, "Thank you. We will check it. Go on with your test.")).toBeVisible();
    expect(api.sent("POST /api/assessment/session/:id/report")[0].body).toEqual({ n: 0 });
  });

  test("the clock pauses while a question is being written, and the question appears by itself", async ({ page }) => {
    session.writing = 1;
    await startTest(page);
    await page.getByRole("radio", { name: "SELECT" }).check();
    await button(page, "Next question").click();
    await expect(seen(page, "Question 2 is being written.")).toBeVisible();
    await expect(page.getByRole("timer")).toHaveAccessibleName(/, paused$/);
    await button(page, "Previous").click();
    await expect(seen(page, /The clock is paused while question 2 is being written/)).toBeVisible();
    session.writing = null;
    await expect(seen(page, /Question 2 is ready\. Your clock is running again/)).toBeVisible();
    await expect(page.getByRole("timer")).not.toHaveAccessibleName(/paused/);
    await button(page, "Next question").click();
    await expect(question(page, 2)).toBeVisible();
  });

  test("near the end the learner can add 5 minutes", async ({ page }) => {
    session.deadline = Date.now() + 4 * MINUTE;
    await startTest(page);
    await button(page, "Add 5 minutes").click();
    await expect(seen(page, /5 minutes added\. You have about \d minutes left\./)).toBeVisible();
    await expect(page.getByRole("timer")).toHaveAccessibleName(/Time left 0[78] minutes/);
  });

  test("when the time runs out the test hands itself in with the saved answers", async ({ page, api }) => {
    await startTest(page);
    session.deadline = Date.now() + 2_000; // the page hears it with the next saved answer
    await page.getByRole("radio", { name: "SELECT" }).check();
    await expect(page).toHaveURL(/\/readiness\?ended=time$/);
    await expect(seen(page, /Your time ran out, so we handed in your test for you\. You had answered 1 of 18 questions/)).toBeVisible();
    expect(api.sent(SUBMIT)).toHaveLength(1);
  });

  test("a time that runs out offline is handed in after the connection is back", async ({ page }) => {
    await startTest(page);
    session.deadline = Date.now() + 5_000;
    await page.getByRole("radio", { name: "SELECT" }).check();
    await expect.poll(() => session.answers[0]).toBe(0);
    session.offline = true;
    await expect(main(page).getByRole("alert")).toContainText("You seem to be offline.");
    expect(session.submitted).toBe(false);
    session.offline = false;
    await expect(page).toHaveURL(/\/readiness\?ended=time$/);
  });

  test("without a connection the answer stays on the page, nothing is handed in, and it is saved later", async ({ page, api }) => {
    await startTest(page);
    session.offline = true;
    await page.getByRole("radio", { name: "SELECT" }).check();
    await expect(main(page).getByRole("alert")).toContainText("Your answer to question 1 is not saved yet. We keep trying");
    const dialog = await openDialog(page);
    await dialog.getByRole("button", { name: "Submit now" }).click();
    await expect(dialog.getByRole("alert")).toContainText("Your test is not handed in, because your answer to question 1 is not saved yet.");
    expect(api.sent(SUBMIT)).toHaveLength(0);
    await dialog.getByRole("button", { name: "Keep working" }).click();
    session.offline = false;
    await expect.poll(() => session.answers[0], { timeout: 15_000 }).toBe(0);
    await expect(main(page).getByRole("alert")).toHaveCount(0);
    await expect(page.getByRole("radio", { name: "SELECT" })).toBeChecked();
  });
});

test.describe("after handing in", () => {
  test("the report opens by itself once the written answers are marked", async ({ page, api }) => {
    api.signIn();
    const session = new FakeTest(api);
    session.submitReply = { waiting: true };
    let marked = false;
    api.on("GET /api/assessment/results", () => ({ json: marked ? data.results(data.result("A", 50)) : { ...data.results(), waiting: session.submitted ? [{ roleId: data.ROLE_ID, form: "A" }] : [] } }));
    await startTest(page);
    await (await openDialog(page)).getByRole("button", { name: "Submit now" }).click();
    await expect(title(page, "Your test is saved")).toBeVisible();
    marked = true;
    await expect(title(page, "Your readiness report")).toBeVisible();
  });

  test("a learner who may be in danger sees the help message before the result", async ({ page, api }) => {
    api.signIn();
    new FakeTest(api).submitReply = { ...data.result("A", 50), saved: true, reply: "You deserve support from a real person." };
    await startTest(page);
    await (await openDialog(page)).getByRole("button", { name: "Submit now" }).click();
    const message = page.getByRole("region", { name: "Message for you" });
    await expect(message).toContainText("You deserve support from a real person.");
    await message.getByRole("button", { name: "Go on to my result" }).click();
    await expect(title(page, "Your readiness report")).toBeVisible();
  });
});
