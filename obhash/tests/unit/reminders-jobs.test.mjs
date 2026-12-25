import { load } from "../helpers/unit.mjs";
import assert from "node:assert/strict";
import { afterEach, describe, test } from "node:test";

const { MAX_DAYS, nextReminder, scheduleSchema, TIMES } = await load("lib/reminders/schedule.ts");
const { deviceSchema, messageFor, publicKey } = await load("lib/reminders/server.ts");
const { plainLine, plainText } = await load("lib/jobs/plain-text.ts");
const { jobsOpen, jobSources, knownSources } = await load("lib/jobs/open.ts");
const { remotive } = await load("lib/jobs/sources/remotive.ts");
const { himalayas } = await load("lib/jobs/sources/himalayas.ts");
const { jobicy } = await load("lib/jobs/sources/jobicy.ts");

const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
const next = (timeZone, days, time, after) => nextReminder({ timeZone, days, time }, new Date(after)).toISOString();

describe("next reminder", () => {
  // 2026-12-25 is a Friday
  test("the chosen hour is the learner's own", () => {
    assert.equal(next("UTC", [5], "18:00", "2026-12-25T10:00:00Z"), "2026-12-25T18:00:00.000Z");
    assert.equal(next("Asia/Dhaka", [5], "18:00", "2026-12-25T10:00:00Z"), "2026-12-25T12:00:00.000Z");
    assert.equal(next("Asia/Kathmandu", [5], "18:00", "2026-12-25T10:00:00Z"), "2026-12-25T12:15:00.000Z");
  });
  test("the chosen day is the learner's own, also when UTC has another", () => {
    assert.equal(next("Asia/Dhaka", [6], "08:00", "2026-12-25T20:00:00Z"), "2026-12-26T02:00:00.000Z"); // already Saturday there
    assert.equal(next("Pacific/Kiritimati", [0], "08:00", "2026-12-25T20:00:00Z"), "2026-12-26T18:00:00.000Z");
    assert.equal(next("America/Los_Angeles", [5], "20:00", "2026-12-26T02:00:00Z"), "2026-12-26T04:00:00.000Z"); // still Friday there
  });
  test("a reminder due exactly now moves to the next week", () => {
    assert.equal(next("UTC", [5], "08:00", "2026-12-25T08:00:00Z"), "2027-01-01T08:00:00.000Z");
    assert.equal(next("UTC", [5], "08:00", "2026-12-25T07:59:59.999Z"), "2026-12-25T08:00:00.000Z");
  });
  test("the nearest of several days wins, whatever their order", () => assert.equal(next("UTC", [3, 1, 0], "12:00", "2026-12-25T13:00:00Z"), "2026-12-27T12:00:00.000Z"));
  test("the hour stays the same when summer time starts and ends", () => {
    assert.equal(next("America/New_York", [6], "08:00", "2027-03-12T12:00:00Z"), "2027-03-13T13:00:00.000Z");
    assert.equal(next("America/New_York", [0], "08:00", "2027-03-13T14:00:00Z"), "2027-03-14T12:00:00.000Z");
    assert.equal(next("America/New_York", [0], "08:00", "2027-11-06T14:00:00Z"), "2027-11-07T13:00:00.000Z");
    assert.equal(next("Europe/London", [0], "08:00", "2027-03-27T09:00:00Z"), "2027-03-28T07:00:00.000Z");
  });
  test("it is always later than now and never more than a day away when every day is chosen", () => {
    for (const zone of ["Asia/Dhaka", "Pacific/Kiritimati", "Pacific/Pago_Pago", "Asia/Tokyo"]) for (const time of TIMES) for (let h = 0; h < 24; h++) {
      const after = Date.UTC(2026, 11, 31, h, 30);
      const wait = nextReminder({ timeZone: zone, days: EVERY_DAY, time }, new Date(after)).getTime() - after;
      assert.ok(wait > 0 && wait <= 86_400_000, `${zone} ${time} from ${h}:30`);
    }
  });
  test("no chosen day is an error", () => assert.throws(() => next("UTC", [], "08:00", "2026-12-25T08:00:00Z")));
});

describe("reminder settings", () => {
  const good = { days: [1, 3, 5], time: "08:00", timeZone: "Asia/Dhaka" };
  const ok = (change) => scheduleSchema.safeParse({ ...good, ...change }).success;
  test("one to three different days are allowed", () => {
    assert.equal(MAX_DAYS, 3);
    assert.ok(ok({}) && ok({ days: [0] }) && ok({ days: [6] }));
    for (const days of [[], [0, 1, 2, 3], [1, 1], [7], [-1], [1.5]]) assert.equal(ok({ days }), false, JSON.stringify(days));
  });
  test("only the offered hours are allowed, so no reminder comes at night", () => {
    for (const time of TIMES) assert.ok(ok({ time }));
    for (const time of ["03:00", "8:00", "23:00", ""]) assert.equal(ok({ time }), false, time);
  });
  test("an unknown time zone is refused", () => { for (const timeZone of ["Mars/Base", "", "x".repeat(61)]) assert.equal(ok({ timeZone }), false, timeZone); });
});

