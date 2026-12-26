import type { Page } from "@playwright/test";
import type { CvResult } from "../../app/api/cv/route";
import { data, expect, open, test, type FakeApi } from "./fixtures";

const CV_TEXT = "Nadia Rahman, nadia@example.com. Bachelor of Statistics. I wrote SQL reports and built Excel dashboards for a small shop.";
const cv: CvResult = {
  name: "Nadia R.", education: "Bachelor's degree", status: "graduate",
  skills: [
    { id: "sql", evidence: "I wrote SQL reports", confidence: "high" },
    { id: "excel", evidence: "built Excel dashboards", confidence: "medium" },
    { id: "statistics", evidence: "Bachelor of Statistics", confidence: "low" },
  ],
  profile: { headline: "Statistics graduate", experience: [{ title: "Assistant", company: "Shop", start: "2025", end: "2026", summary: "Reports" }], education: [], allSkills: ["SQL", "Excel"], certifications: [], languages: [] },
};

const heading = (page: Page, name: string) => page.getByRole("heading", { level: 1, name });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const radio = (page: Page, name: string) => page.getByRole("radio", { name, exact: true });

/** A new account that has just said it is 16 or older */
async function start(page: Page) {
  await open(page, "/onboarding");
  await button(page, "I am 16 or older").click();
  await expect(heading(page, "Start with your CV")).toBeVisible();
}
const agree = (page: Page) => page.getByRole("checkbox", { name: /^I agree that OBHASH may read my CV/ }).check();
async function paste(page: Page, text = CV_TEXT) {
  await button(page, "Paste the text").click();
  await page.getByRole("textbox", { name: "CV text" }).fill(text);
}
const canRead = (api: FakeApi) => api.on("PUT /api/cv/consent", { json: { ok: true, version: null } }).on("POST /api/cv", { json: cv });
async function skipCv(page: Page) {
  await button(page, "I don't have a CV").click();
  await expect(heading(page, "Welcome to OBHASH")).toBeVisible();
}
async function aboutYou(page: Page) {
  await page.getByLabel("Highest education").selectOption("Diploma");
  await radio(page, "Student").click();
  await button(page, "Continue").click();
  await expect(heading(page, "What are you aiming for?")).toBeVisible();
}
async function chooseRole(page: Page) {
  await page.getByRole("combobox", { name: "Target role" }).click();
  await page.getByRole("option", { name: data.role.title }).click();
}

test.beforeEach(({ api }) => {
  api.signIn(null);
  api.on("GET /api/account/ai-text", { json: { chats: "on" } }); // asked by the chat after the last step; the shared fake API has no answer for it
});

test("a learner with a CV keeps some skills, checks the details and lands in the chat", async ({ page, api }) => {
  canRead(api);
  await start(page);
  await expect(page.getByText("Step 1 of 3")).toBeVisible();
  await page.getByLabel("CV file", { exact: true }).setInputFiles({ name: "cv.txt", mimeType: "text/plain", buffer: Buffer.from(CV_TEXT) });
  await expect(button(page, "Remove file")).toBeVisible();
  const keep = page.getByRole("checkbox", { name: "Also keep my file" });
  await expect(page.getByRole("checkbox", { name: /^I agree/ })).toBeChecked(); // both start ticked in onboarding
  await expect(keep).toBeChecked();
  await page.getByRole("checkbox", { name: /^I agree/ }).uncheck();
  await expect(button(page, "Read my CV")).toBeDisabled(); // not without consent
  await agree(page);
  await keep.uncheck();
  await button(page, "Read my CV").click();

  await expect(heading(page, "We found 3 skills")).toBeFocused();
  const found = page.getByRole("list", { name: "Skills found in your CV" });
  await expect(found.getByRole("checkbox", { name: /Statistics.*Only hinted/ })).not.toBeChecked();
  const sent = api.sent("POST /api/cv")[0].body as { text: string; consent: boolean };
  expect(sent).toMatchObject({ consent: true, text: expect.stringContaining("SQL reports") });
  expect(sent.text).not.toContain(data.USER.email);
  expect(api.sent("POST /api/cv/file")).toHaveLength(0); // keeping the file is a separate choice

  await found.getByRole("checkbox", { name: /Excel.*Mentioned/ }).uncheck();
  await button(page, "Keep 1 skill and continue").click();
  await expect(heading(page, "Check your details")).toBeVisible();
  await expect(page.getByText("kept 1 skill.")).toBeVisible();
  await expect(page.getByLabel("Your name")).toHaveValue(data.USER.name); // the Google name wins over the one in the CV
  await expect(page.getByLabel("Highest education")).toHaveValue("Bachelor's degree");
  await expect(radio(page, "Fresh graduate")).toBeChecked();
  await button(page, "Continue").click();

  await expect(page.getByText("Step 3 of 3")).toBeVisible();
  await chooseRole(page);
  await radio(page, "5 hours").click();
  await button(page, "Finish and start").click();
  await expect(page).toHaveURL("/chat");
  await expect(page.getByRole("link", { name: "Start the test" })).toHaveAttribute("href", "/assessment/check");
  await expect.poll(() => api.sent("PUT /api/profile").at(-1)?.body).toMatchObject({
    profile: { name: data.USER.name, status: "graduate", education: "Bachelor's degree", weeklyHours: 5 },
    targetRoleId: data.ROLE_ID, ageConfirmed: true, cvConsent: true, confirmedSkills: [{ skillId: "sql", confidence: "high", evidence: "I wrote SQL reports" }],
  });
});

