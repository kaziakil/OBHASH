// Study reminders: reading, turning on, changing, turning off, and the test message. Sending on time is in cron.test.mjs.
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { call, db, learner, push, reset, route, setAuthDown, signIn } from "../helpers/server.mjs";

const { GET, PUT, DELETE } = await route("reminders");
const { PUT: TEST } = await route("reminders/test");

const plan = { days: [1, 3], time: "18:00", timeZone: "Asia/Dhaka" };
const device = (name = "one") => ({ endpoint: `https://fcm.googleapis.com/fcm/send/${name}`, keys: { p256dh: "p".repeat(87), auth: "a".repeat(22) } });
const put = (json) => call(PUT, { method: "PUT", json });
const sendTest = (endpoint) => call(TEST, { method: "PUT", json: { endpoint } });
const addDevice = (learnerId, name, data = {}) => db.pushDevice.create({ data: { learnerId, endpoint: device(name).endpoint, ...device().keys, ...data } });
let me;
beforeEach(async () => { await reset(); me = await learner("nadia"); signIn("nadia"); });

const ALL = [["read", GET, {}], ["save", PUT, { method: "PUT", json: { ...plan, device: device() } }], ["stop", DELETE, {}], ["test", TEST, { method: "PUT", json: { endpoint: device().endpoint } }]];
test("every route refuses visitors, closed accounts and people who did not confirm their age", async () => {
  await learner("closed", { deletionRequestedAt: new Date() });
  await learner("young", { ageConfirmedAt: null });
  for (const [name, handler, options] of ALL) {
    for (const [who, status] of [[null, 401], ["closed", 403], ["young", 403], ["no-profile", 403]]) {
      signIn(who);
      assert.deepEqual([name, who, (await call(handler, options)).status], [name, who, status]);
    }
  }
  assert.deepEqual([await db.reminder.count(), await db.pushDevice.count(), push.sent.length], [0, 0, 0]);
});
test("every route answers 503 when sign-in is down or there is no database", async () => {
  setAuthDown(true);
  for (const [name, handler, options] of ALL) assert.equal((await call(handler, options)).status, 503, name);
  setAuthDown(false);
  delete process.env.DATABASE_URL;
  for (const [name, handler, options] of ALL) assert.equal((await call(handler, options)).status, 503, name);
});

