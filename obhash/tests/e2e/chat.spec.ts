import type { Page } from "@playwright/test";
import type { SavedProfile } from "../../lib/profile/schema";
import { data, expect, open, test, type Answer } from "./fixtures";

type Part = Record<string, unknown> & { type: string };
/** An answer in the AI SDK's UI message stream format, as /api/assistant sends it */
const stream = (...parts: Part[]): Answer => ({
  contentType: "text/event-stream", headers: { "x-vercel-ai-ui-message-stream": "v1" },
  raw: [{ type: "start" }, { type: "start-step" }, ...parts, { type: "finish-step" }, { type: "finish" }].map((p) => `data: ${JSON.stringify(p)}\n\n`).join("") + "data: [DONE]\n\n",
});
const says = (...pieces: string[]) => stream({ type: "text-start", id: "t1" }, ...pieces.map((delta) => ({ type: "text-delta", id: "t1", delta })), { type: "text-end", id: "t1" });
const wants = (toolName: string, input: unknown) => stream({ type: "tool-input-available", toolCallId: "call-1", toolName, input });

const ROUTE = "POST /api/assistant";
type Sent = { messages: { role: string; parts: Record<string, unknown>[] }[]; context: Record<string, unknown> };
const talk = (page: Page) => page.getByRole("group", { name: "Conversation" });
const box = (page: Page) => page.getByRole("textbox", { name: "Ask the assistant" });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
async function ask(page: Page, text: string) {
  await box(page).fill(text);
  await button(page, "Send").click();
}

test.describe("Chat home", () => {
  test("a learner who is ready for the test is greeted and led to it", async ({ page, api }) => {
    api.signIn();
    await open(page, "/chat");
    await expect(talk(page)).toContainText("Hi Nadia!");
    await expect(talk(page)).toContainText("No AI help is allowed during it.");
    await expect(page.getByRole("link", { name: "Start the test" })).toHaveAttribute("href", "/assessment/check");
    await expect(page.getByRole("list", { name: "Your 3 steps" }).locator("[aria-current=step]")).toHaveText("Know your level");
    await expect(button(page, "Send")).toBeDisabled();
  });

  test("a learner without skills is asked for them, not sent to the test", async ({ page, api }) => {
    api.signIn(data.profile({ confirmedSkills: [] }));
    await open(page, "/chat");
    await expect(page.getByRole("link", { name: "Add your skills" })).toHaveAttribute("href", "/cv");
    await expect(talk(page).getByRole("button", { name: "I don't have a CV" })).toBeVisible();
  });

  test("an open test can be continued", async ({ page, api }) => {
    api.signIn().on("GET /api/assessment/open", { json: { open: { roleId: data.ROLE_ID, form: "A" } } });
    await open(page, "/chat");
    await expect(page.getByRole("link", { name: "Continue your test" })).toHaveAttribute("href", "/assessment/check");
  });

  test("the line under the text box says if chats are saved", async ({ page, api }) => {
    api.signIn();
    await open(page, "/chat");
    await expect(page.getByText("Chats are saved for up to 60 days to improve OBHASH.")).toBeVisible();
    api.on("GET /api/account/ai-text", { json: { chats: "off" } });
    await page.reload();
    await expect(page.getByText("Your chats are not saved. Change this in")).toBeVisible();
    await expect(page.getByRole("main").getByRole("link", { name: "Settings" })).toHaveAttribute("href", "/settings#assistant-chats");
  });
});

