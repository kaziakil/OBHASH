// Paging of the admin lists: the log has 50 rows a page, and a huge page number is capped instead of reaching the database
import { call, db, reset, route } from "../helpers/server.mjs";
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { hashPassword } from "better-auth/crypto";

process.env.ADMIN_AUTH_SECRET = "test-admin-secret-1234567890-abcdefgh";
const session = await route("admin/session"), log = await route("admin/log"), messages = await route("admin/messages");
const PASSWORD = "right-password-1234567890", HASH = await hashPassword(PASSWORD);
let net = 0;

async function signedIn() {
  await db.adminUser.create({ data: { id: "boss", name: "boss@example.com", email: "boss@example.com", role: "admin",
    accounts: { create: { id: "acc-boss", accountId: "boss", providerId: "credential", password: HASH } } } });
  const r = await call(session.PUT, { method: "PUT", json: { email: "boss@example.com", password: PASSWORD }, headers: { "x-forwarded-for": `10.5.${++net}.1` } });
  assert.equal(r.status, 200, r.text);
  return { cookie: r.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ") };
}

beforeEach(reset);

test("the log holds 50 rows a page, and its page count follows that", async () => {
  const h = await signedIn();
  await db.adminLog.createMany({ data: Array.from({ length: 60 }, (_, i) => ({ adminEmail: "boss@example.com", action: "view", targetId: `t-${i}` })) });
  const p1 = await call(log.GET, { headers: h, query: { page: "1" } }), p2 = await call(log.GET, { headers: h, query: { page: "2" } });
  assert.equal(p1.status, 200);
  assert.deepEqual([p1.body.rows.length, p2.body.rows.length, p1.body.total, p1.body.pages], [50, 10, 60, 2]);
  const first = new Set(p1.body.rows.map((r) => r.id));
  assert.equal(p2.body.rows.some((r) => first.has(r.id)), false);
});

test("a huge page number is capped, and is answered without an error", async () => {
  const h = await signedIn();
  for (const route of [log, messages]) {
    const r = await call(route.GET, { headers: h, query: { page: String(Number.MAX_SAFE_INTEGER) } });
    assert.equal(r.status, 200);
    assert.equal(r.body.page, 100000);
    assert.deepEqual(r.body.rows, []);
  }
});
