import type { Page } from "@playwright/test";
import { expect, open, test, type FakeApi } from "./fixtures";

const isPhone = (page: Page) => page.viewportSize()!.width <= 900; // the public header changes at 900px

/** Opens a page and waits until it answers clicks: the session is first asked for once React runs. */
async function visit(page: Page, api: FakeApi, path: string) {
  const before = api.sent("GET /api/auth/get-session").length;
  await open(page, path);
  await expect.poll(() => api.sent("GET /api/auth/get-session").length).toBeGreaterThan(before);
}

test.beforeEach(async ({ page, api }) => {
  // The chat line asks this on every learner page, and the shared fake API has no answer for it.
  api.on("GET /api/account/ai-text", { json: { chats: "on" } });
  await page.emulateMedia({ reducedMotion: "reduce" }); // the landing page moves while it scrolls
});

test("the landing page says what OBHASH does and its main button leads to sign-in", async ({ page, api }) => {
  await visit(page, api, "/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Find the missing skills for the job you want\./);
  await page.getByRole("link", { name: "Check my readiness" }).click();
  await expect(page).toHaveURL("/sign-in");
});

test("the header leads to pricing, docs and sign-in", async ({ page, api }) => {
  for (const [name, url] of [["Pricing", "/pricing"], ["Docs", "/docs"]]) {
    await visit(page, api, "/");
    if (isPhone(page)) await page.getByRole("button", { name: "Open menu" }).click();
    await page.getByRole("navigation", { name: isPhone(page) ? "Mobile" : "Main" }).getByRole("link", { name }).click();
    await expect(page).toHaveURL(url);
  }
  await visit(page, api, "/");
  await page.getByRole("banner").getByRole("link", { name: "Log in" }).click();
  await expect(page).toHaveURL("/sign-in");
});

test("Escape closes the phone menu of the public header", async ({ page, api }) => {
  test.skip(!isPhone(page), "The menu button is only on small screens");
  await visit(page, api, "/pricing");
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(page.getByRole("navigation", { name: "Mobile" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("navigation", { name: "Mobile" })).toBeHidden();
  await expect(page.getByRole("button", { name: "Open menu" })).toBeFocused();
});

test("a signed-in learner sees Dashboard in the header instead of Log in", async ({ page, api }) => {
  api.signIn();
  await visit(page, api, "/");
  const header = page.getByRole("banner");
  await expect(header.getByRole("link", { name: "Dashboard" })).toHaveAttribute("href", "/dashboard");
  await expect(header.getByRole("link", { name: "Log in" })).toBeHidden();
});

test("every footer link opens its page", async ({ page, api }) => {
  test.slow();
  const links: [name: string, url: string, heading: string | RegExp][] = [
    ["Pricing", "/pricing", /Learning is free/], ["Shared results", "/verify", "Open a result"], ["Sign in", "/sign-in", "Sign in to OBHASH"],
    ["Docs", "/docs", "OBHASH SkillBridge"], ["Scoring method", "/responsible-ai#scoring", "How we use AI"], ["How we use AI", "/responsible-ai", "How we use AI"],
    ["Audio-described film", "/accessibility#film", "Accessibility at OBHASH"], ["Contact", "/contact", "Talk to us"], ["Accessibility", "/accessibility", "Accessibility at OBHASH"],
    ["Security", "/security", "Report a security problem"], ["Privacy", "/privacy", "Your data stays yours"], ["Terms", "/terms", "Terms of use"],
  ];
  for (const [name, url, heading] of links) {
    await test.step(name, async () => {
      await visit(page, api, name === "Terms" ? "/privacy" : "/terms");
      await page.getByRole("navigation", { name: "Footer" }).getByRole("link", { name, exact: true }).click();
      await expect(page).toHaveURL(url);
      await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    });
  }
});

test("Discover features brings the first step into view", async ({ page, api }) => {
  await visit(page, api, "/");
  const step = page.getByRole("heading", { level: 2, name: "Find the gap" });
  await page.getByRole("link", { name: "Discover features" }).click();
  await expect(step).toBeInViewport();
});

test("a landing page question opens its answer", async ({ page, api }) => {
  await visit(page, api, "/");
  const question = page.getByRole("button", { name: "Is it really free?" });
  await expect(question).toHaveAttribute("aria-expanded", "false");
  await question.click();
  await expect(question).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByText(/^Learning is free\. We plan to charge only for/)).toBeVisible();
});

test("the film plays with sound and English captions", async ({ page, api }) => {
  await visit(page, api, "/");
  await page.getByRole("button", { name: "Watch with sound" }).click();
  const film = page.getByLabel(/^OBHASH product film/);
  await expect(film).toHaveAttribute("controls");
  expect(await film.evaluate((v: HTMLVideoElement) => ({ muted: v.muted, captions: v.textTracks[0].mode }))).toEqual({ muted: false, captions: "showing" });
});

test("the film says that its people and scores are examples while sharing is closed", async ({ page, api }) => {
  await visit(page, api, "/");
  await expect(page.getByText("The people and scores are examples.")).toBeVisible();
});

for (const [path, title, heading] of [
  ["/privacy", "Privacy", "Your data stays yours"], ["/terms", "Terms", "Terms of use"], ["/security", "Security", "Report a security problem"],
  ["/responsible-ai", "How we use AI", "How we use AI"], ["/accessibility", "Accessibility", "Accessibility at OBHASH"], ["/accessibility/report", "Accessibility report", "Accessibility report"],
]) {
  test(`${path} opens for a visitor with its heading and last update`, async ({ page }) => {
    await open(page, path);
    await expect(page).toHaveTitle(new RegExp(title, "i"));
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    await expect(page.getByText(/^Last updated \d/)).toBeVisible();
  });
}

test("pricing switches between monthly and yearly and says that payments are not open", async ({ page, api }) => {
  await visit(page, api, "/pricing");
  await expect(page.getByText("We do not take real payments yet. The prices are planned")).toBeVisible();
  const plus = page.getByRole("article").filter({ has: page.getByRole("heading", { name: "Plus" }) });
  await expect(plus.getByText("৳299", { exact: true })).toBeVisible();
  const yearly = page.getByRole("button", { name: /^Yearly/ });
  await yearly.click();
  await expect(yearly).toHaveAttribute("aria-pressed", "true");
  await expect(plus.getByText("৳1,999", { exact: true })).toBeVisible();
  await expect(plus.getByText("/ year", { exact: true })).toBeVisible();
  await expect(plus.getByRole("link", { name: "Start free" })).toHaveAttribute("href", "/sign-in");
});

test("the sample result says that it is an example and shows both scores", async ({ page }) => {
  await open(page, "/verify/example");
  await expect(page.getByText("Example. This is not a real person.")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: "Sample learner" })).toBeVisible();
  await expect(page.getByText("48%", { exact: true })).toBeVisible();
  await expect(page.getByText("74%", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "What this does not prove" })).toBeVisible();
});

