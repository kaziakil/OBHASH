import { readFile } from "node:fs/promises";
import type { SavedProfile } from "../../lib/profile/schema";
import type { ReminderState } from "../../lib/reminders/server";
import { data, expect, open, test, type FakeApi } from "./fixtures";

const lastSave = (api: FakeApi) => (api.sent("PUT /api/profile").at(-1)?.body ?? {}) as Partial<SavedProfile>;
// Education is one of the choices on the profile page
const about = { ...data.profile().profile, education: "Bachelor's degree" };
const learner = (change: Partial<SavedProfile> = {}) => data.profile({ profile: about, ...change });
const cv: Partial<SavedProfile> = {
  cvConsent: true,
  cvProfile: {
    headline: "Shop assistant", experience: [{ title: "Cashier", company: "Corner Shop", start: "2024", end: "2025", summary: "Served customers." }],
    education: [], allSkills: ["Excel", "SQL"], certifications: [], languages: ["Bangla"], readAt: "2026-12-01T00:00:00.000Z",
  },
  cvFile: { pathname: "cvs/user-nadia-1/cv-abc123.pdf", name: "nadia.pdf", size: 200_000, type: "application/pdf", uploadedAt: "2026-12-01T00:00:00.000Z" },
};

test.describe("Profile", () => {
  test("each change is saved without a save button", async ({ page, api }) => {
    api.signIn(learner());
    await open(page, "/profile");
    const main = page.getByRole("main");
    await main.getByRole("textbox", { name: "Name" }).fill("Nadia Islam"); // saved on leaving the field
    await main.getByRole("textbox", { name: "Name" }).blur();
    await main.getByRole("combobox", { name: "Highest education" }).selectOption("Master's degree");
    await main.getByRole("radio", { name: "Working" }).click();
    await main.getByRole("radio", { name: "8 hours" }).click();
    await expect(main.getByRole("radio", { name: "8 hours" })).toBeChecked();
    await expect.poll(() => lastSave(api).profile).toEqual({ ...about, name: "Nadia Islam", education: "Master's degree", status: "working", weeklyHours: 8 });
    await expect(main.getByText("Saved", { exact: true })).toBeVisible();
    await page.reload();
    await expect(main.getByRole("textbox", { name: "Name" })).toHaveValue("Nadia Islam");
  });

  test("an empty name goes back to the saved one", async ({ page, api }) => {
    api.signIn(learner());
    await open(page, "/profile");
    const name = page.getByRole("main").getByRole("textbox", { name: "Name" });
    await name.fill("");
    await name.blur();
    await expect(name).toHaveValue(data.USER.name);
    expect(api.sent("PUT /api/profile")).toHaveLength(0);
  });

  test("a failed save is named and tried again", async ({ page, api }) => {
    let down = true;
    api.signIn(learner()).on("PUT /api/profile", () => (down ? { status: 503, json: { error: "Down." } } : { json: { ok: true, version: "1760000000000.0.0.1760000000002" } }));
    await open(page, "/profile");
    await page.getByRole("radio", { name: "12 hours" }).click();
    const warning = page.getByText("Your profile changes are not saved to your account yet.");
    await expect(warning).toBeVisible();
    down = false;
    await expect(warning).toBeHidden({ timeout: 30_000 }); // it waits longer after each failure
    expect(lastSave(api).profile?.weeklyHours).toBe(12);
  });

  test("a newer change from another device wins, and the page says so", async ({ page, api }) => {
    api.signIn(learner());
    await open(page, "/profile");
    api.on("PUT /api/profile", { status: 409, json: { stale: true } })
      .on("GET /api/profile", { json: { profile: learner({ profile: { ...about, weeklyHours: 12 }, version: "1760000000000.0.0.1760000000999" }) } });
    await page.getByRole("radio", { name: "8 hours" }).click();
    await expect(page.getByText("Your data was changed on another device, so we loaded the latest version.")).toBeVisible();
    await expect(page.getByRole("radio", { name: "12 hours" })).toBeChecked();
  });

  test("a wrong CV detail can be removed", async ({ page, api }) => {
    api.signIn(learner(cv));
    await open(page, "/profile");
    const main = page.getByRole("main");
    await main.getByRole("button", { name: "Remove headline" }).click();
    await expect(main.getByText("Shop assistant")).toBeHidden();
    await main.getByRole("button", { name: "Remove Cashier" }).click();
    await expect(main.getByRole("heading", { name: "From your CV" })).toBeFocused();
    await expect.poll(() => lastSave(api).cvProfile).toMatchObject({ headline: "", experience: [], languages: ["Bangla"] });
  });

  test("only the CV file can be deleted", async ({ page, api }) => {
    api.signIn(learner(cv)).on("DELETE /api/cv/file", { json: { ok: true } });
    await open(page, "/profile");
    const main = page.getByRole("main");
    await main.getByRole("button", { name: "Delete file" }).click();
    await page.getByRole("dialog", { name: "Delete your CV file?" }).getByRole("button", { name: "Delete file" }).click();
    await expect(main.getByText("nadia.pdf")).toBeHidden();
    await expect(main.getByText("Cashier")).toBeVisible();
    expect(api.sent("DELETE /api/cv/file")[0].query.get("p")).toBe(cv.cvFile!.pathname);
  });

  test("deleting the CV data asks first, and a failure can be tried again", async ({ page, api }) => {
    api.signIn(learner(cv)).on("DELETE /api/cv/file", { status: 500, json: { error: "Down." } });
    await open(page, "/profile");
    const main = page.getByRole("main"), start = main.getByRole("button", { name: "Delete CV data" }), ask = page.getByRole("dialog", { name: "Delete your CV data?" });
    await start.click();
    await ask.getByRole("button", { name: "Cancel" }).click();
    await expect(ask).toBeHidden();
    expect(api.sent("DELETE /api/cv/file")).toHaveLength(0);
    await start.click();
    await ask.getByRole("button", { name: "Delete CV data" }).press("Enter"); // a mouse click blocks the next one for a moment
    await expect(main.getByRole("alert")).toContainText("delete all of your CV data");
    api.on("DELETE /api/cv/file", { json: { was: learner().version, version: "1760000000000.0.1.1760000000003" } });
    await start.click();
    await ask.getByRole("button", { name: "Delete CV data" }).click();
    await expect(main.getByRole("button", { name: "Add your CV" }).or(main.getByRole("link", { name: "Add your CV" }))).toBeVisible();
    await expect(main.getByText("Cashier")).toBeHidden();
  });
});

