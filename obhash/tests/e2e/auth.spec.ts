import type { Page } from "@playwright/test";
import { data, expect, open, test, type FakeApi } from "./fixtures";

const CHAT = "Your OBHASH guide";
const heading = (page: Page, name: string) => page.getByRole("heading", { level: 1, name });
const google = (page: Page) => page.getByRole("button", { name: "Continue with Google" });
/** The page answers clicks once it has asked who is signed in. */
async function openSignIn(page: Page, api: FakeApi, path = "/sign-in") {
  await open(page, path);
  await expect.poll(() => api.sent("GET /api/auth/get-session").length).toBeGreaterThan(0);
}

// The chat line asks this on every learner page, and the shared fake API has no answer for it.
test.beforeEach(({ api }) => { api.on("GET /api/account/ai-text", { json: { chats: "on" } }); });

test.describe("sign-in page", () => {
  test("is ready at once and links to the terms and the privacy notice", async ({ page, api }) => {
    await openSignIn(page, api);
    await expect(heading(page, "Sign in to OBHASH")).toBeVisible();
    await expect(google(page)).toBeEnabled();
    const main = page.getByRole("main");
    await expect(main.getByRole("link", { name: "terms" })).toHaveAttribute("href", "/terms");
    await expect(main.getByRole("link", { name: "privacy notice" })).toHaveAttribute("href", "/privacy");
  });

  test("asks for Google once and follows the address it gets back", async ({ page, api }) => {
    let answer = () => {};
    const wait = new Promise<void>((done) => { answer = done; });
    api.on("POST /api/auth/sign-in/social", async () => { await wait; return { json: { url: "/terms", redirect: true } }; }); // a local page stands in for Google
    await openSignIn(page, api);
    await google(page).click();
    const busy = page.getByRole("button", { name: "Redirecting to Google…" });
    await expect(busy).toBeDisabled();
    await busy.click({ force: true });
    answer();
    await expect(page).toHaveURL("/terms");
    expect(api.sent("POST /api/auth/sign-in/social")).toHaveLength(1);
    expect(api.sent("POST /api/auth/sign-in/social")[0].body).toMatchObject({ provider: "google", callbackURL: expect.stringContaining("/chat") });
  });

  test("says that sign-in failed and can be used again", async ({ page, api }) => {
    api.on("POST /api/auth/sign-in/social", { abort: true });
    await openSignIn(page, api);
    await google(page).click();
    await expect(page.getByText("Google sign-in failed. Try again.")).toBeVisible();
    await expect(google(page)).toBeEnabled();
  });

  test("never shows the error text that comes in the address", async ({ page, api }) => {
    await openSignIn(page, api, "/sign-in?error=call-this-number");
    await expect(page.getByText("Google sign-in failed. Try again.")).toBeVisible();
    await expect(page.getByText("call-this-number")).toHaveCount(0);
  });

  test("sends a signed-in learner to the chat", async ({ page, api }) => {
    api.signIn();
    await page.goto("/sign-in");
    await expect(page).toHaveURL("/chat");
    await expect(heading(page, CHAT)).toBeVisible();
  });

  test("sends a new account to onboarding", async ({ page, api }) => {
    api.signIn(null);
    await page.goto("/sign-in");
    await expect(page).toHaveURL("/onboarding");
    await expect(heading(page, "Are you 16 or older?")).toBeVisible();
  });
});

for (const path of ["/chat", "/dashboard", "/cv", "/roles", "/assessment", "/reassess", "/path", "/coach", "/interview", "/uplift", "/portfolio", "/profile", "/settings", "/onboarding"]) {
  test(`a visitor who opens ${path} is sent to sign-in`, async ({ page, api }) => {
    await page.goto(path);
    await expect(page).toHaveURL("/sign-in");
    await expect(heading(page, "Sign in to OBHASH")).toBeVisible();
    expect(api.sent("GET /api/profile")).toHaveLength(0);
  });
}

test("signing out goes home, clears this browser and closes the private pages", async ({ page, api }) => {
  api.signIn();
  await open(page, "/chat");
  if (page.viewportSize()!.width < 768) await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("banner").getByRole("link", { name: "Log in" })).toBeVisible();
  expect(api.sent("POST /api/auth/sign-out")).toHaveLength(1);
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))).not.toContain(data.USER.name);
  await page.goto("/chat");
  await expect(page).toHaveURL("/sign-in");
});