describe("reminder device", () => {
  const keys = { p256dh: "B".repeat(87), auth: "a".repeat(22) };
  const ok = (endpoint, k = keys) => deviceSchema.safeParse({ endpoint, keys: k }).success;
  test("the push services of the browsers are allowed", () => {
    for (const host of ["fcm.googleapis.com", "updates.push.services.mozilla.com", "web.push.apple.com", "wns2-par02p.notify.windows.com"]) assert.ok(ok(`https://${host}/send/abc`), host);
  });
  test("our server never posts to any other address", () => {
    for (const url of [
      "http://fcm.googleapis.com/x", "https://localhost/x", "https://169.254.169.254/x", "https://fcm.googleapis.com.evil.com/x", "https://evilfcm.googleapis.com/x",
      "https://evilpush.apple.com/x", "https://fcm.googleapis.com:8443/x", "https://user@fcm.googleapis.com/x", "https://evil.com/fcm.googleapis.com", "not a link",
    ]) assert.equal(ok(url), false, url);
  });
  test("broken keys are refused", () => {
    assert.equal(ok("https://fcm.googleapis.com/x", { ...keys, p256dh: "short" }), false);
    assert.equal(ok("https://fcm.googleapis.com/x", { ...keys, auth: "not base64!!!!!!!!" }), false);
  });
});

describe("reminder message", () => {
  test("it points to the learner's next step", () => {
    for (const [args, url] of [[[null, [], false], "/roles"], [["r", [], true], "/assessment/check"], [["r", ["A"], true], "/path"], [["r", ["A"], false], "/readiness"], [["r", ["A", "B"], true], "/uplift"]]) {
      assert.equal(messageFor(...args).url, url);
    }
  });
  test("it holds no job name or score, because a locked screen shows it", () => {
    for (const forms of [[], ["A"], ["A", "B"]]) { const m = messageFor("junior-data-analyst", forms, true); assert.doesNotMatch(`${m.title} ${m.body}`, /analyst|\d|%/i); }
  });
  test("reminders are off until both push keys are set", () => {
    try {
      assert.equal(publicKey(), null);
      process.env.VAPID_PUBLIC_KEY = "public";
      assert.equal(publicKey(), null);
      process.env.VAPID_PRIVATE_KEY = "private";
      assert.equal(publicKey(), "public");
    } finally { delete process.env.VAPID_PUBLIC_KEY; delete process.env.VAPID_PRIVATE_KEY; }
  });
});

describe("advert text", () => {
  test("paragraphs and list items stay on their own lines", () => assert.equal(plainText("<div><p>We need:</p><ul><li>SQL</li><li><b>Ex</b>cel</li></ul></div>"), "We need:\nSQL\nExcel"));
  test("scripts, styles and comments go with what is inside", () => {
    assert.equal(plainText("Hi<script>alert(1)</script> <style>p{}</style><!-- secret -->there"), "Hi there");
    assert.equal(plainText("Hi<script>alert(1)"), "Hi");
  });
  test("tags hidden as codes are removed too", () => assert.equal(plainText("&lt;script&gt;alert(1)&lt;/script&gt;Hello &#60;img src=x onerror=y&#62;"), "Hello"));
  test("codes become characters and unknown ones stay", () => {
    assert.equal(plainText("R&amp;D &ndash; A&nbsp;B &#8364;5 &#x41; &madeup;"), "R&D – A B €5 A &madeup;");
    assert.equal(plainText("a&#0;b&#x110000;c"), "a b c");
  });
  test("a smaller-than sign in a sentence stays", () => assert.equal(plainText("5 < 6 and 7 > 2"), "5 < 6 and 7 > 2"));
  test("control and text-direction characters go", () => assert.equal(plainText("a\u0007b\u202ec\u200bd"), "a b c d"));
  test("a title is one line and never longer than its limit", () => {
    assert.equal(plainLine("<p>Data</p><p>Analyst</p>", 50), "Data Analyst");
    assert.equal(plainLine("a".repeat(10), 10), "a".repeat(10));
    assert.equal(plainLine("a".repeat(11), 10), `${"a".repeat(9)}…`);
    assert.equal(plainLine("abcd efgh", 6), "abcd…");
  });
});

