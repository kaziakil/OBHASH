import { expect, test } from "@playwright/test";

// The real dev server, without a browser and signed out. It may use the real database, so every request here is one the
// server must refuse, or reads public data. Never add a request that could save something.

const ROLE = "junior-data-analyst", ID = "0190a000-0000-7000-8000-000000000001";

test.beforeEach(({}, info) => { test.skip(info.project.name !== "desktop", "No screen is used, so once is enough"); });

for (const path of [
  "/api/profile", "/api/account/ai-text", "/api/account/export", "/api/coach", `/api/path/${ROLE}`, "/api/portfolio", "/api/interview", `/api/interview/${ID}`,
  "/api/reminders", `/api/uplift/${ROLE}`, `/api/assessment/${ROLE}`, `/api/assessment/session/${ID}`,
]) {
  test(`GET ${path} refuses a visitor`, async ({ request }) => {
    const res = await request.get(path);
    expect(res.status()).toBe(401);
    expect(await res.json()).toEqual({ error: "Sign in first." });
  });
}

for (const [method, path] of [
  ["PUT", "/api/profile"], ["DELETE", "/api/profile"], ["PUT", "/api/account/close"], ["DELETE", "/api/account/close"], ["PUT", "/api/account/ai-text"], ["PUT", "/api/cv/consent"],
  ["POST", "/api/coach"], ["POST", "/api/interview"], ["POST", `/api/interview/${ID}/answer`], ["PUT", "/api/path/progress"], ["POST", "/api/path/check"], ["POST", "/api/path/time"], ["POST", "/api/path/report"],
  ["POST", "/api/portfolio"], ["PUT", `/api/portfolio/${ID}`], ["DELETE", `/api/portfolio/${ID}`], ["PUT", "/api/reminders"], ["PUT", `/api/uplift/${ROLE}/share`], ["DELETE", `/api/uplift/${ROLE}/share`],
  ["POST", `/api/assessment/${ROLE}/prepare`], ["POST", `/api/assessment/session/${ID}/extend`],
]) {
  test(`${method} ${path} refuses a visitor`, async ({ request }) => {
    expect((await request.fetch(path, { method, data: {} })).status()).toBe(401);
  });
}

test("a visitor has no open test and no results", async ({ request }) => {
  expect(await (await request.get("/api/assessment/open")).json()).toEqual({ open: null });
  expect(await (await request.get("/api/assessment/results")).json()).toEqual({ waiting: [], results: {} });
});

test("requests from another website are refused before any route runs", async ({ request }) => {
  for (const headers of [{ origin: "https://evil.example" }, { "sec-fetch-site": "cross-site" }, { "sec-fetch-site": "same-site" }] as Record<string, string>[]) {
    const res = await request.post("/api/contact", { headers, data: {} });
    expect(res.status()).toBe(403);
    expect(await res.json()).toEqual({ error: "Not allowed." });
  }
  expect((await request.get("/api/roles", { headers: { "sec-fetch-site": "cross-site" } })).status()).toBe(403);
});

test("our own pages pass that check", async ({ request, baseURL }) => {
  const res = await request.post("/api/contact", { headers: { origin: new URL(baseURL!).origin }, data: {} });
  expect(res.status()).toBe(400); // let through, then refused for its empty fields
});

test("the contact form refuses messages it can't use", async ({ request }) => {
  const post = async (data: string, type = "application/json") => (await request.post("/api/contact", { headers: { "content-type": type }, data: Buffer.from(data) })).status();
  expect(await post("name=x", "application/x-www-form-urlencoded")).toBe(415);
  expect(await post("{not json")).toBe(400);
  expect(await post(JSON.stringify({ name: "Test", email: "not-an-email", topic: "learner", message: "Hi" }))).toBe(400);
  expect(await post(JSON.stringify({ message: "x".repeat(20_001) }))).toBe(413);
});

test("Google is the only way in", async ({ request }) => {
  for (const path of ["sign-up/email", "sign-in/email", "request-password-reset"]) {
    expect((await request.post(`/api/auth/${path}`, { data: {} })).status(), path).toBe(404);
  }
});

for (const job of ["ai-logs", "import-jobs", "links", "questions", "reminders"]) {
  test(`the ${job} job runs only with the right secret`, async ({ request }) => {
    expect((await request.get(`/api/jobs/${job}`)).status()).toBe(401);
    expect((await request.get(`/api/jobs/${job}`, { headers: { authorization: "Bearer wrong-secret-for-a-test" } })).status()).toBe(401);
  });
}

test("the hand-over that writes tests needs our signature", async ({ request }) => {
  expect((await request.post(`/api/assessment/${ROLE}/continue`, { headers: { "x-assessment-signature": "wrong" } })).status()).toBe(403);
});

test("pages carry the security headers", async ({ request }) => {
  const h = (await request.get("/")).headers();
  expect(h).toMatchObject({ "x-frame-options": "DENY", "x-content-type-options": "nosniff", "referrer-policy": "strict-origin-when-cross-origin", "cross-origin-opener-policy": "same-origin" });
  expect(h["strict-transport-security"]).toContain("max-age=");
  expect(h["permissions-policy"]).toContain("geolocation=()");
  for (const rule of ["default-src 'self'", "object-src 'none'", "frame-ancestors 'none'", "form-action 'self'"]) expect(h["content-security-policy"]).toContain(rule);
  expect(h["x-powered-by"]).toBeUndefined();
});

test("a shared result stays out of search engines and does not pass its address on", async ({ request }) => {
  const h = (await request.get("/verify/fake-id")).headers();
  expect(h["x-robots-tag"]).toBe("noindex");
  expect(h["referrer-policy"]).toBe("no-referrer");
});

test("the old sample link leads to the example", async ({ request }) => {
  const res = await request.get("/verify/nadia-jda-1", { maxRedirects: 0 });
  expect(res.status()).toBe(307);
  expect(res.headers().location).toMatch(/\/verify\/example$/);
});

test("the public files are served", async ({ request }) => {
  const text = async (path: string) => { const res = await request.get(path); expect(res.status(), path).toBe(200); return res.text(); };
  const security = await text("/.well-known/security.txt");
  expect(security).toContain("/contact?topic=security");
  expect(Date.parse(security.match(/^Expires: (.+)$/m)![1])).toBeGreaterThan(Date.now());
  expect(await text("/robots.txt")).toContain("Disallow: /dashboard");
  expect(await text("/sitemap.xml")).toContain("/pricing");
  expect(JSON.parse(await text("/manifest.webmanifest"))).toMatchObject({ short_name: "OBHASH", start_url: "/dashboard" });
});

test("roles and skills are public", async ({ request }) => {
  const roles = await (await request.get("/api/roles")).json() as { id: string }[];
  expect(roles.length).toBeGreaterThan(0);
  expect(await (await request.get(`/api/roles/${roles[0].id}`)).json()).toMatchObject({ id: roles[0].id, skills: expect.any(Array) });
  expect((await request.get("/api/roles/not-a-real-id")).status()).toBe(404);
  expect((await (await request.get("/api/skills")).json() as unknown[]).length).toBeGreaterThan(0);
});

test("job matches are private, and the page is missing while no job source is approved", async ({ request }) => {
  const { status, page } = { status: (await request.get("/api/job-matches")).status(), page: (await request.get("/jobs")).status() };
  expect([[404, 404], [401, 200]]).toContainEqual([status, page]);
});
