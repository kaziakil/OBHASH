// The learner's work samples: list, add, change, remove, and importing the ones an older version kept in the browser.
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { call, db, learner, reset, role, route, setAuthDown, signIn } from "../helpers/server.mjs";

const { GET, POST } = await route("portfolio");
const { PUT, DELETE } = await route("portfolio/[id]");
const { POST: IMPORT } = await route("portfolio/import");

const OLD = new Date("2026-01-05T10:00:00.000Z");
const work = (data = {}) => ({ title: "Sales report", summary: "A report in Excel.", skillIds: ["excel"], skillNames: [], date: "2026-01-02", url: "https://example.com/report", ...data });
const save = (learnerId, data = {}) => db.portfolioItem.create({ data: { learnerId, title: "Old title", doneOn: new Date("2025-12-01"), updatedAt: OLD, ...data } });
const inDays = (n) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
let me;
beforeEach(async () => { await reset(); await role(); me = await learner("nadia"); signIn("nadia"); });

const ALL = [["list", GET, {}], ["add", POST, { json: work() }], ["change", PUT, { method: "PUT", json: work(), params: { id: "x" } }], ["remove", DELETE, { params: { id: "x" } }], ["import", IMPORT, { json: { items: [{ id: "a", title: "A" }] } }]];
test("every route refuses visitors, closed accounts and people who did not confirm their age", async () => {
  await learner("closed", { deletionRequestedAt: new Date() });
  await learner("young", { ageConfirmedAt: null });
  for (const [name, handler, options] of ALL) {
    for (const [who, status] of [[null, 401], ["closed", 403], ["young", 403], ["no-profile", 403]]) {
      signIn(who);
      const r = await call(handler, options);
      assert.deepEqual([name, who, r.status, typeof r.body.error], [name, who, status, "string"]);
    }
  }
  assert.equal(await db.portfolioItem.count(), 0);
});
test("every route answers 503 when sign-in is down or there is no database", async () => {
  setAuthDown(true);
  for (const [name, handler, options] of ALL) assert.equal((await call(handler, options)).status, 503, name);
  setAuthDown(false);
  delete process.env.DATABASE_URL;
  for (const [name, handler, options] of ALL) assert.equal((await call(handler, options)).status, 503, name);
});
test("a database error gives a plain message without details", async () => {
  await db.$executeRawUnsafe('ALTER TABLE "PortfolioItem" RENAME TO "Gone"');
  try {
    const r = await call(GET);
    assert.deepEqual([r.status, r.body], [500, { error: "We couldn't reach your portfolio. Try again." }]);
  } finally { await db.$executeRawUnsafe('ALTER TABLE "Gone" RENAME TO "PortfolioItem"'); }
});

test("the list has only the learner's own work, newest first, and is never cached", async () => {
  await save(me.id, { title: "Older", doneOn: new Date("2025-01-01") });
  await save(me.id, { title: "Newer", doneOn: new Date("2025-06-01") });
  await save((await learner("other")).id, { title: "Not mine" });
  const r = await call(GET);
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.items.map((i) => [i.title, i.date]), [["Newer", "2025-06-01"], ["Older", "2025-01-01"]]);
  assert.equal(r.headers.get("cache-control"), "private, no-store");
});
test("adding saves the work, with known skills as ids and the others as text", async () => {
  const r = await call(POST, { json: work({ title: "  Sales report  ", skillNames: ["SQL", "Knitting", "knitting"] }) });
  assert.equal(r.status, 201);
  const row = await db.portfolioItem.findFirstOrThrow();
  assert.deepEqual([row.learnerId, row.title, row.summary, row.skillIds, row.otherSkills, row.url, row.doneOn.toISOString().slice(0, 10)],
    [me.id, "Sales report", "A report in Excel.", ["excel", "sql"], ["Knitting"], "https://example.com/report", "2026-01-02"]);
  assert.deepEqual(r.body.item, { id: row.id, title: row.title, summary: row.summary, skills: row.skillIds, otherSkills: row.otherSkills, url: row.url, date: "2026-01-02", updatedAt: row.updatedAt.toISOString() });
});
test("adding needs JSON, so another website's form can't do it", async () => {
  for (const handler of [POST, IMPORT]) assert.equal((await call(handler, { raw: JSON.stringify(work()), headers: { "content-type": "text/plain" } })).status, 415);
  assert.equal(await db.portfolioItem.count(), 0);
});
test("work with a wrong field is refused when adding and changing", async () => {
  const { id } = await save(me.id);
  const wrong = [{ title: " " }, { title: "a".repeat(101) }, { summary: "a".repeat(1001) }, { date: "1949-12-31" }, { date: inDays(3) }, { date: "yesterday" },
    { url: "http://example.com" }, { url: "javascript:alert(1)" }, { url: "https://me:secret@example.com" }, { skillIds: Array(9).fill("sql") }, { skillIds: Array(5).fill("sql"), skillNames: Array(4).fill("Art") }];
  for (const data of wrong) {
    for (const [handler, options] of [[POST, {}], [PUT, { method: "PUT", params: { id } }]]) {
      const r = await call(handler, { ...options, json: work(data) });
      assert.deepEqual([JSON.stringify(data), r.status, typeof r.body.error], [JSON.stringify(data), 400, "string"]);
    }
  }
  assert.deepEqual((await db.portfolioItem.findMany()).map((i) => i.title), ["Old title"]);
});
test("a learner can keep 50 work samples, and other learners' ones don't count", async () => {
  const other = await learner("other");
  const rows = (learnerId, n) => Array.from({ length: n }, (_, i) => ({ learnerId, title: `Work ${i}`, doneOn: OLD }));
  await db.portfolioItem.createMany({ data: [...rows(me.id, 49), ...rows(other.id, 50)] });
  assert.equal((await call(POST, { json: work() })).status, 201);
  const r = await call(POST, { json: work() });
  assert.equal(r.status, 409);
  assert.match(r.body.error, /50/);
  assert.equal(await db.portfolioItem.count({ where: { learnerId: me.id } }), 50);
});

