import type { Page } from "@playwright/test";
import type { PathModule } from "../../store/types";
import { data, expect, open, test } from "./fixtures";

const PATH = "GET /api/path/:roleId";
const stat = (page: Page, label: string) => page.getByRole("complementary", { name: "Your progress" }).getByText(label, { exact: true }).locator("..");
const nextStep = (page: Page) => page.getByRole("region", { name: "Next step" });
async function journey(page: Page, ...states: string[]) {
  const steps = page.getByRole("region", { name: "Your journey" }).getByRole("listitem");
  for (const [i, state] of states.entries()) await expect(steps.nth(i)).toContainText(state);
}
const [first, second] = data.path().modules;
const done = (change: Partial<PathModule> = {}): PathModule => ({ ...first, passed: true, seconds: 1800, doneAt: "2026-11-10T00:00:00.000Z", ...change });

test.beforeEach(({ api }) => {
  api.on(PATH, { json: data.path({ hasBaseline: false, skills: [], modules: [], needed: 0 }) }); // before the baseline
});

test("a new learner sees no score and is led to the baseline", async ({ page, api }) => {
  api.signIn();
  await open(page, "/dashboard");
  await expect(page.getByRole("heading", { level: 1, name: "Welcome, Nadia" })).toBeVisible();
  await expect(page.getByText("Target role · Junior Data Analyst")).toBeVisible();
  await expect(nextStep(page)).toContainText("Take the baseline test");
  await expect(nextStep(page).getByRole("link", { name: "Continue" })).toHaveAttribute("href", "/assessment/check");
  await expect(stat(page, "Readiness")).toContainText("Not yet");
  await expect(page.getByText("Take the baseline test to see your roadmap.")).toBeVisible();
  await expect(page.getByText("Your weekly chart appears once you have a path.")).toBeVisible();
  await journey(page, "Now", "Later", "Later");
});

test("a learner without a role is asked to pick one", async ({ page, api }) => {
  api.signIn(data.profile({ targetRoleId: null }));
  await open(page, "/dashboard");
  await expect(page.getByText("No target role yet")).toBeVisible();
  await expect(page.getByRole("main").getByRole("link", { name: "Pick a target role" })).toHaveAttribute("href", "/roles");
  await expect(nextStep(page).getByRole("link", { name: "Continue" })).toHaveAttribute("href", "/roles");
});

test("after the baseline the page shows readiness, lessons and study time", async ({ page, api }) => {
  api.signInWithResults(data.result("A", 50)).on(PATH, { json: data.path({ modules: [done(), second] }) });
  await open(page, "/dashboard");
  await expect(stat(page, "Readiness")).toContainText("41"); // 40% of a 27% skill match and 60% of a test score of 50
  await expect(stat(page, "Readiness")).toContainText("From your baseline test");
  await expect(stat(page, "Lessons done")).toContainText("1 / 2");
  await expect(stat(page, "Time spent")).toContainText("30 min");
  await expect(page.getByRole("img", { name: "Hours per week: week 1, 0.5. Goal 5 hours." })).toBeVisible();
  await expect(nextStep(page)).toContainText("Continue your learning path");
  await expect(nextStep(page)).toContainText("1 of 2 lessons done before the re-assessment");
  const map = page.getByRole("group", { name: "Your roadmap" });
  await expect(map.getByRole("link", { name: /Baseline test/ })).toContainText("Done");
  await expect(map.getByRole("link", { name: /Read rows with SELECT/ })).toContainText("done");
  await expect(map.getByRole("link", { name: /Re-assessment/ })).toContainText("Not started");
  await journey(page, "Done", "Now", "Later");
});

test("with enough lessons done, the re-assessment is next", async ({ page, api }) => {
  api.signInWithResults(data.result("A", 50)).on(PATH, { json: data.path({ modules: [done(), { ...second, doneAt: "2026-11-11T00:00:00.000Z" }], unlocked: true }) });
  await open(page, "/dashboard");
  await expect(nextStep(page).getByRole("link", { name: "Continue" })).toHaveAttribute("href", "/reassess");
  await journey(page, "Done", "Done", "Now");
});

test("after the re-test the newer score counts, with the older one beside it", async ({ page, api }) => {
  api.signInWithResults(data.result("A", 50), data.result("B", 80)).on(PATH, { json: data.path({ modules: [done()], unlocked: true }) });
  await open(page, "/dashboard");
  await expect(stat(page, "Readiness")).toContainText("59");
  await expect(stat(page, "Readiness")).toContainText("It was 41 at your baseline test");
  await expect(nextStep(page)).toContainText("See your uplift report");
  await expect(nextStep(page).getByRole("link", { name: "Continue" })).toHaveAttribute("href", "/uplift");
  await journey(page, "Done", "Done", "Now");
});

test("scores marked in different ways are not compared", async ({ page, api }) => {
  api.signInWithResults(data.result("A", 50, { scoringVersion: 1 }), data.result("B", 80)).on(PATH, { json: data.path({ modules: [done()], unlocked: true }) });
  await open(page, "/dashboard");
  await expect(stat(page, "Readiness")).toContainText("From your re-assessment");
  await expect(stat(page, "Readiness")).not.toContainText("It was");
});

test("a reflection is saved, and a failed save keeps the text", async ({ page, api }) => {
  let reflection = "";
  api.signInWithResults(data.result("A", 50)).on(PATH, () => ({ json: data.path({ modules: [done({ reflection }), second] }) }))
    .on("PUT /api/path/progress", { status: 500, json: { error: "We couldn't save this. Try again." } });
  await open(page, "/dashboard");
  const notes = page.getByRole("region", { name: "Your latest reflections" }), note = notes.getByRole("textbox", { name: first.title }), save = notes.getByRole("button", { name: "Save reflection" });
  await expect(save).toBeDisabled();
  await note.fill("SELECT picks the columns.");
  await save.click();
  await expect(notes.getByRole("alert")).toHaveText("We couldn't save this. Try again.");
  await expect(note).toHaveValue("SELECT picks the columns.");
  api.on("PUT /api/path/progress", ({ body }) => { reflection = (body as { reflection: string }).reflection; return { json: { ok: true } }; });
  await save.click();
  await expect(notes.getByRole("button", { name: "Saved" })).toBeDisabled();
  expect(api.sent("PUT /api/path/progress").at(-1)!.body).toEqual({ lessonId: first.id, reflection: "SELECT picks the columns." });
});

test("a path that could not be loaded is not shown as an empty one", async ({ page, api }) => {
  api.signInWithResults(data.result("A", 50)).on(PATH, { status: 500, json: { error: "Down." } });
  await open(page, "/dashboard");
  await expect(page.getByText("load your roadmap. Open your")).toBeVisible();
  await expect(stat(page, "Lessons done")).toContainText("–");
});