test("a learner without reminders gets an empty state and the public key", async () => {
  const r = await call(GET);
  assert.deepEqual([r.status, r.body], [200, { schedule: null, endpoints: [], publicKey: "test-public-key" }]);
  assert.doesNotMatch(r.text, /private/);
});
test("turning on saves the days, the next moment and the device", async () => {
  const r = await put({ ...plan, device: device() });
  assert.deepEqual([r.status, r.body], [200, { schedule: plan, endpoints: [device().endpoint], publicKey: "test-public-key" }]);
  const row = await db.reminder.findUniqueOrThrow({ where: { learnerId: me.id } });
  assert.ok(row.nextAt > new Date() && row.nextAt < new Date(Date.now() + 8 * 86_400_000));
  assert.equal(row.nextAt.toISOString().slice(11, 16), "12:00"); // 18:00 in Dhaka
  assert.ok([1, 3].includes(row.nextAt.getUTCDay()));
  const saved = await db.pushDevice.findFirstOrThrow();
  assert.deepEqual([saved.learnerId, saved.p256dh, saved.auth], [me.id, device().keys.p256dh, device().keys.auth]);
});
test("changing the plan replaces the old one and keeps the devices", async () => {
  await put({ ...plan, device: device() });
  const r = await put({ ...plan, days: [6], time: "08:00" });
  assert.deepEqual([r.status, r.body.schedule, r.body.endpoints], [200, { ...plan, days: [6], time: "08:00" }, [device().endpoint]]);
  assert.equal(await db.reminder.count(), 1);
});
test("settings that can't be used are refused and nothing is saved", async () => {
  const wrong = [null, {}, { ...plan, days: [] }, { ...plan, days: [0, 1, 2, 3] }, { ...plan, days: [1, 1] }, { ...plan, days: [7] }, { ...plan, time: "03:00" }, { ...plan, timeZone: "Mars/Base" },
    ...["http://fcm.googleapis.com/x", "https://example.com/x", "https://fcm.googleapis.com.example.com/x", "https://fcm.googleapis.com:8443/x", "not a link"].map((endpoint) => ({ ...plan, device: { ...device(), endpoint } })),
    { ...plan, device: { ...device(), keys: { p256dh: "short", auth: "a".repeat(22) } } }];
  for (const json of wrong) assert.equal((await put(json)).status, 400, JSON.stringify(json));
  assert.deepEqual([await db.reminder.count(), await db.pushDevice.count()], [0, 0]);
});
test("without the push keys, reminders can't be turned on or tested", async () => {
  delete process.env.VAPID_PRIVATE_KEY;
  assert.equal((await put(plan)).status, 503);
  assert.equal((await sendTest(device().endpoint)).status, 503);
  assert.equal((await call(GET)).body.publicKey, null);
  assert.equal(await db.reminder.count(), 0);
});
test("a shared browser moves to the learner who turned reminders on last", async () => {
  await addDevice((await learner("other")).id, "one");
  await put({ ...plan, device: device("one") });
  assert.deepEqual((await db.pushDevice.findMany()).map((d) => d.learnerId), [me.id]);
});
test("a learner keeps 5 devices, and the oldest one goes first", async () => {
  for (let i = 1; i <= 5; i++) await addDevice(me.id, `old-${i}`, { createdAt: new Date(2026, 0, i) });
  const { body } = await put({ ...plan, device: device("new") });
  assert.deepEqual(body.endpoints.toSorted(), ["new", "old-2", "old-3", "old-4", "old-5"].map((n) => device(n).endpoint));
});
test("turning off removes the learner's own plan and devices only", async () => {
  const other = await learner("other");
  await db.reminder.create({ data: { learnerId: other.id, ...plan, nextAt: new Date() } });
  await addDevice(other.id, "theirs");
  await put({ ...plan, device: device() });
  const r = await call(DELETE);
  assert.deepEqual([r.status, r.body.schedule, r.body.endpoints], [200, null, []]);
  assert.deepEqual((await db.reminder.findMany()).map((x) => x.learnerId), [other.id]);
  assert.deepEqual((await db.pushDevice.findMany()).map((x) => x.learnerId), [other.id]);
});
test("a database error gives a plain message", async () => {
  await db.$executeRawUnsafe('ALTER TABLE "PushDevice" RENAME TO "Gone"');
  try {
    assert.deepEqual([(await call(GET)).status, (await sendTest(device().endpoint)).status], [500, 500]);
  } finally { await db.$executeRawUnsafe('ALTER TABLE "Gone" RENAME TO "PushDevice"'); }
});

test("the test message goes to the device that asks", async () => {
  await addDevice(me.id, "one"); await addDevice(me.id, "two");
  const r = await sendTest(device("one").endpoint);
  assert.deepEqual([r.status, r.body], [200, { result: "sent" }]);
  assert.equal(push.sent.length, 1);
  const [to, message] = push.sent[0];
  assert.deepEqual(to, device("one"));
  assert.equal(JSON.parse(message).title, "Reminders work");
});
test("nobody can send a message to another learner's device", async () => {
  await learner("asks"); signIn("asks");
  await addDevice(me.id, "one");
  const r = await sendTest(device("one").endpoint);
  assert.deepEqual([r.status, r.body, push.sent.length], [404, { result: "gone" }, 0]);
  assert.equal(await db.pushDevice.count(), 1);
});
test("a device that is gone is removed, and one that only failed is kept", async () => {
  const { id } = await learner("fails"); signIn("fails");
  await addDevice(id, "one");
  push.error = Object.assign(new Error("Down"), { statusCode: 500 });
  const failed = await sendTest(device("one").endpoint);
  assert.deepEqual([failed.status, failed.body, await db.pushDevice.count()], [502, { result: "failed" }, 1]);
  push.error = Object.assign(new Error("Gone"), { statusCode: 410 });
  const gone = await sendTest(device("one").endpoint);
  assert.deepEqual([gone.status, gone.body, await db.pushDevice.count()], [404, { result: "gone" }, 0]);
});
test("the test message needs an address, and works 5 times a minute", async () => {
  await learner("eager"); signIn("eager");
  for (let i = 0; i < 5; i++) assert.equal((await call(TEST, { method: "PUT", json: {} })).status, 400);
  assert.equal((await sendTest(device().endpoint)).status, 429);
});
