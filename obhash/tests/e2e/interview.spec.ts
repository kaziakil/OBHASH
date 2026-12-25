import type { Page } from "@playwright/test";
import type { InterviewListItem, InterviewMode, InterviewSession } from "../../store/types";
import { data, expect, open, test, type FakeApi } from "./fixtures";

const ID = "0190a000-0000-7000-8000-0000000000b1";
const POINTS = ["Says what the data was", "Names the tool", "Explains the result", "Says what you learned"];
const MET = [true, true, false, false];
const PROMPTS = ["Tell me about yourself.", "Describe a data project.", "How do you check your work?", "How do you explain a chart?", "Why this job?"];
const LIST = "GET /api/interview", START = "POST /api/interview", ANSWER = "POST /api/interview/:id/answer";

/** One interview in memory. `marked`: how many answers are marked already. */
function fakeInterview(api: FakeApi, { marked = 0, mode = "text" }: { marked?: number; mode?: InterviewMode } = {}) {
  let listed = marked > 0;
  const session: InterviewSession = {
    id: ID, roleId: data.ROLE_ID, mode, questions: PROMPTS.map((prompt, n) => ({ n, prompt })), scorePct: null,
    turns: Object.fromEntries(PROMPTS.slice(0, marked).map((_, n) => [n, { met: MET, points: POINTS }])),
  };
  const count = () => Object.keys(session.turns).length;
  const item = (): InterviewListItem => ({ id: ID, roleId: data.ROLE_ID, roleTitle: data.role.title, mode, startedAt: "2026-12-01T09:00:00.000Z", marked: count(), total: PROMPTS.length, scorePct: session.scorePct });
  const mark = (body: unknown) => {
    const { n } = body as { n: number };
    session.turns[n] = { met: MET, points: POINTS };
    if (count() === PROMPTS.length) session.scorePct = 50;
    return { json: { n, points: POINTS.map((text, i) => ({ text, met: MET[i], quote: i === 0 ? "sales of a small shop" : null })), tip: "Say what changed after your work.", score: 2, scorePct: session.scorePct } };
  };
  api.on(LIST, () => ({ json: { interviews: listed ? [item()] : [], nextStartAt: null } }));
  api.on(START, () => { listed = true; return { json: session }; });
  api.on("GET /api/interview/:id", () => ({ json: session }));
  api.on(ANSWER, ({ body }) => mark(body));
  return { mark };
}

const main = (page: Page) => page.getByRole("main");
const seen = (page: Page, text: string | RegExp, exact = false) => main(page).getByText(text, { exact }).filter({ visible: true }).first();
const button = (page: Page, name: string | RegExp) => main(page).getByRole("button", { name });
const link = (page: Page, name: string) => main(page).getByRole("link", { name });
const box = (page: Page, n: number) => main(page).getByRole("textbox", { name: `Your answer (question ${n} of 5)` });
const answer = async (page: Page, n: number, text = "I cleaned the sales of a small shop in Excel.") => { await box(page, n).fill(text); await button(page, "Send answer").click(); };
const begin = async (page: Page) => { await open(page, "/interview"); await button(page, "Start interview").click(); await expect(box(page, 1)).toBeVisible(); };

test.beforeEach(({ api }) => { api.signInWithResults(data.result("A", 50)); });

test("a learner answers 5 questions and sees feedback on each, then the score", async ({ page, api }) => {
  fakeInterview(api);
  await begin(page);
  expect(api.sent(START)[0].body).toEqual({ roleId: data.ROLE_ID, mode: "text" });
  await expect(button(page, "Send answer")).toBeDisabled();
  await answer(page, 1);
  await expect(seen(page, "2 of 4 points covered", true)).toBeVisible();
  await expect(seen(page, "You said: “sales of a small shop”")).toBeVisible();
  await expect(seen(page, "Missing: Explains the result")).toBeVisible();
  await expect(seen(page, "Tip: Say what changed after your work.")).toBeVisible();
  for (const n of [2, 3, 4, 5]) {
    await expect(seen(page, PROMPTS[n - 1])).toBeVisible();
    await expect(box(page, n)).toHaveValue("");
    await answer(page, n);
  }
  const summary = page.getByRole("region", { name: "Interview summary" });
  await expect(summary).toContainText("50%");
  await expect(summary).toContainText("10 of 20 points covered");
  await expect(summary.getByRole("link", { name: "Back to my path" })).toHaveAttribute("href", "/path");
  expect(api.sent(ANSWER).map((c) => (c.body as { n: number }).n)).toEqual([0, 1, 2, 3, 4]);
  await summary.getByRole("button", { name: "All my interviews" }).click();
  await expect(button(page, /^See points of the text interview/)).toBeVisible();
});

test("an unfinished interview goes on at the next question, without the old answers", async ({ page, api }) => {
  fakeInterview(api, { marked: 2 });
  await open(page, "/interview");
  await expect(seen(page, /2 of 5 answers are marked\./)).toBeVisible();
  await button(page, "Continue interview").click();
  await expect(box(page, 3)).toBeVisible();
  await expect(main(page).getByText("You answered this before. The answer is not saved.")).toHaveCount(2);
  expect(api.sent(START)).toHaveLength(0);
});

