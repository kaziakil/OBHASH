// The admin sign-in and every /api/admin route
import { call, db, learner, load, reset, route, signIn } from "../helpers/server.mjs";
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { hashPassword } from "better-auth/crypto";

process.env.ADMIN_AUTH_SECRET = "test-admin-secret-1234567890-abcdefgh";
const session = await route("admin/session"), me = await route("admin/me"), log = await route("admin/log");
const learners = await route("admin/learners"), oneLearner = await route("admin/learners/[id]"), blockLearner = await route("admin/learners/[id]/block"), overviewRoute = await route("admin/overview"), messagesRoute = await route("admin/messages"), messageRoute = await route("admin/messages/[id]");
const { adminAuth } = await load("lib/admin/auth.ts");

const PASSWORD = "right-password-1234567890", HASH = await hashPassword(PASSWORD); // slow on purpose, so only once
let net = 0;
const admin = (email = "boss@example.com", more = {}) => db.adminUser.create({ data: {
  id: `id-${email}`, name: email, email, role: "admin", ...more,
  accounts: { create: { id: `acc-${email}`, accountId: `id-${email}`, providerId: "credential", password: HASH } },
} });
const login = (json, ip = `10.0.0.${++net}`) => call(session.PUT, { method: "PUT", json, headers: { "x-forwarded-for": ip } });
const cookieOf = (r) => r.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
/** Signs in and returns the headers for later requests */
const enter = async (email = "boss@example.com") => { const r = await login({ email, password: PASSWORD }); assert.equal(r.status, 200, r.text); return { cookie: cookieOf(r) }; };

/** Every admin handler except /session. Add each new one here. */
const HANDLERS = { "GET me": me.GET, "GET log": log.GET, "GET learners": learners.GET, "GET learner": oneLearner.GET, "DELETE learner": oneLearner.DELETE, "PUT block": blockLearner.PUT, "GET overview": overviewRoute.GET, "GET messages": messagesRoute.GET, "PUT message": messageRoute.PUT };

beforeEach(reset);

test("the right password opens the panel, also with capitals in the email", async () => {
  await admin();
  const r = await login({ email: " Boss@Example.com ", password: PASSWORD });
  assert.equal(r.status, 200); assert.deepEqual(r.body, { email: "boss@example.com" });
  const set = r.headers.getSetCookie().join("\n");
  assert.match(set, /^__Secure-obhash-admin\.session_token=/m);
  assert.match(set, /HttpOnly/i); assert.match(set, /Secure/); assert.match(set, /SameSite=Strict/i); assert.match(set, /Max-Age=28800/);
  assert.deepEqual((await call(me.GET, { headers: { cookie: cookieOf(r) } })).body, { email: "boss@example.com" });
});

test("wrong password, unknown email and a switched-off admin look the same", async () => {
  await admin(); await admin("off@example.com", { banned: true });
  for (const json of [{ email: "boss@example.com", password: "wrong" }, { email: "nobody@example.com", password: PASSWORD }, { email: "off@example.com", password: PASSWORD }, {}]) {
    const r = await login(json);
    assert.equal(r.status, 401); assert.deepEqual(r.body, { error: "Wrong email or password." }); assert.deepEqual(r.headers.getSetCookie(), []);
  }
  assert.equal(await db.adminSession.count(), 0);
});

test("the 11th try in a minute from one address is refused", async () => {
  for (let i = 0; i < 10; i++) assert.equal((await login({ email: "a@example.com", password: "x" }, "9.9.9.9")).status, 401);
  assert.equal((await login({ email: "a@example.com", password: "x" }, "9.9.9.9")).status, 429);
});

test("only the role admin counts", async () => {
  await admin("none@example.com", { role: null }); await admin("user@example.com", { role: "user" });
  for (const email of ["none@example.com", "user@example.com"]) assert.equal((await call(me.GET, { headers: await enter(email) })).status, 401);
});

test("every route refuses strangers, learners, and ended or false sessions", async () => {
  await admin(); await learner("me"); signIn("me", "Nadia"); // signed in with Google
  const out = await enter(); assert.equal((await call(session.DELETE, { method: "DELETE", headers: out })).status, 200);
  const old = await enter(); await db.adminSession.updateMany({ data: { expiresAt: new Date(0) } });
  const row = await db.adminSession.findFirst();
  const unsigned = { cookie: `__Secure-obhash-admin.session_token=${row.token}` };
  await db.adminSession.deleteMany(); const off = await enter(); await db.adminUser.updateMany({ data: { banned: true } });
  for (const [name, handler] of Object.entries(HANDLERS)) for (const headers of [{}, out, old, unsigned, off, { cookie: "__Secure-obhash-admin.session_token=made.up" }]) {
    const r = await call(handler, { headers, params: { id: "00000000-0000-7000-8000-000000000000" } });
    assert.equal(r.status, 401, name); assert.deepEqual(r.body, { error: "Sign in first." }); assert.equal(r.headers.get("cache-control"), "private, no-store");
  }
});

test("a password is the only way in: no sign-up, no Google", async () => {
  const { api, options } = adminAuth();
  assert.equal(options.socialProviders, undefined);
  await assert.rejects(api.signUpEmail({ body: { email: "new@example.com", password: PASSWORD, name: "New" } }));
  await assert.rejects(api.signInSocial({ body: { provider: "google" } }));
  assert.equal(await db.adminUser.count(), 0);
});
