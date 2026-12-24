// Tests the email alert for contact messages (lib/contact/alert.ts) without sending any. Run: npm run check:contact-alert
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { db, empty, load } from "./test-db.mjs";

const { alertTeam } = await load("lib/contact/alert.ts");
let sent, replies;
globalThis.fetch = async (url, init) => { sent.push({ url, ...init, body: JSON.parse(init.body) }); return new Response("{}", { status: replies.shift() ?? 200 }); };
beforeEach(async () => { await empty(); sent = []; replies = []; process.env.RESEND_API_KEY = "test"; process.env.ALERT_EMAIL_TO = "a@example.com, b@example.com"; });
const arrives = async (topic) => { await db.contactMessage.create({ data: { name: "Nadia Rahman", email: "nadia@example.com", topic, message: "Secret words" } }); await alertTeam(topic); };

test("nothing is sent until both settings are there", async () => {
  for (const name of ["RESEND_API_KEY", "ALERT_EMAIL_TO"]) { const v = process.env[name]; delete process.env[name]; await arrives("security"); process.env[name] = v; }
  assert.equal(sent.length, 0);
});
test("the email has the topic and nothing about the person", async () => {
  await arrives("security");
  assert.equal(sent.length, 1);
  assert.deepEqual(sent[0].body.to, ["a@example.com", "b@example.com"]);
  assert.match(sent[0].body.text, /Report a security problem/);
  assert.doesNotMatch(JSON.stringify(sent[0].body), /nadia|rahman|secret words/i);
});
test("a flood of other messages does not hide a security report", async () => {
  for (let i = 0; i < 4; i++) await arrives("learner");
  assert.equal(sent.length, 1);
  await arrives("security");
  assert.equal(sent.length, 2);
  for (let i = 0; i < 9; i++) await arrives("security");
  assert.equal(sent.length, 6);
});
test("a server error is tried once more, and a failure never throws", async () => {
  replies = [500]; await arrives("security"); assert.equal(sent.length, 2);
  replies = [403]; await arrives("security"); assert.equal(sent.length, 3);
});
