import type { CvResult } from "../../app/api/cv/route";
import { CV_CONSENT_LABEL, CV_KEEP_LABEL } from "../../lib/cv/consent";
import type { SavedProfile } from "../../lib/profile/schema";
import { data, expect, open, test, type FakeApi } from "./fixtures";

const lastSave = (api: FakeApi) => (api.sent("PUT /api/profile").at(-1)?.body ?? {}) as Partial<SavedProfile>;
const savedSkills = (api: FakeApi) => lastSave(api).confirmedSkills?.map((s) => s.skillId);

const CV_TEXT = "Nadia Rahman, nadia@example.com\nShop assistant at Corner Shop, 2024 to 2025\nWrote SQL reports and used statistics at work";
const cvResult: CvResult = {
  name: "Nadia Rahman", education: "Bachelor's degree", status: "student",
  skills: [
    { id: "sql", evidence: "Wrote SQL reports", confidence: "high" },
    { id: "statistics", evidence: "used statistics at work", confidence: "medium" },
    { id: "communication", evidence: "Shop assistant", confidence: "low" },
  ],
  profile: {
    headline: "Shop assistant", experience: [{ title: "Shop assistant", company: "Corner Shop", start: "2024", end: "2025", summary: "" }],
    education: [], allSkills: ["SQL", "Statistics"], certifications: [], languages: [],
  },
};

test.describe("CV and skills", () => {
  test.beforeEach(({ api }) => {
    api.on("PUT /api/cv/consent", { json: { version: "1760000000000.0.1.1760000000001" } }).on("POST /api/cv", { json: cvResult });
  });

  test("a skill added from the list is saved to the account", async ({ page, api }) => {
    api.signIn();
    await open(page, "/cv");
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { name: "Your skills (1)" })).toBeVisible();
    await page.getByRole("combobox", { name: "Add a skill yourself" }).fill("mysql"); // another name for SQL
    await page.getByRole("option", { name: /SQL/ }).click();
    await expect(main.getByRole("heading", { name: "Your skills (2)" })).toBeVisible();
    expect(api.sent("PUT /api/profile"), "nothing is saved before Save").toHaveLength(0);
    await main.getByRole("button", { name: "Save my skills" }).click();
    await expect(page).toHaveURL(/\/chat$/);
    await expect.poll(() => savedSkills(api)).toEqual(["excel", "sql"]);
  });

  test("without any skill there is nothing to save", async ({ page, api }) => {
    api.signIn();
    await open(page, "/cv");
    const main = page.getByRole("main");
    await main.getByRole("button", { name: "Remove Excel" }).click();
    await expect(main.getByText("Read a CV or add at least one skill to continue.")).toBeVisible();
    await expect(main.getByRole("button", { name: "Save my skills" })).toBeDisabled();
  });

  test("a learner without a role goes on to choose one", async ({ page, api }) => {
    api.signIn(data.profile({ targetRoleId: null, confirmedSkills: [] }));
    await open(page, "/cv?from=test");
    await expect(page.getByText("Before the test, we need your skills.")).toBeVisible();
    await page.getByRole("combobox", { name: "Add a skill yourself" }).fill("Excel");
    await page.getByRole("option", { name: /Excel/ }).click();
    await page.getByRole("button", { name: "Save and choose a role" }).click();
    await expect(page).toHaveURL(/\/roles$/);
    await expect(page.getByRole("heading", { level: 1, name: "Choose your target role" })).toBeVisible();
    await expect.poll(() => savedSkills(api)).toEqual(["excel"]);
  });

  test("pasted CV text is read only after consent, and its skills can be checked before saving", async ({ page, api }) => {
    api.signIn();
    await open(page, "/cv");
    const main = page.getByRole("main"), read = main.getByRole("button", { name: "Read my CV" });
    await main.getByRole("button", { name: "Paste the text" }).click();
    await main.getByRole("textbox", { name: "CV text" }).fill(CV_TEXT);
    await expect(read).toBeDisabled();
    await main.getByRole("checkbox", { name: CV_CONSENT_LABEL }).check();
    await read.click();

    await expect(main.getByRole("heading", { name: "Your skills (3)" })).toBeVisible(); // two from the CV, and Excel
    await expect(main.getByText("Clear in your CV", { exact: true })).toBeVisible();
    await expect(main.getByText("Mentioned", { exact: true })).toBeVisible();
    const order = api.calls.map((c) => `${c.method} ${c.path}`);
    expect(order.indexOf("PUT /api/cv/consent")).toBeLessThan(order.indexOf("POST /api/cv"));
    expect(JSON.stringify(api.sent("POST /api/cv")[0].body), "contact details stay in the browser").not.toContain("nadia@example.com");

    await main.getByRole("button", { name: "Add Communication" }).click(); // the unsure one is added only by the learner
    await main.getByRole("button", { name: "Remove Statistics" }).click();
    await main.getByRole("button", { name: "Save my skills" }).click();
    await expect.poll(() => savedSkills(api)?.toSorted()).toEqual(["communication", "excel", "sql"]);
    expect(lastSave(api)).toMatchObject({ cvConsent: true, cvProfile: { headline: "Shop assistant" } });
  });

  test("an uploaded file is kept only when the learner asks for it", async ({ page, api }) => {
    const pathname = "cvs/user-nadia-1/cv-abc123.txt";
    api.signIn().on("POST /api/cv/file", { json: { pathname, size: 120, type: "text/plain", uploadedAt: "2026-12-01T00:00:00.000Z" } });
    await open(page, "/cv");
    const main = page.getByRole("main");
    await main.getByLabel("CV file").setInputFiles({ name: "my-cv.txt", mimeType: "text/plain", buffer: Buffer.from(CV_TEXT) });
    await main.getByRole("checkbox", { name: CV_CONSENT_LABEL }).check();
    await expect(main.getByRole("checkbox", { name: CV_KEEP_LABEL })).not.toBeChecked();
    await main.getByRole("checkbox", { name: CV_KEEP_LABEL }).check();
    await main.getByRole("button", { name: "Read my CV" }).click();
    await expect(main.getByRole("heading", { name: "Your skills (3)" })).toBeVisible();
    await main.getByRole("button", { name: "Save my skills" }).click();
    await expect.poll(() => lastSave(api).cvFile).toMatchObject({ pathname, name: "my-cv.txt" });
  });

  test("a file that is too big is refused at once", async ({ page, api }) => {
    api.signIn();
    await open(page, "/cv");
    await page.getByLabel("CV file").setInputFiles({ name: "big.pdf", mimeType: "application/pdf", buffer: Buffer.alloc(5_000_000) });
    await expect(page.getByRole("main").getByRole("alert")).toContainText("over 4.5 MB");
    expect(api.sent("POST /api/cv")).toHaveLength(0);
  });

  test("when a CV can't be read, the pasted text stays", async ({ page, api }) => {
    api.signIn().on("POST /api/cv", { status: 502, json: { error: "We couldn't read skills from that CV. Try again, or add skills yourself." } });
    await open(page, "/cv");
    const main = page.getByRole("main");
    await main.getByRole("button", { name: "Paste the text" }).click();
    await main.getByRole("textbox", { name: "CV text" }).fill(CV_TEXT);
    await main.getByRole("checkbox", { name: CV_CONSENT_LABEL }).check();
    await main.getByRole("button", { name: "Read my CV" }).click();
    await expect(main.getByRole("alert")).toContainText("We couldn't read skills from that CV.");
    await expect(main.getByRole("textbox", { name: "CV text" })).toHaveValue(CV_TEXT);
    await expect(main.getByRole("heading", { name: "Your skills (1)" })).toBeVisible();
  });
});