test.describe("Settings", () => {
  const CHATS = "Save my assistant chats to improve OBHASH";

  test("settings show the profile and lead to the other account pages", async ({ page, api }) => {
    api.signIn(learner());
    await open(page, "/settings");
    const main = page.getByRole("main");
    await expect(main.getByText("Nadia Rahman · Bachelor's degree · 5 h per week")).toBeVisible();
    for (const [name, href] of [["Edit profile", "/profile"], ["Set up reminders", "/reminders"], ["Open your uplift report", "/uplift"]]) {
      await expect(main.getByRole("link", { name })).toHaveAttribute("href", href);
    }
  });

  test("the choice about saving chats is kept on the account", async ({ page, api }) => {
    let chats = "on";
    api.signIn(learner()).on("GET /api/account/ai-text", () => ({ json: { chats } }))
      .on("DELETE /api/account/ai-text", () => ({ json: { chats: (chats = "off") } })).on("PUT /api/account/ai-text", () => ({ json: { chats: (chats = "on") } }));
    await open(page, "/settings");
    const main = page.getByRole("main"), toggle = main.getByRole("switch", { name: CHATS });
    await expect(toggle).toBeChecked();
    await toggle.click();
    await expect(main.getByText("Saved. New chats are not saved.")).toBeVisible();
    await page.reload();
    await expect(toggle).toBeEnabled();
    await expect(toggle).not.toBeChecked();
    await toggle.click();
    await expect(main.getByText("Saved. New chats are saved from now on.")).toBeVisible();
  });

  test("when the choice can't be loaded, the switch is locked until it is", async ({ page, api }) => {
    api.signIn(learner()).on("GET /api/account/ai-text", { status: 500, json: { error: "Down." } });
    await open(page, "/settings");
    const main = page.getByRole("main"), toggle = main.getByRole("switch", { name: CHATS });
    await expect(main.getByRole("alert")).toContainText("load your choice");
    await expect(toggle).toBeDisabled();
    api.on("GET /api/account/ai-text", { json: { chats: "on" } });
    await main.getByRole("button", { name: "Try again" }).click();
    await expect(toggle).toBeEnabled();
    await expect(toggle).toBeChecked();
  });

  test("the learner can download their data", async ({ page, api }) => {
    api.signIn(learner(cv)).on("GET /api/account/export", { json: { signIn: { name: data.USER.name }, profile: { targetRoleId: data.ROLE_ID } } });
    await open(page, "/settings");
    const waiting = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export my data (JSON)" }).click();
    const file = await waiting;
    expect(file.suggestedFilename()).toMatch(/^Nadia-Rahman-OBHASH-data-\d{4}-\d{2}-\d{2}\.json$/);
    expect(JSON.parse(await readFile(await file.path(), "utf8"))).toMatchObject({ account: { profile: { targetRoleId: data.ROLE_ID } }, browser: { profile: { name: data.USER.name } } });
    await expect(page.getByRole("link", { name: "Download my CV file" })).toHaveAttribute("href", `/api/cv/file?p=${encodeURIComponent(cv.cvFile!.pathname)}`);
  });

  test("a failed export says that nothing was downloaded", async ({ page, api }) => {
    api.signIn(learner()).on("GET /api/account/export", { status: 500, json: { error: "Down." } });
    await open(page, "/settings");
    await page.getByRole("button", { name: "Export my data (JSON)" }).click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText("nothing was downloaded");
  });

  test("deleting everything asks first, stays open on a failure, then goes home", async ({ page, api }) => {
    api.signIn(learner()).on("DELETE /api/profile", { status: 500, json: { error: "Down." } });
    await open(page, "/settings");
    const start = page.getByRole("button", { name: "Delete my CV and data" }), ask = page.getByRole("dialog", { name: "Delete your CV and data?" });
    await start.click();
    await ask.getByRole("button", { name: "Cancel" }).click();
    await expect(ask).toBeHidden();
    expect(api.sent("DELETE /api/profile")).toHaveLength(0);
    await start.click();
    await ask.getByRole("button", { name: "Delete everything" }).click();
    await expect(ask.getByRole("alert")).toContainText("delete everything");
    api.on("DELETE /api/profile", { json: { ok: true } }).on("GET /api/profile", { json: { profile: null } });
    await ask.getByRole("button", { name: "Delete everything" }).click();
    await page.waitForURL((url) => url.pathname === "/");
    expect(await page.evaluate(() => localStorage.getItem("obhash-learner") ?? "")).not.toContain(data.USER.name);
  });

  test("closing the account signs the learner out", async ({ page, api }) => {
    api.signIn(learner()).on("PUT /api/account/close", { json: { ok: true } });
    await open(page, "/settings");
    await page.getByRole("button", { name: "Close my account" }).click();
    await page.getByRole("dialog", { name: "Close your account?" }).getByRole("button", { name: "Close my account" }).click();
    await page.waitForURL((url) => url.pathname === "/");
    expect(api.sent("PUT /api/account/close")).toHaveLength(1);
    expect(api.sent("POST /api/auth/sign-out")).toHaveLength(1);
  });
});