const change = (id, data, by = PUT) => call(by, { method: "PUT", params: { id }, json: data });
test("changing saves the new text when the learner saw the newest version", async () => {
  const { id } = await save(me.id);
  const r = await change(id, work({ updatedAt: OLD.toISOString() }));
  assert.deepEqual([r.status, r.body.item.title], [200, "Sales report"]);
  const row = await db.portfolioItem.findUniqueOrThrow({ where: { id } });
  assert.equal(row.title, "Sales report");
  assert.ok(row.updatedAt > OLD);
});
test("a change from an old version is refused, and shows the newer one", async () => {
  const { id } = await save(me.id);
  const r = await change(id, work({ updatedAt: "2026-01-01T00:00:00.000Z" }));
  assert.deepEqual([r.status, r.body.item.title, r.body.item.updatedAt], [409, "Old title", OLD.toISOString()]);
  assert.equal((await db.portfolioItem.findUniqueOrThrow({ where: { id } })).title, "Old title");
});
test("sending the same change again is not a conflict", async () => {
  const { id } = await save(me.id);
  const data = work({ updatedAt: OLD.toISOString() });
  assert.equal((await change(id, data)).status, 200);
  assert.equal((await change(id, data)).status, 200);
});
test("nobody can change or remove another learner's work", async () => {
  const { id } = await save((await learner("other")).id);
  assert.equal((await change(id, work())).status, 404);
  assert.equal((await change(id, {}, DELETE)).status, 404);
  assert.equal((await db.portfolioItem.findUniqueOrThrow({ where: { id } })).title, "Old title");
});
test("removing deletes one item, but never a version the learner has not seen", async () => {
  const { id } = await save(me.id);
  await save(me.id, { title: "Stays" });
  const old = await change(id, { updatedAt: "2026-01-01T00:00:00.000Z" }, DELETE);
  assert.deepEqual([old.status, old.body.item.id], [409, id]);
  assert.equal((await change(id, { updatedAt: "yesterday" }, DELETE)).status, 400);
  const r = await change(id, { updatedAt: OLD.toISOString() }, DELETE);
  assert.deepEqual([r.status, r.body], [200, { removed: true }]);
  assert.deepEqual((await db.portfolioItem.findMany()).map((i) => i.title), ["Stays"]);
  assert.equal((await change(id, {}, DELETE)).status, 404);
});
test("an older open tab, which sends no version, can still remove", async () => {
  const { id } = await save(me.id);
  assert.equal((await call(DELETE, { params: { id } })).status, 200);
  assert.equal(await db.portfolioItem.count(), 0);
});

test("importing saves the usable items once, also when it is repeated", async () => {
  const items = [{ id: "a", title: "First", summary: "Text", skills: ["sql", "Singing"], date: "2025-03-04" }, { id: "b", title: "x".repeat(150), date: "never" }, { title: "No id" }, "broken"];
  for (let i = 0; i < 2; i++) {
    const r = await call(IMPORT, { json: { items } });
    assert.deepEqual([r.status, r.body.saved.toSorted()], [200, ["a", "b"]]);
  }
  const rows = await db.portfolioItem.findMany({ orderBy: { importKey: "asc" } });
  assert.deepEqual(rows.map((r) => [r.learnerId, r.importKey]), [[me.id, "a"], [me.id, "b"]]);
  assert.deepEqual([rows[0].skillIds, rows[0].otherSkills, rows[0].doneOn.toISOString().slice(0, 10)], [["sql"], ["Singing"], "2025-03-04"]);
  assert.equal(rows[1].title.length, 100);
  assert.ok(rows[1].summary.includes("x".repeat(150))); // a long title is kept in full in the text
});
test("an import without items, or with too many, is refused", async () => {
  for (const json of [{}, { items: [] }, { items: Array.from({ length: 51 }, (_, i) => ({ id: `${i}`, title: "A" })) }]) assert.equal((await call(IMPORT, { json })).status, 400);
  assert.equal(await db.portfolioItem.count(), 0);
});
test("an import stops at 100 items on the account and says which ones were saved", async () => {
  await db.portfolioItem.createMany({ data: Array.from({ length: 99 }, (_, i) => ({ learnerId: me.id, title: `Work ${i}`, doneOn: OLD })) });
  const r = await call(IMPORT, { json: { items: [{ id: "a", title: "A" }, { id: "b", title: "B" }] } });
  assert.deepEqual([r.status, r.body.saved], [200, ["a"]]);
  assert.equal(await db.portfolioItem.count(), 100);
});
