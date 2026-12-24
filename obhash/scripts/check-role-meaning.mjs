// Tests the role search by meaning (lib/roles/meaning.ts) with a made-up AI. Run: npm run check:role-meaning
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { db, empty, load, setEmbed, setSwitch } from "./test-db.mjs";

const { rolesByMeaning } = await load("lib/roles/meaning.ts");
const { findRoles } = await load("lib/roles/server.ts");
const { MEANING_MODEL, MEANING_SIZE, sendable } = await load("lib/roles/meaning-text.ts");

/** Points in the direction of `axis`, and a bit to the next one */
const point = (axis, lean = 0) => Array.from({ length: MEANING_SIZE }, (_, i) => (i === axis ? 1 : i === axis + 1 ? lean : 0));
let sent;
beforeEach(async () => {
  await empty();
  setSwitch("MEANING_SEARCH_OPEN", false);
  sent = [];
  setEmbed((value) => { sent.push(value); return point(0); });
  for (const [id, title, vector] of [["cook", "Cooks", point(5)], ["repair", "Computer Repairers", point(0)], ["support", "Support Specialists", point(0, 1)]]) {
    await db.role.create({ data: { id, title, description: "", onetId: id, onetTitle: title, onetVersion: "1" } });
    await db.$executeRaw`INSERT INTO "RoleMeaning" VALUES (${id}, ${MEANING_MODEL}, 'x', ${JSON.stringify(vector)}::vector)`;
  }
});

test("the closest roles come first, and unlike ones are left out", async () => {
  assert.deepEqual(await rolesByMeaning("fixes broken laptops"), ["repair", "support"]);
});
test("while it is switched off, nothing is sent", async () => {
  assert.deepEqual(await findRoles("fixes broken laptops"), []);
  assert.deepEqual(sent, []);
});
test("switched on, it is used only when the words find nothing", async () => {
  setSwitch("MEANING_SEARCH_OPEN", true);
  assert.deepEqual((await findRoles("cooks")).map((r) => [r.id, r.byMeaning]), [["cook", undefined]]);
  assert.deepEqual(sent, []);
  assert.deepEqual((await findRoles("fixes broken laptops")).map((r) => [r.id, r.byMeaning]), [["repair", true], ["support", true]]);
  assert.equal(sent.length, 1);
});
test("private details, danger and very short text are not sent", async () => {
  assert.equal(sendable("laptop fixer, call 01711-234567"), "laptop fixer, call");
  for (const text of ["rahim@example.com", "I want to kill myself", "abc", "12345", "[]"]) assert.deepEqual(await rolesByMeaning(text), [], text);
  assert.deepEqual(sent, []);
});
test("an AI error or a wrong reply gives no roles", async () => {
  setEmbed(() => { throw new Error("down"); });
  assert.deepEqual(await rolesByMeaning("fixes broken laptops"), []);
  setEmbed(() => [1, 2, 3]);
  assert.deepEqual(await rolesByMeaning("fixes broken laptops"), []);
});
test("without saved roles, no request is made", async () => {
  await db.roleMeaning.deleteMany();
  assert.deepEqual(await rolesByMeaning("fixes broken laptops"), []);
  assert.deepEqual(sent, []);
});
