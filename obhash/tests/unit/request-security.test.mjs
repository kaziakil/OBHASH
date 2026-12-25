import { load } from "../helpers/unit.mjs";
import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, test } from "node:test";

const { config, proxy } = await load("proxy.ts");
const { fromCron } = await load("lib/cron.ts");
const { perMinute, readJson } = await load("lib/request.ts");
const { EXPIRES, securityTxt } = await load("lib/security-txt.ts");

describe("requests from other websites", () => {
  const ask = (method, headers = {}, path = "/api/profile") => proxy(new Request(`https://app.test${path}`, { method, headers: { host: "app.test", ...headers } }));
  const allowed = (...a) => assert.equal(ask(...a), undefined, JSON.stringify(a));
  const refused = (...a) => assert.equal(ask(...a)?.status, 403, JSON.stringify(a));

  test("our own pages may do everything", () => { for (const m of ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE"]) allowed(m, { "sec-fetch-site": "same-origin" }); });
  test("another website, or another subdomain, may not even read", () => {
    for (const site of ["cross-site", "same-site"]) for (const m of ["GET", "POST", "PUT", "DELETE"]) refused(m, { "sec-fetch-site": site });
  });
  test("an address typed by the learner may read but not change", () => {
    allowed("GET", { "sec-fetch-site": "none" });
    refused("POST", { "sec-fetch-site": "none" });
  });
  test("the way back from Google may pass, but only to read and only under /api/auth/", () => {
    const cross = { "sec-fetch-site": "cross-site" };
    allowed("GET", cross, "/api/auth/callback/google?code=1");
    refused("POST", cross, "/api/auth/sign-out");
    refused("GET", cross, "/api/authors");
    refused("GET", cross, "/api/profile?next=/api/auth/");
  });
  test("an older browser is judged by its Origin", () => {
    allowed("POST", { origin: "https://app.test" });
    for (const origin of ["https://evil.test", "https://app.test.evil.test", "https://app.test:8443", "null", "nonsense"]) refused("POST", { origin });
  });
  test("a matching Origin does not help when the browser says cross-site", () => refused("POST", { "sec-fetch-site": "cross-site", origin: "https://app.test" }));
  test("a server without these headers may call, because it carries a secret instead", () => { allowed("POST"); allowed("GET"); });
  test("a refusal is never cached and says little", async () => {
    const res = ask("POST", { "sec-fetch-site": "cross-site" });
    assert.equal(res.headers.get("cache-control"), "private, no-store");
    assert.deepEqual(await res.json(), { error: "Not allowed." });
  });
  test("it guards every API route", () => assert.equal(config.matcher, "/api/:path*"));
});

describe("cron secret", () => {
  const SECRET = "0123456789abcdef";
  const from = (authorization) => fromCron(new Request("https://app.test/api/jobs/x", { headers: authorization === undefined ? {} : { authorization } }));
  beforeEach(() => { process.env.CRON_SECRET = SECRET; });
  afterEach(() => { delete process.env.CRON_SECRET; });
  test("the right secret passes", () => assert.equal(from(`Bearer ${SECRET}`), true));
  test("a missing, wrong or badly written secret does not", () => {
    for (const given of [undefined, "", "Bearer", SECRET, `Bearer ${SECRET}x`, `Bearer ${SECRET.slice(1)}`, `bearer ${SECRET}`, `Bearer ${SECRET.toUpperCase()}`]) assert.equal(from(given), false, String(given));
  });
  test("nobody passes when no secret is set", () => {
    delete process.env.CRON_SECRET;
    for (const given of [undefined, "Bearer", "Bearer ", "Bearer undefined"]) assert.equal(from(given), false, String(given));
  });
  test("a secret under 16 characters is never accepted", () => {
    process.env.CRON_SECRET = SECRET.slice(1);
    assert.equal(from(`Bearer ${SECRET.slice(1)}`), false);
  });
});

describe("request body", () => {
  const post = (body, headers) => new Request("https://app.test/api/x", { method: "POST", body, headers });
  test("JSON is read", async () => assert.deepEqual(await readJson(post('{"a":[1]}')), { a: [1] }));
  test("an empty or broken body is null", async () => { for (const body of ["", "{", "hello"]) assert.equal(await readJson(post(body)), null, body); });
  test("the limit counts characters and includes the last one", async () => {
    assert.equal(await readJson(post('"12345678"'), 10), "12345678");
    assert.equal(await readJson(post('"123456789"'), 10), null);
  });
  test("Bangla text gets the same number of characters", async () => assert.equal(await readJson(post('"কখগঘঙচছজ"'), 10), "কখগঘঙচছজ"));
  test("the usual limit is 20,000 characters", async () => {
    assert.equal((await readJson(post(JSON.stringify("a".repeat(19_998))))).length, 19_998);
    assert.equal(await readJson(post(JSON.stringify("a".repeat(19_999)))), null);
  });
  test("a body that says it is far too long is refused unread", async () => {
    const req = { headers: new Headers({ "content-length": "41" }), text: () => assert.fail("the body was read") };
    assert.equal(await readJson(req, 10), null);
  });
  test("a body that lies about its length is still refused", async () => {
    assert.equal(await readJson({ headers: new Headers({ "content-length": "1" }), text: async () => '"123456789"' }, 10), null);
  });
  test("a connection that breaks gives null", async () => assert.equal(await readJson({ headers: new Headers(), text: async () => { throw new Error("aborted"); } }), null));
});

describe("rate limit", () => {
  test("requests over the limit are stopped, each key for itself", () => {
    const tooMany = perMinute(2);
    assert.deepEqual([tooMany("a"), tooMany("a"), tooMany("a"), tooMany("b")], [false, false, true, false]);
  });
  test("two limits do not share their counts", () => {
    const one = perMinute(1), two = perMinute(1);
    one("a");
    assert.equal(two("a"), false);
  });
  test("a minute later there is room again", (t) => {
    t.mock.timers.enable({ apis: ["Date"], now: 1_000_000 });
    const tooMany = perMinute(1);
    tooMany("a");
    t.mock.timers.tick(59_999);
    assert.equal(tooMany("a"), true);
    t.mock.timers.tick(60_000);
    assert.equal(tooMany("a"), false);
  });
});

describe("security.txt", () => {
  test("it has the fields of RFC 9116 for the site it is on", () => assert.deepEqual(securityTxt("https://app.test").trimEnd().split("\n"), [
    "Contact: https://app.test/contact?topic=security", `Expires: ${EXPIRES}`, "Preferred-Languages: en",
    "Canonical: https://app.test/.well-known/security.txt", "Policy: https://app.test/security",
  ]));
  // Fails on purpose when the date comes near: a person checks the contact form and moves EXPIRES forward.
  test("it is valid for at least 30 more days and under a year", () => {
    const days = Math.floor((Date.parse(EXPIRES) - Date.now()) / 86_400_000);
    assert.ok(days >= 30 && days < 365, `EXPIRES in lib/security-txt.ts is ${days} days away`);
  });
});
