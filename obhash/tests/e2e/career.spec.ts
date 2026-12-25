import type { Page } from "@playwright/test";
import type { SavedProfile } from "../../lib/profile/schema";
import type { Job, PortfolioItem } from "../../store/types";
import { data, expect, open, test, type FakeApi } from "./fixtures";

const lastSave = (api: FakeApi) => (api.sent("PUT /api/profile").at(-1)?.body ?? {}) as Partial<SavedProfile>;

test.describe("Portfolio", () => {
  const ITEM = "/api/portfolio/:id";
  /** Work samples on the account, changed by what the page sends */
  function portfolio(api: FakeApi, ...items: PortfolioItem[]) {
    api.signIn().on("GET /api/portfolio", () => ({ json: { items } }))
      .on("POST /api/portfolio", ({ body }) => {
        const b = body as { title: string; summary: string; skillIds: string[]; skillNames: string[]; date: string; url: string };
        const item = data.portfolioItem({ title: b.title, summary: b.summary, skills: b.skillIds, otherSkills: b.skillNames, date: b.date, url: b.url || null });
        items = [item, ...items];
        return { json: { item } };
      })
      .on(`PUT ${ITEM}`, ({ body }) => { items = [{ ...items[0], title: (body as { title: string }).title }]; return { json: { item: items[0] } }; })
      .on(`DELETE ${ITEM}`, () => { items = []; return { json: { ok: true } }; });
  }

  test("a new work sample is added with its skills and stays after a reload", async ({ page, api }) => {
    portfolio(api);
    await open(page, "/portfolio");
    const main = page.getByRole("main"), form = page.getByRole("dialog", { name: "Add a work sample" });
    await expect(main.getByRole("heading", { name: "Add your first work sample" })).toBeVisible();
    await main.getByRole("button", { name: "Add a work sample" }).click();
    await form.getByRole("textbox", { name: "Title" }).fill("Monthly sales chart");
    await form.getByRole("textbox", { name: "What you did (optional)" }).fill("I cleaned a sales sheet.");
    const skill = page.getByRole("combobox", { name: "Skills you used (optional)" });
    await skill.fill("SQL");
    await page.getByRole("option", { name: /SQL/ }).first().click();
    await expect(form.getByRole("button", { name: "Remove SQL" })).toBeVisible();
    await skill.fill("Canva"); // not in our list
    await page.getByRole("option", { name: /Canva/ }).click();
    await expect(form.getByRole("button", { name: "Remove Canva" })).toBeVisible();
    await form.getByRole("button", { name: "Add work sample" }).click();

    await expect(main.getByText("“Monthly sales chart” added.")).toBeVisible();
    expect(api.sent("POST /api/portfolio")[0].body).toMatchObject({ title: "Monthly sales chart", summary: "I cleaned a sales sheet.", skillIds: ["sql"], skillNames: ["Canva"] });
    await page.reload();
    const card = main.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "Monthly sales chart" }) });
    await expect(card).toContainText("Added by you");
    await expect(card.getByRole("list", { name: "Skills" }).getByRole("listitem")).toHaveText(["SQL", "Canva"]);
  });

  test("a missing title and a link without https are named before sending", async ({ page, api }) => {
    portfolio(api);
    await open(page, "/portfolio");
    await page.getByRole("button", { name: "Add a work sample" }).click();
    const form = page.getByRole("dialog", { name: "Add a work sample" });
    await form.getByRole("textbox", { name: "Link to the work (optional)" }).fill("http://example.com");
    await form.getByRole("button", { name: "Add work sample" }).click();
    await expect(form.getByText("Give your work sample a title.")).toBeVisible();
    await expect(form.getByText("The link must start with https://", { exact: true })).toBeVisible();
    await expect(form.getByRole("textbox", { name: "Title" })).toBeFocused();
    expect(api.sent("POST /api/portfolio")).toHaveLength(0);
  });

  test("typed text is not lost by closing the form or by a lost connection", async ({ page, api }) => {
    portfolio(api);
    api.on("POST /api/portfolio", { abort: true });
    await open(page, "/portfolio");
    await page.getByRole("button", { name: "Add a work sample" }).click();
    const form = page.getByRole("dialog", { name: "Add a work sample" }), title = form.getByRole("textbox", { name: "Title" });
    await title.fill("Monthly sales chart");
    await title.press("Escape");
    await page.getByRole("dialog", { name: "Close without saving?" }).getByRole("button", { name: "Keep editing" }).click();
    await expect(title).toHaveValue("Monthly sales chart");
    await form.getByRole("button", { name: "Add work sample" }).click();
    await expect(form.getByRole("alert")).toContainText("Check your connection and try again.");
    await expect(title).toHaveValue("Monthly sales chart");
  });

  test("a sample changed on another device is not overwritten unseen", async ({ page, api }) => {
    const newer = data.portfolioItem({ title: "Sales dashboard, final", updatedAt: "2026-11-05T00:00:00.000Z" });
    portfolio(api, data.portfolioItem());
    api.on(`PUT ${ITEM}`, ({ body }) => {
      const b = body as { title: string; updatedAt: string };
      return b.updatedAt === newer.updatedAt ? { json: { item: { ...newer, title: b.title } } } : { status: 409, json: { error: "This work sample has a newer version.", item: newer } };
    });
    await open(page, "/portfolio");
    await page.getByRole("button", { name: "Edit Sales dashboard" }).click();
    const form = page.getByRole("dialog", { name: "Edit your work sample" });
    await form.getByRole("textbox", { name: "Title" }).fill("Shop dashboard");
    await form.getByRole("button", { name: "Save changes" }).click();
    await expect(form.getByRole("alert")).toContainText("This work sample has a newer version.");
    await form.getByRole("button", { name: "Save over it" }).click();
    await expect(form).toBeHidden();
    expect(api.sent(`PUT ${ITEM}`).map((c) => (c.body as { updatedAt: string }).updatedAt)).toEqual([data.portfolioItem().updatedAt, newer.updatedAt]);
  });

  test("removing a sample asks first", async ({ page, api }) => {
    portfolio(api, data.portfolioItem());
    await open(page, "/portfolio");
    const main = page.getByRole("main"), remove = main.getByRole("button", { name: "Remove Sales dashboard" }), ask = page.getByRole("dialog", { name: "Remove this work sample?" });
    await remove.click();
    await ask.getByRole("button", { name: "Cancel" }).click();
    await expect(ask).toBeHidden();
    expect(api.sent(`DELETE ${ITEM}`)).toHaveLength(0);
    await remove.click();
    await ask.getByRole("button", { name: "Remove" }).click();
    await expect(main.getByText("“Sales dashboard” removed.")).toBeVisible();
    await expect(main.getByRole("heading", { name: "Add your first work sample" })).toBeVisible();
    expect(api.sent(`DELETE ${ITEM}`)[0].body).toEqual({ updatedAt: data.portfolioItem().updatedAt });
  });

  test("a portfolio that could not be loaded can be tried again", async ({ page, api }) => {
    portfolio(api, data.portfolioItem());
    api.on("GET /api/portfolio", { status: 500, json: { error: "We couldn't reach your portfolio." } });
    await open(page, "/portfolio");
    const main = page.getByRole("main");
    await expect(main.getByRole("alert")).toContainText("We couldn't reach your portfolio.");
    api.on("GET /api/portfolio", { json: { items: [data.portfolioItem()] } });
    await main.getByRole("button", { name: "Try again" }).click();
    await expect(main.getByRole("heading", { name: "Sales dashboard" })).toBeVisible();
  });
});

