// The contact form. Anyone may send it, so the limits and the bot check matter more than sign-in.
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { call, db, reset, route, runLater, setBot, setFetch } from "../helpers/server.mjs";

const { POST } = await route("contact");
const message = (data = {}) => ({ name: "Nadia Rahman", email: "nadia@example.com", topic: "learner", message: "How do I start?", ...data });
const send = (data) => call(POST, { json: message(data) });
const saved = (n, data = {}) => db.contactMessage.createMany({ data: Array.from({ length: n }, () => ({ ...message(), ...data })) });
let emails;
beforeEach(async () => {
  await reset();
  emails = [];
  delete process.env.RESEND_API_KEY; delete process.env.ALERT_EMAIL_TO;
});

test("a visitor's message is saved, trimmed, with the address in small letters", async () => {
  const r = await send({ name: " Nadia Rahman ", email: " Nadia@Example.com " });
  assert.deepEqual([r.status, r.body], [200, { ok: true }]);
  assert.equal(r.headers.get("cache-control"), "private, no-store");
  const [row, ...more] = await db.contactMessage.findMany();
  assert.deepEqual([row.name, row.email, row.topic, row.message, row.handledAt, more.length], ["Nadia Rahman", "nadia@example.com", "learner", "How do I start?", null, 0]);
});
test("only JSON is accepted, so another website can't post the form", async () => {
  assert.equal((await call(POST, { raw: JSON.stringify(message()), headers: { "content-type": "text/plain" } })).status, 415);
  assert.equal((await call(POST, { raw: "{broken", headers: { "content-type": "application/json" } })).status, 400);
  assert.equal(await db.contactMessage.count(), 0);
});
test("a wrong or missing field is refused", async () => {
  for (const data of [{ name: " " }, { name: "a".repeat(101) }, { email: "nadia" }, { email: `${"a".repeat(200)}@example.com` }, { topic: "other" }, { topic: "toString" }, { message: "" }, { message: "a".repeat(4001) }]) {
    assert.equal((await send(data)).status, 400, JSON.stringify(data).slice(0, 60));
  }
  assert.equal(await db.contactMessage.count(), 0);
});
test("a very long body is refused, also when its size is only announced", async () => {
  assert.equal((await send({ message: "a".repeat(20_001) })).status, 413);
  assert.equal((await call(POST, { json: message(), headers: { "content-length": "20001" } })).status, 413);
  assert.equal(await db.contactMessage.count(), 0);
});
test("a bot that fills in the hidden field hears yes, but nothing is saved", async () => {
  const r = await send({ website: "https://spam.example" });
  assert.deepEqual([r.status, r.body, await db.contactMessage.count()], [200, { ok: true }, 0]);
});
test("a sender the bot check refuses gets 403, and nothing is saved", async () => {
  setBot(true);
  assert.equal((await send()).status, 403);
  assert.equal(await db.contactMessage.count(), 0);
});
test("one address can send 5 messages an hour, however it is written", async () => {
  await saved(4);
  assert.equal((await send()).status, 200);
  assert.equal((await send({ email: "NADIA@example.com" })).status, 429);
  assert.equal((await send({ email: "rahim@example.com" })).status, 200);
  assert.equal(await db.contactMessage.count(), 6);
});
test("all senders together can send 100 messages an hour", async () => {
  await saved(100, { email: "crowd@example.com" });
  assert.equal((await send()).status, 429);
  assert.equal(await db.contactMessage.count(), 100);
});
test("messages from more than an hour ago don't count", async () => {
  await saved(100, { createdAt: new Date(Date.now() - 61 * 60_000) });
  assert.equal((await send()).status, 200);
});
test("without a database, or when it fails, the sender is told that it was not saved", async () => {
  await db.$executeRawUnsafe('ALTER TABLE "ContactMessage" RENAME TO "Gone"');
  try {
    const r = await send();
    assert.deepEqual([r.status, r.body], [500, { error: "We couldn't save your message. Try again." }]);
  } finally { await db.$executeRawUnsafe('ALTER TABLE "Gone" RENAME TO "ContactMessage"'); }
  delete process.env.DATABASE_URL;
  assert.equal((await send()).status, 503);
});
test("the team gets one email after the answer, with the topic and nothing about the sender", async () => {
  Object.assign(process.env, { RESEND_API_KEY: "test", ALERT_EMAIL_TO: "team@example.com" });
  setFetch((url, init) => { emails.push({ url, body: JSON.parse(init.body) }); return Response.json({ id: "email-1" }); });
  assert.equal((await send({ topic: "security", message: "Secret words" })).status, 200);
  assert.equal(emails.length, 0);
  await runLater();
  assert.equal(emails.length, 1);
  assert.equal(emails[0].url, "https://api.resend.com/emails");
  assert.equal(emails[0].body.subject, "OBHASH: new security report");
  assert.doesNotMatch(JSON.stringify(emails[0].body), /nadia|rahman|secret words/i);
  const log = await db.emailLog.findFirstOrThrow();
  assert.deepEqual([log.kind, log.status, log.recipients], ["contact_alert", "sent", 1]);
});
test("a refused message sends no email, and a failed email does not undo a saved message", async () => {
  Object.assign(process.env, { RESEND_API_KEY: "test", ALERT_EMAIL_TO: "team@example.com" });
  setFetch(() => { emails.push(1); return new Response("{}", { status: 403 }); });
  await send({ email: "wrong" });
  await runLater();
  assert.equal(emails.length, 0);
  assert.equal((await send()).status, 200);
  await runLater();
  assert.deepEqual([emails.length, await db.contactMessage.count(), (await db.emailLog.findFirstOrThrow()).status], [1, 1, "failed"]);
});