test.describe("Reminders", () => {
  const ENDPOINT = "https://push.example.com/this-browser";
  /** Reminders on the account, changed by what the page sends */
  function reminders(api: FakeApi, state: ReminderState) {
    api.signIn(learner()).on("GET /api/reminders", () => ({ json: state }))
      .on("PUT /api/reminders", ({ body }) => {
        const { device, ...schedule } = body as NonNullable<ReminderState["schedule"]> & { device?: { endpoint: string } };
        state = { ...state, schedule, endpoints: device ? [device.endpoint] : state.endpoints };
        return { json: { ok: true } };
      })
      .on("DELETE /api/reminders", () => { state = { ...state, schedule: null, endpoints: [] }; return { json: { ok: true } }; });
  }
  /** Stands in for the browser's own permission question and push service */
  const fakePush = ([endpoint, permission]: [string, NotificationPermission]) => {
    let current: object | null = null;
    const device = { endpoint, toJSON: () => ({ endpoint, keys: { p256dh: "key", auth: "auth" } }), unsubscribe: async () => { current = null; return true; } };
    const registration = { pushManager: { getSubscription: async () => current, subscribe: async () => (current = device) } };
    Object.defineProperty(navigator, "serviceWorker", { value: { getRegistration: async () => registration, register: async () => registration, ready: Promise.resolve(registration), addEventListener() {}, removeEventListener() {} } });
    Notification.requestPermission = async () => permission;
  };
  const schedule = { days: [1, 3, 5], time: "08:00" as const, timeZone: "Asia/Dhaka" };

  test("reminders can be turned on, tested and turned off", async ({ page, api }) => {
    await page.addInitScript(fakePush, [ENDPOINT, "granted"] as [string, NotificationPermission]);
    reminders(api, { schedule: null, endpoints: [], publicKey: "AAAA" });
    api.on("PUT /api/reminders/test", { json: { ok: true } });
    await open(page, "/reminders");
    const main = page.getByRole("main"), toggle = main.getByRole("switch", { name: "Send me reminders" });
    await toggle.click();
    await expect(main.getByText("Reminders are on in this browser.")).toBeVisible();
    await expect(toggle).toBeChecked();
    expect(api.sent("PUT /api/reminders")[0].body).toMatchObject({ days: [1, 3, 5], time: "08:00", device: { endpoint: ENDPOINT } });
    await expect(main.getByRole("region", { name: "Next three reminders" }).getByRole("listitem")).toHaveCount(3);
    await main.getByRole("button", { name: "Send me a test reminder" }).click();
    await expect(main.getByText("Sent. It should appear in a few seconds.")).toBeVisible();
    expect(api.sent("PUT /api/reminders/test")[0].body).toEqual({ endpoint: ENDPOINT });
    await toggle.click();
    await expect(main.getByText("Reminders are off on all your devices.")).toBeVisible();
    await expect(toggle).not.toBeChecked();
  });

  test("blocked notifications are explained and nothing is saved", async ({ page, api }) => {
    await page.addInitScript(fakePush, [ENDPOINT, "denied"] as [string, NotificationPermission]);
    reminders(api, { schedule: null, endpoints: [], publicKey: "AAAA" });
    await open(page, "/reminders");
    await page.getByRole("switch", { name: "Send me reminders" }).click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText("Your browser is blocking notifications.");
    expect(api.sent("PUT /api/reminders")).toHaveLength(0);
  });

  test("the days and time can be changed, up to three days", async ({ page, api }) => {
    reminders(api, { schedule, endpoints: ["https://push.example.com/another"], publicKey: "AAAA" });
    await open(page, "/reminders");
    const main = page.getByRole("main"), day = (name: string) => main.getByRole("button", { name });
    await expect(main.getByText("This browser does not get your reminders.")).toBeVisible();
    await expect(day("Tue, Tuesday")).toBeDisabled();
    await day("Fri, Friday").click();
    await day("Tue, Tuesday").click();
    await main.getByRole("combobox", { name: "Time" }).selectOption("18:00");
    await main.getByRole("button", { name: "Save changes" }).click();
    await expect(main.getByText("Saved.", { exact: true })).toBeVisible();
    expect(api.sent("PUT /api/reminders")[0].body).toMatchObject({ days: [1, 2, 3], time: "18:00" });
  });

  test("reminders that are not set up can't be turned on", async ({ page, api }) => {
    api.signIn(learner());
    await open(page, "/reminders");
    await expect(page.getByText("Reminders are not available yet.")).toBeVisible();
    await expect(page.getByRole("switch", { name: "Send me reminders" })).toBeDisabled();
  });
});