test("the result lookup opens a pasted link", async ({ page, api }) => {
  await visit(page, api, "/verify");
  await page.getByLabel("Result link or ID").fill("https://example.com/verify/example/?from=mail");
  await page.getByRole("button", { name: "Check result" }).click();
  await expect(page).toHaveURL("/verify/example");
});

test("an unknown result link says that there is no result", async ({ page }) => {
  await open(page, "/verify/fake-id");
  await expect(page.getByRole("heading", { level: 1, name: "Result not found" })).toBeVisible();
  await expect(page).toHaveTitle(/Result not found/);
});

test("an unknown address shows the not-found page with ways back", async ({ page }) => {
  const answer = await page.goto("/no-such-page");
  expect(answer?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1, name: "This page took a wrong turn" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", "/");
  await expect(page.getByRole("link", { name: "Report a broken link" })).toHaveAttribute("href", "/contact");
});

test.describe("contact form", () => {
  const fill = async (page: Page) => {
    await page.getByLabel("Your name").fill("Nadia Rahman");
    await page.getByLabel("Email", { exact: true }).fill("nadia@example.com");
    await page.getByLabel("Message", { exact: true }).fill("My score looks wrong.");
  };
  const send = (page: Page) => page.getByRole("button", { name: "Send message" });

  test("sends the message and offers to send another", async ({ page, api }) => {
    api.on("POST /api/contact", { json: { ok: true } });
    await visit(page, api, "/contact");
    await fill(page);
    await page.getByLabel("Topic").selectOption("Employers");
    await send(page).click();
    await expect(page.getByRole("heading", { name: "Thanks, we have your message." })).toBeFocused();
    expect(api.sent("POST /api/contact").map((c) => c.body)).toEqual([{ name: "Nadia Rahman", email: "nadia@example.com", topic: "employer", message: "My score looks wrong.", website: "" }]);
    await page.getByRole("button", { name: "Send another" }).click();
    await expect(page.getByLabel("Your name")).toBeFocused();
    await expect(page.getByLabel("Message", { exact: true })).toHaveValue("");
  });

  test("takes the topic from the link", async ({ page, api }) => {
    await visit(page, api, "/contact?topic=security");
    await expect(page.getByLabel("Topic")).toHaveValue("security");
  });

  test("sends nothing while a field is empty", async ({ page, api }) => {
    await visit(page, api, "/contact");
    await send(page).click();
    await expect(page.getByLabel("Your name")).toBeFocused(); // the browser points at the first empty field
    expect(api.sent("POST /api/contact")).toHaveLength(0);
  });

  test("shows why sending failed, keeps the text, and works on the next try", async ({ page, api }) => {
    api.on("POST /api/contact", { status: 429, json: { error: "Too many messages right now. Try again in an hour." } });
    await visit(page, api, "/contact");
    await fill(page);
    await send(page).click();
    await expect(page.getByText("Too many messages right now. Try again in an hour.")).toBeVisible();
    api.on("POST /api/contact", { abort: true });
    await send(page).click();
    await expect(page.getByText("We couldn't send your message. Check your connection and try again.")).toBeVisible();
    await expect(page.getByLabel("Message", { exact: true })).toHaveValue("My score looks wrong.");
    api.on("POST /api/contact", { json: { ok: true } });
    await send(page).click();
    await expect(page.getByRole("heading", { name: "Thanks, we have your message." })).toBeVisible();
  });
});
