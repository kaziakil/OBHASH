import { expect, test } from "./fixtures";

// The admin panel in the browser. Every /api/admin call is answered by the fake API, so no database is used.
// Written for the owner to run with their dev server (npm run test:e2e). Not run by the coding agent.

const PASSWORD = "right-password-1234567890";
const LEARNER = "11111111-1111-4111-8111-111111111111";
const overview = { learners: 1, newLearners: 1, closed: 0, blocked: 0, testsWeek: 0, messagesWaiting: 0, failedAi: 0, topRoles: [] };

/** Turns the admin's session on or off for the fake API */
function adminSession(api: import("./fixtures").FakeApi) {
  let signedIn = false;
  api.on("GET /api/admin/me", () => (signedIn ? { json: { email: "boss@example.com" } } : { status: 401, json: { error: "Sign in first." } }));
  api.on("PUT /api/admin/session", ({ body }) => {
    if ((body as { password: string }).password !== PASSWORD) return { status: 401, json: { error: "Wrong email or password." } };
    signedIn = true;
    return { json: { email: "boss@example.com" } };
  });
  api.on("DELETE /api/admin/session", () => { signedIn = false; return { json: { ok: true } }; });
  return { signIn: () => { signedIn = true; } };
}

const row = { id: LEARNER, name: "Nadia Rahman", email: "nadia@example.com", targetRole: "Junior Data Analyst", state: "active", joined: "2026-12-01T00:00:00.000Z" };
const detail = {
  ...row, status: "student", education: "bachelor", weeklyHours: 5, language: "en", blockedAt: null, closedAt: null,
  skills: ["SQL"], tests: [], unfinishedTests: [], uplift: [], learning: { lessonsDone: 0, minutes: 0 }, interviews: [],
  account: { cvRead: true, cvFileKept: false, reminders: false },
};

test("with no admin session, the learner list sends the visitor to sign-in and asks for no other admin data", async ({ page, api }) => {
  adminSession(api);
  await page.goto("/admin/learners");
  await expect(page).toHaveURL(/\/admin\/sign-in$/);
  await expect(page.getByRole("heading", { level: 1, name: "Sign in to the admin panel" })).toBeVisible();
  expect(api.sent("GET /api/admin/learners")).toEqual([]);
  expect(api.sent("GET /api/admin/overview")).toEqual([]);
});

test("a wrong password shows the error and keeps the email; the right one opens the panel", async ({ page, api }) => {
  adminSession(api);
  api.on("GET /api/admin/overview", { json: overview });
  await page.goto("/admin/sign-in");
  await page.getByLabel("Email").fill("boss@example.com");
  await page.getByLabel("Password").fill("wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert")).toHaveText("Wrong email or password.");
  await expect(page.getByLabel("Email")).toHaveValue("boss@example.com");
  await expect(page.getByLabel("Password")).toHaveValue("");
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("heading", { level: 1, name: "Overview" })).toBeVisible();
});

test("an admin searches for a learner, opens them, and blocks them with a reason the request holds", async ({ page, api }) => {
  adminSession(api).signIn();
  api.on("GET /api/admin/learners", ({ query }) => ({ json: { rows: query.get("q") ? [row] : [], total: query.get("q") ? 1 : 0, page: 1, pages: 1, emailsAvailable: true } }));
  api.on("GET /api/admin/learners/:id", { json: detail });
  api.on("PUT /api/admin/learners/:id/block", { json: { ok: true } });

  await page.goto("/admin/learners");
  await page.getByLabel("Search by name or email").fill("Nadia");
  await page.getByRole("link", { name: "Nadia Rahman" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Nadia Rahman" })).toBeVisible();

  await page.getByRole("button", { name: "Block", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Reason").fill("Spam signups");
  await dialog.getByRole("button", { name: "Block", exact: true }).click();
  await expect(dialog).toBeHidden();

  const sent = api.sent("PUT /api/admin/learners/:id/block");
  expect(sent).toHaveLength(1);
  expect(sent[0].body).toEqual({ blocked: true, reason: "Spam signups" });
});

test("delete stays off until DELETE is typed", async ({ page, api }) => {
  adminSession(api).signIn();
  api.on("GET /api/admin/learners/:id", { json: detail });
  api.on("GET /api/admin/learners", { json: { rows: [], total: 0, page: 1, pages: 1, emailsAvailable: true } });
  api.on("DELETE /api/admin/learners/:id", { json: { ok: true } });

  await page.goto(`/admin/learners/${LEARNER}`);
  await page.getByRole("button", { name: "Delete data" }).click();
  const dialog = page.getByRole("dialog");
  const confirm = dialog.getByRole("button", { name: "Delete data", exact: true });
  await dialog.getByLabel("Reason").fill("Asked to be removed");
  await expect(confirm).toBeDisabled();
  await dialog.getByLabel("Type DELETE to confirm").fill("DELET");
  await expect(confirm).toBeDisabled();
  await dialog.getByLabel("Type DELETE to confirm").fill("DELETE");
  await expect(confirm).toBeEnabled();
  await confirm.click();

  await expect(page).toHaveURL(/\/admin\/learners$/);
  const sent = api.sent("DELETE /api/admin/learners/:id");
  expect(sent).toHaveLength(1);
  expect(sent[0].body).toEqual({ reason: "Asked to be removed" });
});