test.describe("Messages", () => {
  test("a streamed reply is put together and formatted", async ({ page, api }) => {
    api.signIn().on(ROUTE, says("SQL asks a **data", "base** for rows. ", "See /path."));
    await open(page, "/chat");
    await expect(page.getByRole("link", { name: "Start the test" })).toBeVisible(); // the role is known
    await ask(page, "What is SQL?");
    await expect(talk(page)).toContainText("What is SQL?");
    await expect(talk(page).getByText("database", { exact: true })).toBeVisible();
    await expect(talk(page).getByRole("link", { name: "Learning path" })).toHaveAttribute("href", "/path");
    await expect(box(page)).toHaveValue("");
    const [call] = api.sent(ROUTE), body = call.body as Sent;
    expect(call.headers["x-age-confirmed"]).toBe("yes");
    expect(body.messages.at(-1)).toMatchObject({ role: "user", parts: [{ type: "text", text: "What is SQL?" }] });
    expect(body.context).toMatchObject({ page: "/chat", targetRole: "Junior Data Analyst", cvSkills: 1, baselineScore: null });
    expect(JSON.stringify(body.context), "the model never gets the learner's name").not.toContain("Nadia");
  });

  test("Enter sends and Shift+Enter starts a new line", async ({ page, api }) => {
    api.signIn().on(ROUTE, says("Hello."));
    await open(page, "/chat");
    await box(page).fill("First line");
    await box(page).press("Shift+Enter");
    await box(page).pressSequentially("second line");
    expect(api.sent(ROUTE)).toHaveLength(0);
    await box(page).press("Enter");
    await expect(talk(page)).toContainText("Hello.");
    expect((api.sent(ROUTE)[0].body as Sent).messages.at(-1)!.parts[0].text).toBe("First line\nsecond line");
  });

  test("suggested replies can be clicked", async ({ page, api }) => {
    api.signIn().on(ROUTE, ({ body }) => ((body as Sent).messages.length === 1 ? says("What would you like to do?\n- See my gaps\n- Open my path") : says("Here are your gaps.")));
    await open(page, "/chat");
    await talk(page).getByRole("button", { name: "What is the test like?" }).click();
    await page.getByRole("group", { name: "Suggested replies" }).getByRole("button", { name: "See my gaps" }).click();
    await expect(talk(page)).toContainText("Here are your gaps.");
    await expect(page.getByRole("group", { name: "Suggested replies" })).toHaveCount(0);
    expect((api.sent(ROUTE)[1].body as Sent).messages.at(-1)!.parts[0].text).toBe("See my gaps");
  });

  test("a waiting reply can be stopped and asked for again", async ({ page, api }) => {
    let release = () => {};
    const held = new Promise<void>((done) => { release = done; });
    api.signIn().on(ROUTE, async () => { await held; return says("Too late."); });
    await open(page, "/chat");
    await ask(page, "What is SQL?");
    await expect(talk(page).getByRole("status")).toContainText("Working on a reply");
    await button(page, "Stop").click();
    await expect(talk(page)).toContainText("This question has no answer yet.");
    release();
    api.on(ROUTE, says("A language for data."));
    await talk(page).getByRole("button", { name: "Try again" }).click();
    await expect(talk(page)).toContainText("A language for data.");
    await expect(talk(page)).not.toContainText("Too late.");
  });

  test("a message that is too long can't be sent", async ({ page, api }) => {
    api.signIn();
    await open(page, "/chat");
    await box(page).fill("a".repeat(2_001));
    await expect(page.getByText("Your message is too long. Shorten it to 2,000 characters to send it.")).toBeVisible();
    await expect(button(page, "Send")).toBeDisabled();
    await box(page).press("Enter");
    expect(api.sent(ROUTE)).toHaveLength(0);
    await box(page).fill("a".repeat(2_000));
    await expect(button(page, "Send")).toBeEnabled();
  });
});