describe("job source switch", () => {
  test("job matches are off when no source is set", () => { assert.deepEqual(jobSources, []); assert.equal(jobsOpen, false); });
  test("only a source we know turns them on", () => {
    assert.deepEqual(knownSources(" himalayas, jobicy,linkedin,himalayas,"), ["himalayas", "jobicy"]);
    for (const name of [undefined, "", "Remotive", "linkedin", "toString", "__proto__"]) assert.deepEqual(knownSources(name), [], String(name));
  });
  test("a set source opens job matches", async () => {
    process.env.ACTIVE_JOB_SOURCE = "remotive";
    try {
      const on = await load("lib/jobs/open.ts?on.ts"); // the query gives a fresh copy, which reads the setting again
      assert.deepEqual([on.jobSources, on.jobsOpen], [["remotive"], true]);
    } finally { delete process.env.ACTIVE_JOB_SOURCE; }
  });
});

describe("Remotive adverts", () => {
  const raw = { id: 7, url: "https://remotive.com/a", title: "Analyst", company_name: "Acme", publication_date: "2026-12-20T10:00:00" };
  const realFetch = globalThis.fetch;
  afterEach(() => { globalThis.fetch = realFetch; });
  test("missing details get safe values", () => assert.deepEqual(remotive.read(raw), {
    sourceId: "7", title: "Analyst", company: "Acme", location: "Remote", url: raw.url, postedAt: "2026-12-20T10:00:00Z", description: "",
  }));
  test("a date that has a time zone keeps it", () => {
    for (const date of ["2026-12-20T10:00:00Z", "2026-12-20T10:00:00+06:00"]) assert.equal(remotive.read({ ...raw, publication_date: date }).postedAt, date);
  });
  test("an advert without a title is refused", () => assert.throws(() => remotive.read({ ...raw, title: undefined })));
  test("a failed or strange answer is an error, not an empty list", async () => {
    globalThis.fetch = async () => new Response("", { status: 500 });
    await assert.rejects(remotive.list(), /500/);
    globalThis.fetch = async () => Response.json({ message: "hello" });
    await assert.rejects(remotive.list());
    globalThis.fetch = async () => Response.json({ jobs: [raw] });
    assert.deepEqual(await remotive.list(), [raw]);
  });
});

describe("Himalayas and Jobicy adverts", () => {
  const realFetch = globalThis.fetch;
  afterEach(() => { globalThis.fetch = realFetch; });
  const him = { guid: "https://himalayas.app/companies/acme/jobs/analyst", title: "Analyst", companyName: "Acme", applicationLink: "https://himalayas.app/companies/acme/jobs/analyst?utm_source=api", pubDate: 1798200000, expiryDate: 1803384000, locationRestrictions: [], description: "<p>SQL</p>" };
  const joc = { id: 9, url: "https://jobicy.com/jobs/9-analyst", jobTitle: "Analyst", companyName: "Acme", jobGeo: "Anywhere", jobDescription: "<p>SQL</p>", pubDate: "2026-12-25T12:00:00+00:00", expiryDate: "2027-01-24T23:59:59+00:00" };
  test("Himalayas: the link stays unchanged, and no country means worldwide", () => {
    assert.deepEqual(himalayas.read(him), { sourceId: "acme/jobs/analyst", title: "Analyst", company: "Acme", location: "Worldwide", url: him.applicationLink, postedAt: "2026-12-25T12:00:00.000Z", expiresAt: "2027-02-23T12:00:00.000Z", description: "<p>SQL</p>" });
    assert.equal(himalayas.read({ ...him, locationRestrictions: ["Spain", "Portugal"] }).location, "Spain, Portugal");
  });
  test("Jobicy: Anywhere means worldwide, other places stay", () => {
    assert.deepEqual(jobicy.read(joc), { sourceId: "9", title: "Analyst", company: "Acme", location: "Worldwide", url: joc.url, postedAt: joc.pubDate, expiresAt: joc.expiryDate, description: "<p>SQL</p>" });
    assert.equal(jobicy.read({ ...joc, jobGeo: "Europe" }).location, "Europe");
  });
  test("Himalayas is read page by page until an empty one", async () => {
    const asked = [];
    globalThis.fetch = async (url) => { asked.push(new URL(url).searchParams.get("page")); return Response.json({ jobs: asked.length < 3 ? [him] : [] }); };
    assert.equal((await himalayas.list()).length, 2);
    assert.deepEqual(asked, ["1", "2", "3"]);
  });
  test("Jobicy is read by its cursor until there is none", async () => {
    const asked = [];
    globalThis.fetch = async (url) => { asked.push(new URL(url).searchParams.get("cursor")); return Response.json({ jobs: [joc], nextCursor: asked.length < 2 ? "a+b" : null }); };
    assert.equal((await jobicy.list()).length, 2);
    assert.deepEqual(asked, [null, "a+b"]);
  });
  test("a page that fails is an error, not a short list", async () => {
    for (const source of [himalayas, jobicy]) {
      let n = 0;
      globalThis.fetch = async () => (n++ ? new Response("", { status: 429 }) : Response.json({ jobs: [{}], nextCursor: "x" }));
      await assert.rejects(source.list(), /429/);
    }
  });
});