test.describe("closed account", () => {
  test.beforeEach(({ api }) => { api.signIn().on("GET /api/profile", { json: { profile: null, closed: true, cvFile: null } }); });

  test("shows only the ways to reopen, download, delete or sign out", async ({ page }) => {
    await open(page, "/dashboard");
    await expect(heading(page, "Your account is closed")).toBeVisible();
    for (const name of ["Reopen my account", "Download my data", "Delete my CV and data", "Sign out"]) await expect(page.getByRole("button", { name })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Main" })).toHaveCount(0);
  });

  test("opens again with the saved profile", async ({ page, api }) => {
    api.on("DELETE /api/account/close", () => { api.on("GET /api/profile", { json: { profile: data.profile() } }); return { json: { ok: true } }; });
    await open(page, "/dashboard");
    await page.getByRole("button", { name: "Reopen my account" }).click();
    await expect(page).toHaveURL("/chat");
    await expect(heading(page, CHAT)).toBeVisible();
  });

  test("stays closed with a message when reopening fails", async ({ page, api }) => {
    api.on("DELETE /api/account/close", { status: 503, json: { error: "Down." } });
    await open(page, "/dashboard");
    await page.getByRole("button", { name: "Reopen my account" }).click();
    await expect(page.getByText("We couldn't reopen your account. Try again.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Reopen my account" })).toBeEnabled();
  });
});

test.describe("age question", () => {
  test.beforeEach(({ api }) => { api.signIn(data.profile({ ageConfirmed: false })); });

  test("comes before the app, and the answer is saved", async ({ page, api }) => {
    await open(page, "/chat");
    await expect(heading(page, "Are you 16 or older?")).toBeVisible();
    await page.getByRole("button", { name: "I am 16 or older" }).click();
    await expect(heading(page, CHAT)).toBeVisible();
    await expect.poll(() => api.sent("PUT /api/profile").at(-1)?.body).toMatchObject({ ageConfirmed: true });
  });

  test("keeps a younger learner out, with a way to delete, leave or go back", async ({ page, api }) => {
    await open(page, "/chat");
    await page.getByRole("button", { name: "I am under 16" }).click();
    await expect(heading(page, "You can't use OBHASH yet")).toBeFocused();
    await expect(page.getByRole("button", { name: "Delete my CV and data" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
    await page.getByRole("button", { name: "Go back" }).click();
    await expect(heading(page, "Are you 16 or older?")).toBeVisible();
    expect(api.sent("PUT /api/profile")).toHaveLength(0);
  });
});

test.describe("CV consent asked again", () => {
  const saved = data.profile({ cvConsent: true, askConsent: true });
  const version = "1760000000000.1.0.1760000000001";
  test.beforeEach(({ api }) => { api.signIn(saved); });

  test("opens the app after the learner agrees", async ({ page, api }) => {
    api.on("PUT /api/cv/consent", { json: { ok: true, version } });
    await open(page, "/chat");
    await expect(heading(page, "Can we keep using your CV?")).toBeVisible();
    await page.getByRole("button", { name: "I agree" }).click();
    await expect(heading(page, CHAT)).toBeVisible();
    expect(api.sent("PUT /api/cv/consent")).toHaveLength(1);
  });

  test("stays with a message when the answer can't be saved", async ({ page, api }) => {
    api.on("PUT /api/cv/consent", { status: 503, json: { error: "Down." } });
    await open(page, "/chat");
    await page.getByRole("button", { name: "I agree" }).click();
    await expect(page.getByText("We couldn't save your answer. Reload this page and try again.")).toBeVisible();
    await expect(heading(page, "Can we keep using your CV?")).toBeVisible();
  });

  test("deletes the CV data only after a second question", async ({ page, api }) => {
    api.on("DELETE /api/cv/file", { json: { ok: true, version, was: saved.version } });
    await open(page, "/chat");
    const no = page.getByRole("button", { name: "No, delete my CV data" });
    const dialog = page.getByRole("dialog", { name: "Delete your CV data?" });
    await no.click();
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toBeHidden();
    expect(api.sent("DELETE /api/cv/file")).toHaveLength(0);
    await no.click();
    await dialog.getByRole("button", { name: "Delete CV data" }).click();
    await expect(heading(page, CHAT)).toBeVisible();
    expect(api.sent("DELETE /api/cv/file")).toHaveLength(1);
  });
});