test("after the last interview in 24 hours it says when the next one can start", async ({ page, api }) => {
  api.on(LIST, { json: { interviews: [], nextStartAt: new Date(Date.now() + 3_600_000).toISOString() } });
  await open(page, "/interview");
  await expect(seen(page, /you have used all of them\. You can start the next one after/)).toBeVisible();
  await expect(button(page, "Start interview")).toHaveCount(0);
  await expect(link(page, "learning path")).toHaveAttribute("href", "/path");
});

test("at the limit without a baseline it points to the baseline test", async ({ page, api }) => {
  api.signIn().on("GET /api/assessment/results", { json: data.results() }).on("GET /api/path/:roleId", { json: data.path({ hasBaseline: false, skills: [], modules: [] }) })
    .on(LIST, { json: { interviews: [], nextStartAt: new Date(Date.now() + 3_600_000).toISOString() } });
  await open(page, "/interview");
  await expect(link(page, "baseline test")).toHaveAttribute("href", "/assessment/check");
});

test("a busy AI leaves the feedback waiting, and the learner can ask for it later", async ({ page, api }) => {
  const { mark } = fakeInterview(api);
  api.on(ANSWER, { status: 503, json: { error: "The AI is busy. Try again in a minute." } });
  await begin(page);
  await answer(page, 1);
  await expect(seen(page, "Feedback is waiting", true)).toBeVisible();
  await expect(box(page, 2)).toBeVisible(); // the learner can go on
  await button(page, "Get feedback").click();
  await expect(seen(page, "The AI is busy. Try again in a minute.")).toBeVisible();
  api.on(ANSWER, ({ body }) => mark(body));
  await button(page, "Get feedback").click();
  await expect(seen(page, "2 of 4 points covered", true)).toBeVisible();
  await expect(button(page, "Get feedback")).toHaveCount(0);
});

test("an answer refused during an open test stays in the box", async ({ page, api }) => {
  fakeInterview(api);
  const error = "You have a test open. Finish it first, then practice here.";
  api.on(ANSWER, { status: 403, json: { error } });
  await begin(page);
  await answer(page, 1, "My answer");
  await expect(main(page).getByRole("alert").filter({ hasText: error })).toBeVisible();
  await expect(box(page, 1)).toHaveValue("My answer");
});

test("a serious message gets the fixed reply, and the question stays open", async ({ page, api }) => {
  fakeInterview(api);
  api.on(ANSWER, { json: { n: 0, concern: true, reply: "You deserve support from a real person." } });
  await begin(page);
  await answer(page, 1, "A made-up serious message");
  await expect(page.getByRole("region", { name: "Message for you" })).toContainText("You deserve support from a real person.");
  await expect(box(page, 1)).toHaveValue("");
  await expect(main(page).getByText("A made-up serious message")).toHaveCount(0);
});

test("an answer that is too long can't be sent", async ({ page, api }) => {
  fakeInterview(api);
  await begin(page);
  await box(page, 1).fill("a".repeat(2_001));
  await expect(seen(page, "2,001 of 2,000 characters, 1 too many")).toBeVisible();
  await expect(button(page, "Send answer")).toBeDisabled();
});

test("an interview that can't start says why and can be tried again", async ({ page, api }) => {
  fakeInterview(api);
  api.on(START, { status: 503, json: { error: "We couldn't write your questions. Try again." } });
  await open(page, "/interview");
  await button(page, "Start interview").click();
  await expect(main(page).getByRole("alert")).toContainText("We couldn't write your questions. Try again.");
  fakeInterview(api);
  await button(page, "Start interview").click();
  await expect(box(page, 1)).toBeVisible();
});

test("earlier interviews that fail to load can be tried again", async ({ page, api }) => {
  api.on(LIST, { status: 503, json: { error: "Not available." } });
  await open(page, "/interview");
  await expect(seen(page, /We couldn.t load your earlier interviews/)).toBeVisible();
  api.on(LIST, { json: { interviews: [], nextStartAt: null } });
  await button(page, "Try again").click();
  await expect(seen(page, "None yet. Your scores will be listed here.")).toBeVisible();
});

test("without a role it asks for one", async ({ page, api }) => {
  api.signIn(data.profile({ targetRoleId: null }));
  await open(page, "/interview");
  await expect(link(page, "Choose a role")).toHaveAttribute("href", "/roles");
  await expect(button(page, "Start interview")).toHaveCount(0);
});

test("text, voice and video can be chosen, and an interview goes on in its own mode", async ({ page, api }) => {
  fakeInterview(api, { marked: 1, mode: "voice" });
  await open(page, "/interview");
  const modes = page.getByRole("navigation", { name: "Interview mode" });
  await expect(modes.getByRole("link", { name: "Text" })).toHaveAttribute("aria-current", "page");
  await expect(modes.getByRole("link", { name: "Video" })).toHaveAttribute("href", "/video-interview");
  await link(page, "Continue in voice").click();
  await expect(page.getByRole("heading", { level: 1, name: "Voice mock interview" })).toBeVisible();
  await expect(button(page, "Continue interview")).toBeVisible();
});