test("a learner without a CV finishes and is pointed at adding skills", async ({ page, api }) => {
  await start(page);
  await skipCv(page);
  await expect(page.getByLabel("Your name")).toHaveValue(data.USER.name);
  await page.getByLabel("Your name").fill("Nadia");
  await aboutYou(page);
  await chooseRole(page);
  await radio(page, "2 hours").click();
  await button(page, "Finish and start").click();
  await expect(page).toHaveURL("/chat");
  await expect(page.getByRole("link", { name: "Add your skills" })).toHaveAttribute("href", "/cv");
  await expect.poll(() => api.sent("PUT /api/profile").at(-1)?.body).toMatchObject({
    profile: { name: "Nadia", status: "student", education: "Diploma", weeklyHours: 2 }, targetRoleId: data.ROLE_ID, cvConsent: false, confirmedSkills: [],
  });
  await page.goto("/onboarding"); // done once
  await expect(page).toHaveURL("/chat");
});

test("missing answers are named on both forms, and focus goes to the first one", async ({ page, api }) => {
  await start(page);
  await skipCv(page);
  await page.getByLabel("Your name").fill("N");
  await button(page, "Continue").click();
  for (const text of ["Enter your name.", "Choose your education level.", "Pick the one closest to you."]) await expect(page.getByText(text)).toBeVisible();
  await expect(page.getByLabel("Your name")).toBeFocused();
  await page.getByLabel("Your name").fill("Nadia");
  await expect(page.getByText("Enter your name.")).toBeHidden();
  await aboutYou(page);
  await button(page, "Finish and start").click();
  await expect(page.getByText("Choose a target role.")).toBeVisible();
  await expect(page.getByText("Choose your weekly time.")).toBeVisible();
  await expect(page).toHaveURL("/onboarding");
  expect(api.sent("PUT /api/profile")).toHaveLength(0);
});

test("going back keeps the answers and the CV result", async ({ page, api }) => {
  canRead(api);
  await start(page);
  await paste(page);
  await agree(page);
  await button(page, "Read my CV").click();
  await button(page, "Keep 2 skills and continue").click();
  await expect(heading(page, "Check your details")).toBeVisible();
  await page.getByLabel("Your name").fill("Nadia Changed");
  await button(page, "Continue").click();
  await expect(heading(page, "What are you aiming for?")).toBeVisible();
  await button(page, "Back").click();
  await expect(page.getByLabel("Your name")).toHaveValue("Nadia Changed");
  await button(page, "Back").click();
  await expect(heading(page, "We found 3 skills")).toBeVisible();
  await button(page, "Try another CV").click();
  await expect(heading(page, "Start with your CV")).toBeVisible();
  expect(api.sent("POST /api/cv")).toHaveLength(1);
});

test("a refresh keeps the step and everything typed", async ({ page }) => {
  await start(page);
  await skipCv(page);
  await page.getByLabel("Your name").fill("Nadia Typed");
  await page.getByLabel("Highest education").selectOption("Diploma");
  await radio(page, "Working").click();
  await page.reload();
  await expect(page.getByText("Step 2 of 3")).toBeVisible();
  await expect(page.getByLabel("Your name")).toHaveValue("Nadia Typed");
  await expect(page.getByLabel("Highest education")).toHaveValue("Diploma");
  await expect(radio(page, "Working")).toBeChecked();
});

test("a short text can't be read, and the page says what is missing", async ({ page }) => {
  await start(page);
  await paste(page, "I know some Excel.");
  await agree(page);
  await expect(page.getByText("Paste a bit more to continue.")).toBeVisible();
  await expect(button(page, "Read my CV")).toBeDisabled();
  await page.getByRole("textbox", { name: "CV text" }).fill(CV_TEXT);
  await expect(page.getByText(`${CV_TEXT.length} characters`)).toBeVisible();
  await expect(button(page, "Read my CV")).toBeEnabled();
});

test("a file of the wrong type or size gets a clear message and is not sent", async ({ page, api }) => {
  await start(page);
  const file = page.getByLabel("CV file", { exact: true });
  await file.setInputFiles({ name: "big.txt", mimeType: "text/plain", buffer: Buffer.alloc(4_600_000, "a") });
  await expect(page.getByText("That file is over 4.5 MB. Try a smaller file, or paste the text instead.")).toBeVisible();
  await file.setInputFiles({ name: "photo.png", mimeType: "image/png", buffer: Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(100)]) });
  await agree(page);
  await button(page, "Read my CV").click();
  await expect(page.getByText("Use a PDF, Word (.docx) or text file, or paste the text instead.")).toBeVisible();
  expect(api.sent("POST /api/cv")).toHaveLength(0);
});

test("a lost connection while reading can be tried again", async ({ page, api }) => {
  canRead(api).on("POST /api/cv", { abort: true });
  await start(page);
  await paste(page);
  await agree(page);
  await button(page, "Read my CV").click();
  await expect(page.getByText(/^Reading took too long or the connection dropped\./)).toBeVisible();
  await expect(page.getByRole("textbox", { name: "CV text" })).toHaveValue(CV_TEXT);
  canRead(api);
  await button(page, "Read my CV").click();
  await expect(heading(page, "We found 3 skills")).toBeVisible();
});

test("a text without skills or work leaves a way on", async ({ page, api }) => {
  canRead(api).on("POST /api/cv", { json: { ...cv, skills: [], profile: { ...cv.profile, experience: [], allSkills: [] } } });
  await start(page);
  await paste(page);
  await agree(page);
  await button(page, "Read my CV").click();
  await expect(page.getByText(/^We couldn't find skills or work history in this CV\./)).toBeVisible();
  await skipCv(page);
});
