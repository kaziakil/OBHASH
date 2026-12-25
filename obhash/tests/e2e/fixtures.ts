import { test as base, expect, type Page, type Request } from "@playwright/test";
import type { SavedProfile } from "../../lib/profile/schema";
import * as data from "./data";

// Every request to /api and to other websites is answered here, inside the browser. So the tests need no Google sign-in,
// send nothing to AI, and never read or change the database behind the dev server. The real API has its own tests: tests/integration.

export { expect, data };

export type Call = { method: string; path: string; query: URLSearchParams; body: unknown; headers: Record<string, string> };
/** `raw` sends a body as it is (a stream, a file). `abort` acts as a lost connection. */
export type Answer = { status?: number; json?: unknown; raw?: string; contentType?: string; headers?: Record<string, string>; abort?: true };
type Reply = Answer | ((call: Call) => Answer | Promise<Answer>);

export class FakeApi {
  /** Every request so far, oldest first */
  readonly calls: Call[] = [];
  /** Requests that no answer was set for. The test fails when there are any. */
  readonly unexpected: string[] = [];
  private replies = new Map<string, Reply>();
  private user: typeof data.USER | null = null;
  private saved: SavedProfile | null = null;

  /**
   * Answers a request: api.on("GET /api/path/:roleId", { json: ... }), or a function of the call for answers that change.
   * The latest answer for the same words wins, and exact paths win over ones with ":".
   */
  on(route: string, reply: Reply) { this.replies.set(route, reply); return this; }
  /** The requests to one route, such as api.sent("PUT /api/profile") */
  sent(route: string) { return this.calls.filter((c) => matches(route, `${c.method} ${c.path}`)); }

  /** Signed in with a saved profile. `null`: a new account that has not done onboarding. */
  signIn(profile: SavedProfile | null = data.profile()) { this.user = data.USER; this.saved = profile; return this; }
  signOut() { this.user = null; this.saved = null; return this; }
  /** Signed in, with results of the baseline (and the re-test) on the account */
  signInWithResults(...forms: ReturnType<typeof data.result>[]) {
    const results = data.results(...forms);
    this.on("GET /api/assessment/results", { json: results });
    return this.signIn(data.profile({ results: results.results }));
  }

  constructor() {
    const now = Date.now();
    this.on("GET /api/auth/get-session", () => ({
      json: this.user && {
        session: { id: "session-1", userId: this.user.id, token: "test", expiresAt: new Date(now + 86_400_000), createdAt: new Date(now), updatedAt: new Date(now) },
        user: { ...this.user, emailVerified: true, image: null, createdAt: new Date(now), updatedAt: new Date(now) },
      },
    }));
    this.on("POST /api/auth/sign-out", () => { this.signOut(); return { json: { success: true } }; });
    this.on("GET /api/profile", () => ({ json: { profile: this.saved } }));
    this.on("PUT /api/profile", ({ body }) => {
      const version = `1760000000000.0.0.${Date.now()}`;
      this.saved = { ...data.profile(), ...this.saved, ...(body as Partial<SavedProfile>), version };
      return { json: { ok: true, version } };
    });
    this.on("DELETE /api/profile", () => { this.saved = null; return { json: { ok: true } }; });
    this.on("GET /api/account/ai-text", { json: { chats: "on" } });
    this.on("GET /api/skills", { json: data.skills });
    this.on("GET /api/roles", { json: [data.role, data.otherRole] });
    this.on("GET /api/roles/:id", ({ path }) => {
      const found = [data.role, data.otherRole].find((r) => r.id === path.split("/").at(-1));
      return found ? { json: found } : { status: 404, json: { error: "Not found." } };
    });
    this.on("POST /api/roles/near", { json: [data.otherRole] });
    this.on("GET /api/assessment/results", { json: data.results() });
    this.on("GET /api/assessment/open", { json: { open: null } });
    this.on("GET /api/assessment/:roleId", { json: data.assessment });
    this.on("POST /api/assessment/:roleId/prepare", { json: { ok: true } });
    this.on("GET /api/path/:roleId", { json: data.path() });
    this.on("POST /api/path/time", { json: { ok: true } });
    this.on("GET /api/portfolio", { json: { items: [] } });
    this.on("GET /api/uplift/:roleId", { status: 404, json: { error: "No report." } });
    this.on("GET /api/interview", { json: { interviews: [], nextStartAt: null } });
    this.on("GET /api/reminders", { json: { schedule: null, endpoints: [], publicKey: null } });
    this.on("GET /api/job-matches", { json: [] });
  }

  async answer(request: Request): Promise<Answer> {
    const url = new URL(request.url());
    let body: unknown = request.postData();
    try { body = JSON.parse(body as string); } catch { /* not JSON: kept as text */ }
    const call: Call = { method: request.method(), path: url.pathname, query: url.searchParams, body, headers: request.headers() };
    this.calls.push(call);
    const key = `${call.method} ${call.path}`;
    const routes = [...this.replies.keys()].filter((r) => matches(r, key)).sort((a, b) => a.split(":").length - b.split(":").length);
    if (!routes.length) { this.unexpected.push(key); return { status: 501, json: { error: `No fake answer for ${key}` } }; }
    const reply = this.replies.get(routes[0])!;
    return typeof reply === "function" ? reply(call) : reply;
  }

  async start(page: Page) {
    await page.context().route(() => true, async (route) => {
      const request = route.request(), url = new URL(request.url());
      if (!/^https?:$/.test(url.protocol)) return route.continue();
      if (!["localhost", "127.0.0.1"].includes(url.hostname)) return route.abort();
      if (!url.pathname.startsWith("/api/")) return route.continue();
      const a = await this.answer(request);
      if (a.abort) return route.abort("internetdisconnected").catch(() => {});
      await route.fulfill({
        status: a.status ?? 200, headers: a.headers,
        contentType: a.contentType ?? "application/json", body: a.raw ?? JSON.stringify(a.json ?? null),
      }).catch(() => {}); // the page went away before its answer
    });
  }
}

/** ":" stands for one part of the path */
function matches(route: string, key: string) {
  const a = route.split("/"), b = key.split("/");
  return a.length === b.length && a.every((part, i) => part.startsWith(":") || part === b[i]);
}

export const test = base.extend<{ api: FakeApi }>({
  api: [async ({ page }, use) => {
    const api = new FakeApi();
    await api.start(page);
    // The badge of `next dev` lies over buttons in the corner. It is not part of the app.
    await page.addInitScript(() => {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync("nextjs-portal { display: none !important; }");
      document.adoptedStyleSheets.push(sheet);
    });
    await use(api);
    expect(api.unexpected, "requests without a fake answer").toEqual([]);
  }, { auto: true }],
});

/** Opens a page of the app and waits for its main heading */
export async function open(page: Page, path: string) {
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
}