test.describe("Roles", () => {
  const OTHER = `/roles/${data.otherRole.id}`;

  test("the role list marks the target and leads to nearby roles", async ({ page, api }) => {
    api.signIn();
    await open(page, "/roles");
    const main = page.getByRole("main");
    await expect(main.getByRole("link", { name: /Junior Data Analyst/ })).toContainText("Your target");
    await expect(main.getByRole("link", { name: /Software Engineer/ })).not.toContainText("Your target");
    await expect(main.getByRole("link", { name: "Explore roles near your skills" })).toHaveAttribute("href", "/pivots");
  });

  test("searching for a job opens its page", async ({ page, api }) => {
    api.signIn().on("GET /api/roles", ({ query }) => {
      const q = query.get("q")!.toLowerCase();
      return { json: [data.role, data.otherRole].filter((r) => r.title.toLowerCase().includes(q)) };
    });
    await open(page, "/roles");
    const search = page.getByRole("combobox", { name: "Search roles" });
    await search.fill("astronaut");
    await expect(page.getByText("No job found for “astronaut”.")).toBeVisible();
    await search.fill("software");
    await page.getByRole("option", { name: "Software Engineer" }).click();
    await expect(page).toHaveURL(new RegExp(`${OTHER}$`));
    await expect(page.getByRole("heading", { level: 1, name: "Software Engineer" })).toBeVisible();
  });

  test("the role page compares its skills with the learner's, and saves one they add", async ({ page, api }) => {
    api.signIn();
    await open(page, `/roles/${data.ROLE_ID}`);
    const main = page.getByRole("main"), have = main.getByText("Skills you have", { exact: true }).locator("..");
    await expect(main.getByRole("heading", { name: "The 4 skills this role needs" })).toBeVisible();
    await expect(have).toContainText("1 / 4");
    await expect(main.getByText("Clean data sets")).toBeVisible();
    await main.getByRole("button", { name: "I have this: SQL" }).click();
    await expect(have).toContainText("2 / 4");
    await expect(main.getByRole("button", { name: "Remove SQL from your skills" })).toBeVisible();
    await expect.poll(() => savedSkills(api)).toEqual(["excel", "sql"]);
  });

  test("the learner can put the skills in their own order and reset it", async ({ page, api }) => {
    api.signIn();
    await open(page, `/roles/${data.ROLE_ID}`);
    const main = page.getByRole("main");
    await expect(main.getByRole("button", { name: "Move SQL up" })).toBeDisabled();
    await main.getByRole("button", { name: "Move Excel up" }).click();
    await expect.poll(() => lastSave(api).skillOrder).toEqual({ [data.ROLE_ID]: ["excel", "sql", "statistics", "communication"] });
    await expect(main.getByRole("button", { name: "Move Excel up" })).toBeDisabled();
    await main.getByRole("button", { name: "Reset to default order" }).click();
    await expect.poll(() => lastSave(api).skillOrder).toEqual({});
    await expect(main.getByRole("button", { name: "Move SQL up" })).toBeDisabled();
  });

  test("without results, choosing another target needs no question", async ({ page, api }) => {
    api.signIn();
    await open(page, OTHER);
    await expect(page.getByRole("button", { name: /^Move / })).toHaveCount(0); // only the target can be put in order
    await page.getByRole("button", { name: "Set as my target role" }).click();
    await expect(page).toHaveURL(/\/assessment\/check$/);
    await expect.poll(() => lastSave(api).targetRoleId).toBe(data.otherRole.id);
  });

  test("with results, switching asks first and Cancel changes nothing", async ({ page, api }) => {
    api.signInWithResults(data.result("A", 50));
    await open(page, OTHER);
    await expect(page.getByText("your results, lessons and report stay saved", { exact: false }).first()).toBeVisible();
    const set = page.getByRole("button", { name: "Set as my target role" }), ask = page.getByRole("dialog", { name: "Switch to Software Engineer?" });
    await set.click();
    await expect(ask).toContainText("Your results, lessons and report for Junior Data Analyst stay saved.");
    await ask.getByRole("button", { name: "Cancel" }).click();
    await expect(ask).toBeHidden();
    await expect(page).toHaveURL(new RegExp(`${OTHER}$`));
    expect(api.sent("PUT /api/profile")).toHaveLength(0);
    await set.click();
    await ask.getByRole("button", { name: "Switch role" }).click();
    await expect(page).toHaveURL(/\/assessment\/check$/);
    await expect.poll(() => lastSave(api).targetRoleId).toBe(data.otherRole.id);
  });

  test("a role whose test is not ready never leads to a test", async ({ page, api }) => {
    api.signIn().on(`GET /api${OTHER}`, { json: { ...data.otherRole, hasTest: false } });
    await open(page, OTHER);
    await expect(page.getByText("Your test is being prepared")).toBeVisible();
    await page.getByRole("button", { name: "Set as my target role" }).click();
    await expect(page.getByRole("button", { name: "This is your target role" })).toBeDisabled();
    await expect(page).toHaveURL(new RegExp(`${OTHER}$`));
  });

  test("an unknown role shows a way back", async ({ page, api }) => {
    api.signIn();
    await open(page, "/roles/not-a-real-id");
    await expect(page.getByRole("heading", { level: 1, name: "Role not found" })).toBeVisible();
    await page.getByRole("link", { name: "Back to all roles" }).click();
    await expect(page).toHaveURL(/\/roles$/);
  });

  test("a role that could not be loaded can be tried again", async ({ page, api }) => {
    api.signIn().on(`GET /api${OTHER}`, { status: 500, json: { error: "Down." } });
    await open(page, OTHER);
    await expect(page.getByRole("main").getByRole("alert")).toContainText("load this role");
    api.on(`GET /api${OTHER}`, { json: data.otherRole });
    await page.getByRole("main").getByRole("button", { name: "Try again" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Software Engineer" })).toBeVisible();
  });
});