test.describe("Failed replies", () => {
  test("a busy assistant says so, and the question can be sent again", async ({ page, api }) => {
    api.signIn().on(ROUTE, { status: 429, json: { error: "The assistant is busy right now. Try again in a minute." } });
    await open(page, "/chat");
    await ask(page, "What is SQL?");
    await expect(talk(page).getByRole("alert")).toContainText("The assistant is busy right now. Try again in a minute.");
    api.on(ROUTE, says("A language for data."));
    await talk(page).getByRole("alert").getByRole("button", { name: "Try again" }).click();
    await expect(talk(page)).toContainText("A language for data.");
    await expect(talk(page).getByRole("alert")).toHaveCount(0);
    await expect(talk(page).getByText("What is SQL?", { exact: true })).toHaveCount(1);
  });

  test("a lost connection is named and keeps the question", async ({ page, api }) => {
    api.signIn().on(ROUTE, { abort: true });
    await open(page, "/chat");
    await ask(page, "What is SQL?");
    await expect(talk(page).getByRole("alert")).toContainText("We couldn't reach the assistant. Check your connection.");
    await talk(page).getByRole("alert").getByRole("button", { name: "Dismiss" }).click();
    await expect(talk(page)).toContainText("This question has no answer yet.");
    await expect(talk(page).getByText("What is SQL?", { exact: true })).toBeVisible();
  });
});

test.describe("Stored chat", () => {
  test("the chat stays after a reload until the learner clears it", async ({ page, api }) => {
    api.signIn().on(ROUTE, says("A language for data."));
    await open(page, "/chat");
    await ask(page, "What is SQL?");
    await expect(talk(page)).toContainText("A language for data.");
    await expect(button(page, "Send")).toBeVisible(); // the reply has finished
    await page.reload();
    await expect(talk(page)).toContainText("A language for data.");
    expect(api.sent(ROUTE), "a reload asks nothing again").toHaveLength(1);

    const sure = page.getByRole("dialog", { name: "Start a new chat?" });
    await button(page, "New chat").click();
    await sure.getByRole("button", { name: "Cancel" }).click();
    await expect(talk(page)).toContainText("A language for data.");
    await button(page, "New chat").click();
    await sure.getByRole("button", { name: "Clear chat" }).click();
    await expect(talk(page)).toContainText("Hi Nadia!");
    await page.reload();
    await expect(talk(page)).toContainText("Hi Nadia!");
    await expect(talk(page)).not.toContainText("A language for data.");
  });
});

test.describe("Actions", () => {
  /** The first request gets the action, the one after the learner's answer gets a closing line */
  const thenDone = (toolName: string, input: unknown) => {
    let n = 0;
    return () => (n++ ? says("All done.") : wants(toolName, input));
  };

  test("a skill is added only after the learner approves it", async ({ page, api }) => {
    api.signIn().on(ROUTE, thenDone("add_skills", { skills: ["MySQL"] }));
    await open(page, "/chat");
    await ask(page, "I know MySQL");
    await expect(talk(page)).toContainText("Add to your skills: SQL");
    expect(api.sent("PUT /api/profile")).toHaveLength(0);
    await talk(page).getByRole("button", { name: "Approve" }).click();
    await expect(talk(page)).toContainText("All done.");
    await expect.poll(() => (api.sent("PUT /api/profile").at(-1)?.body as SavedProfile | undefined)?.confirmedSkills.map((s) => s.skillId)).toEqual(["excel", "sql"]);
    expect(JSON.stringify(api.sent(ROUTE)[1].body)).toContain("Added to your skills: SQL.");
  });

  test("a declined action changes nothing", async ({ page, api }) => {
    api.signIn().on(ROUTE, thenDone("navigate", { page: "/roles" }));
    await open(page, "/chat");
    await ask(page, "Show me the roles");
    await expect(talk(page)).toContainText("Open Target role catalog");
    await talk(page).getByRole("button", { name: "Decline" }).click();
    await expect(talk(page)).toContainText("Open Target role catalog (declined)");
    await expect(talk(page)).toContainText("All done.");
    await expect(page).toHaveURL(/\/chat$/);
  });

  test("an approved page opens", async ({ page, api }) => {
    api.signIn().on(ROUTE, thenDone("navigate", { page: "/roles" }));
    await open(page, "/chat");
    await ask(page, "Show me the roles");
    await talk(page).getByRole("button", { name: "Approve" }).click();
    await expect(page).toHaveURL(/\/roles$/);
    await expect(page.getByRole("heading", { level: 1, name: "Choose your target role" })).toBeVisible();
  });
});