test.describe("Plans", () => {
  test("the sandbox checkout takes no money", async ({ page, api }) => {
    api.signIn(learner());
    await open(page, "/plans");
    const main = page.getByRole("main");
    await expect(main.getByText("We do not take real payments yet", { exact: false })).toBeVisible();
    await expect(main.getByRole("table")).toHaveCount(2);
    await main.getByRole("button", { name: "Pay (sandbox)" }).click();
    await expect(main.getByText("Nothing was charged and nothing was unlocked.", { exact: false })).toBeVisible();
  });

  test("a wrong coupon is refused and a right one brings the total to zero", async ({ page, api }) => {
    api.signIn(learner());
    await open(page, "/plans");
    const main = page.getByRole("main"), code = main.getByRole("textbox", { name: "Coupon code" }), apply = main.getByRole("button", { name: "Apply" });
    await code.fill("NOPE");
    await apply.click();
    await expect(main.getByRole("alert")).toHaveText("This coupon code is not valid.");
    await code.fill("hackathon100");
    await apply.click();
    await expect(main.getByRole("alert")).toBeHidden();
    await main.getByRole("button", { name: "Complete with coupon" }).click();
    await expect(main.getByText("Paid via coupon HACKATHON100. The total is ৳0", { exact: false })).toBeVisible();
  });
});