test.describe("CV builder", () => {
  const withCv = (change: Partial<SavedProfile> = {}) => data.profile({
    cvConsent: true,
    cvProfile: {
      headline: "Shop assistant", experience: [{ title: "Cashier", company: "Corner Shop", start: "2024", end: "2025", summary: "Served customers." }],
      education: [{ degree: "BSc in Statistics", school: "City College", year: "2026" }], allSkills: ["Excel"], certifications: ["First aid"], languages: ["Bangla"], readAt: "2026-12-01T00:00:00.000Z",
    }, ...change,
  });
  const suggestion = "Aspiring Junior Data Analyst who works with Excel.";

  test("the CV is built from saved facts, and unticked ones are left out", async ({ page, api }) => {
    api.signIn(withCv()).on("GET /api/portfolio", { json: { items: [data.portfolioItem()] } });
    await open(page, "/cv-builder");
    const main = page.getByRole("main"), preview = main.getByRole("region", { name: "CV preview" });
    for (const text of ["Nadia Rahman", "Target role: Junior Data Analyst", "Corner Shop", "BSc in Statistics", "First aid", "Bangla", "Sales dashboard"]) await expect(preview).toContainText(text);
    await main.getByRole("checkbox", { name: "Cashier, Corner Shop" }).uncheck();
    await main.getByRole("checkbox", { name: "Sales dashboard" }).uncheck();
    await expect(preview).not.toContainText("Corner Shop");
    await expect(preview.getByRole("heading", { name: "Projects" })).toHaveCount(0);
    await expect(preview).toContainText("BSc in Statistics");
  });

  test("only skills the learner confirmed or scored well on are shown", async ({ page, api }) => {
    const baseline = data.result("A", 50); // SQL 40, Excel 60, Statistics 50
    api.signInWithResults(baseline).signIn(data.profile({ confirmedSkills: [], results: data.results(baseline).results }));
    await open(page, "/cv-builder");
    const preview = page.getByRole("region", { name: "CV preview" });
    await expect(preview).toContainText("Excel (OBHASH test: 60)");
    await expect(preview).not.toContainText("SQL");
    await expect(preview).not.toContainText("Statistics");
  });

  test("text edits stay after a reload, contact details do not", async ({ page, api }) => {
    api.signIn(withCv());
    await open(page, "/cv-builder");
    const main = page.getByRole("main"), preview = main.getByRole("region", { name: "CV preview" });
    await main.getByRole("textbox", { name: "Phone" }).fill("555 0100");
    await main.getByRole("textbox", { name: "What you did as Cashier, Corner Shop" }).fill("Counted the till each day.");
    await expect(preview).toContainText("555 0100");
    await expect(preview).toContainText("Counted the till each day.");
    await page.reload();
    await expect(preview).toContainText("Counted the till each day.");
    await expect(main.getByRole("textbox", { name: "Phone" })).toHaveValue("");
    expect(JSON.stringify(api.calls)).not.toContain("555 0100");
  });

  test("a new summary is used only after the learner chooses it", async ({ page, api }) => {
    api.signIn(withCv()).on("POST /api/cv/summary", { json: { summary: suggestion, byAi: true } });
    await open(page, "/cv-builder");
    const main = page.getByRole("main"), summary = main.getByRole("textbox", { name: "Summary" }), choose = main.getByRole("region", { name: "Choose a summary" });
    await main.getByRole("checkbox", { name: "Cashier, Corner Shop" }).uncheck();
    await summary.fill("My own words.");
    await main.getByRole("radio", { name: "Confident" }).click();
    await main.getByRole("button", { name: "Rewrite my summary" }).click();
    await expect(choose).toContainText("Written by AI");
    await expect(summary).toHaveValue("My own words.");
    expect(api.sent("POST /api/cv/summary")[0].body).toEqual({ tone: "confident", projectIds: [], jobs: [], education: [0], level: true });
    await choose.getByRole("button", { name: "Keep mine" }).click();
    await expect(summary).toHaveValue("My own words.");
    await main.getByRole("button", { name: "Rewrite my summary" }).click();
    await choose.getByRole("button", { name: "Use this" }).click();
    await expect(summary).toHaveValue(suggestion);
    await expect(main.getByRole("region", { name: "CV preview" })).toContainText(suggestion);
  });

  test("a failed rewrite leaves the summary as it was", async ({ page, api }) => {
    api.signIn(withCv()).on("POST /api/cv/summary", { status: 429, json: { error: "Too many tries. Wait a minute and try again." } });
    await open(page, "/cv-builder");
    const main = page.getByRole("main"), summary = main.getByRole("textbox", { name: "Summary" });
    await summary.fill("My own words.");
    await main.getByRole("button", { name: "Rewrite my summary" }).click();
    await expect(main.getByRole("alert")).toHaveText("Too many tries. Wait a minute and try again.");
    await expect(summary).toHaveValue("My own words.");
  });

  test("printing names the file after the learner", async ({ page, api }) => {
    await page.addInitScript(() => { window.print = () => { document.documentElement.dataset.printed = document.title; window.dispatchEvent(new Event("afterprint")); }; });
    api.signIn(withCv());
    await open(page, "/cv-builder");
    await expect(page.getByText("Loading your details…")).toBeHidden();
    await page.getByRole("button", { name: "Print or save as PDF" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-printed", "Nadia Rahman CV");
    await expect(page).not.toHaveTitle("Nadia Rahman CV");
  });

  test("a learner without a CV can add one", async ({ page, api }) => {
    api.signIn();
    await open(page, "/cv-builder");
    await expect(page.getByRole("heading", { name: "Have a CV already?" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Add my CV" })).toHaveAttribute("href", "/cv");
    await expect(page.getByRole("link", { name: "Add one to your portfolio" })).toHaveAttribute("href", "/portfolio");
  });
});

test.describe("Explore roles", () => {
  test("near roles show shared and missing skills, and one can become the target", async ({ page, api }) => {
    api.signIn();
    await open(page, "/pivots");
    const card = page.getByRole("main").getByRole("listitem").filter({ has: page.getByRole("heading", { name: "Software Engineer" }) });
    await expect(card).toContainText("1 missing, 1 shared");
    expect(api.sent("POST /api/roles/near")[0].body).toMatchObject({ skillIds: ["excel"] });
    await card.getByRole("button", { name: "Set as target" }).click();
    await expect(page).toHaveURL(/\/assessment\/check$/);
    await expect.poll(() => lastSave(api).targetRoleId).toBe(data.otherRole.id);
  });

  test("a role with results is offered again, and switching back asks first", async ({ page, api }) => {
    const both = { ...data.results(data.result("A", 50)).results, [data.otherRole.id]: { baseline: data.result("A", 70), reassessment: null } };
    api.signIn(data.profile({ results: both })).on("GET /api/assessment/results", { json: { waiting: [], results: both } }).on("POST /api/roles/near", { json: [data.role] });
    await open(page, "/pivots");
    const back = page.getByRole("region", { name: "Go back to a role you were tested for" });
    await expect(back).toContainText("You have results here");
    await back.getByRole("button", { name: "Switch back to Software Engineer" }).click();
    await page.getByRole("dialog", { name: "Switch to Software Engineer?" }).getByRole("button", { name: "Switch role" }).click();
    await expect.poll(() => lastSave(api).targetRoleId).toBe(data.otherRole.id);
  });

  test("without skills the page asks for them first", async ({ page, api }) => {
    api.signIn(data.profile({ confirmedSkills: [] }));
    await open(page, "/pivots");
    await expect(page.getByText("Add your skills first, and we will find the roles closest to them.")).toBeVisible();
    expect(api.sent("POST /api/roles/near")).toHaveLength(0);
  });
});

// The switch (JOB_SOURCE) belongs to the dev server, so the server is asked: while job matches are off, /jobs is a 404.
const jobsOpen = async (page: Page) => (await page.request.get("/jobs")).ok();
test.describe("Job matches", () => {
  test("while job matches are off, the page and its menu link do not exist", async ({ page, api }) => {
    test.skip(await jobsOpen(page), "job matches are on in the dev server");
    api.signIn();
    expect((await page.goto("/jobs"))?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1, name: "This page took a wrong turn" })).toBeVisible();
    await open(page, "/chat");
    if (page.viewportSize()!.width < 768) await page.getByRole("button", { name: "Open menu" }).click();
    await expect(page.getByRole("link", { name: "Explore roles" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Job matches" })).toHaveCount(0);
  });

  test("with an approved source, the best match comes first with its source", async ({ page, api }) => {
    test.skip(!(await jobsOpen(page)), "job matches are off in the dev server");
    const job = (id: string, title: string, skills: string[]): Job => ({ id, title, company: "Example Ltd", location: "Remote", skills, url: `https://example.com/${id}`, source: "Remotive", postedAt: "2026-12-20T00:00:00.000Z" });
    api.signIn().on("GET /api/job-matches", { json: [job("1", "SQL developer", ["sql", "statistics"]), job("2", "Office assistant", ["excel", "sql"])] });
    await open(page, "/jobs");
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { level: 2 })).toHaveText(["Office assistant", "SQL developer"]);
    await expect(main.getByText("Source: Remotive")).toHaveCount(2);
    await expect(main.getByRole("link", { name: /View the advert\s?: Office assistant/ })).toHaveAttribute("href", "https://example.com/2");
  });
});
