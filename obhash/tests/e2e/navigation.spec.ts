import type { Page } from "@playwright/test";
import { data, expect, open, test } from "./fixtures";

const phone = (page: Page) => page.viewportSize()!.width < 768; // the sidebar becomes a menu
const menuDialog = (page: Page) => page.getByRole("dialog", { name: "Menu" });

/** The main menu: always there on a computer, opened first on a phone */
async function menu(page: Page) {
  const nav = page.getByRole("navigation", { name: "Main" });
  if (phone(page) && !(await nav.isVisible())) await page.getByRole("button", { name: "Open menu" }).click();
  await expect(nav).toBeVisible();
  return nav;
}

test.beforeEach(({ api }) => {
  api.signIn();
  api.on("GET /api/account/ai-text", { json: { chats: "on" } }); // asked on every page with a chat; the shared fake API has no answer for it
});

for (const [path, title] of [
  ["/chat", "Your OBHASH guide"], ["/dashboard", "Welcome, Nadia"], ["/cv", "Your CV and skills"], ["/roles", "Choose your target role"], [`/roles/${data.ROLE_ID}`, data.role.title],
  ["/assessment/check", "Integrity check"], ["/readiness", "No readiness report yet"], ["/path", "Your learning path"], ["/coach", "Choose a practice task"],
  ["/interview", "Text mock interview"], ["/voice-interview", "Voice mock interview"], ["/video-interview", "Video mock interview"], ["/reassess", "Take the baseline test first"],
  ["/uplift", "Your uplift report"], ["/portfolio", "Portfolio"], ["/cv-builder", "CV builder"], ["/pivots", "Roles closest to your skills"], ["/profile", "Your profile"],
  ["/plans", "Plans"], ["/settings", "Settings"], ["/reminders", "Study reminders"], ["/agent-access", "Agent access"],
]) {
  test(`${path} opens for a signed-in learner without a script error or sideways scrolling`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await open(page, path);
    await expect(page.getByRole("heading", { level: 1, name: title, exact: true })).toBeVisible();
    await expect(page).toHaveURL(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}

test("every menu link opens its page and is marked as the current one", async ({ page }) => {
  test.slow();
  await open(page, "/chat");
  for (const [label, url] of [
    ["Progress", "/dashboard"], ["My skills", "/cv"], ["Target role", "/roles"], ["Assessments", "/assessment/check"], ["Readiness report", "/readiness"], ["Learning path", "/path"],
    ["Coach", "/coach"], ["Mock interview", "/interview"], ["Re-assessment", "/reassess"], ["Uplift report", "/uplift"], ["Portfolio", "/portfolio"], ["CV builder", "/cv-builder"],
    ["Explore roles", "/pivots"], ["My profile", "/profile"], ["Plans", "/plans"], ["Settings", "/settings"], ["Chat with your guide", "/chat"],
  ]) {
    await test.step(label, async () => {
      const link = (await menu(page)).getByRole("link", { name: new RegExp(`^${label}`) });
      await link.click();
      await expect(page).toHaveURL(url);
      if (phone(page)) await expect(menuDialog(page)).toBeHidden();
      await menu(page);
      await expect(link).toHaveAttribute("aria-current", "page");
    });
  }
});

test("the menu ticks what is done", async ({ page }) => {
  await open(page, "/chat");
  const nav = await menu(page);
  await expect(nav.getByRole("link", { name: /^My skills/ }).getByLabel("done")).toBeVisible();
  await expect(nav.getByRole("link", { name: /^Target role/ }).getByLabel("done")).toBeVisible();
  await expect(nav.getByRole("link", { name: /^Assessments/ }).getByLabel("done")).toHaveCount(0);
});

test("the voice and video interviews keep Mock interview marked in the menu", async ({ page }) => {
  for (const path of ["/voice-interview", "/video-interview"]) {
    await open(page, path);
    await expect((await menu(page)).getByRole("link", { name: "Mock interview" })).toHaveAttribute("aria-current", "page");
  }
});

test("the learner's name in the menu opens the profile", async ({ page }) => {
  await open(page, "/chat");
  await menu(page);
  await page.getByRole("link", { name: data.USER.name, exact: true }).click();
  await expect(page).toHaveURL("/profile");
});

test("the phone menu closes with its button and with Escape", async ({ page }) => {
  test.skip(!phone(page), "There is a sidebar instead of a menu on a computer");
  await open(page, "/dashboard");
  await menu(page);
  await page.getByRole("button", { name: "Close menu" }).click();
  await expect(menuDialog(page)).toBeHidden();
  await menu(page);
  await page.keyboard.press("Escape");
  await expect(menuDialog(page)).toBeHidden();
  await expect(page).toHaveURL("/dashboard");
});

test("the assistant is beside the page on a computer and behind a button on a phone", async ({ page }) => {
  await open(page, "/dashboard");
  const panel = page.getByRole("region", { name: "Assistant", exact: true }), opener = page.getByRole("button", { name: "Open assistant" });
  if (!phone(page)) {
    await expect(panel).toBeVisible();
    await expect(opener).toBeHidden();
    return;
  }
  await expect(panel).toBeHidden(); // it never opens by itself
  await opener.click();
  await expect(panel.getByRole("textbox", { name: "Ask the assistant" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(opener).toBeFocused();
  await opener.click();
  await panel.getByRole("button", { name: "Close assistant" }).click();
  await expect(panel).toBeHidden();
});

test("test pages have no assistant and no way to the coach or the interview", async ({ page }) => {
  for (const path of ["/assessment/check", "/reassess"]) {
    await open(page, path);
    await expect(page.getByRole("region", { name: "Assistant", exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Open assistant" })).toHaveCount(0);
    const nav = await menu(page);
    await expect(nav.getByText("Coach, locked on test pages")).toBeVisible();
    for (const name of ["Coach", "Mock interview"]) await expect(nav.getByRole("link", { name })).toHaveCount(0);
  }
});

for (const path of ["/dashboard", "/pricing"]) {
  test(`the first Tab on ${path} offers to skip to the content`, async ({ page, api }) => {
    await open(page, path);
    await expect.poll(() => api.sent("GET /api/auth/get-session").length).toBeGreaterThan(0); // the page answers keys from here on
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to main content" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("main")).toBeFocused();
  });
}

test("a role that does not exist has a way back to all roles", async ({ page }) => {
  await open(page, "/roles/not-a-real-id");
  await expect(page.getByRole("heading", { level: 1, name: "Role not found" })).toBeVisible();
  await page.getByRole("link", { name: "Back to all roles" }).click();
  await expect(page).toHaveURL("/roles");
});
