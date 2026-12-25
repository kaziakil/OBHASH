// Tests practice interviews on the server (lib/interview/session.ts): what is saved, who may see it, the daily limit and an open test.
// The real code runs on an empty database in memory, and the AI's replies are made up here. What that can't prove: see test-db.mjs.
// Run: npm run check:interview-db
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { db, empty, learner, load, setAi } from "./test-db.mjs";

const I = await load("lib/interview/session.ts");
const ROLE = "junior-data-analyst"; // its questions are written by hand, so none have to be made up here
const nadia = { userId: "nadia", name: "Nadia", names: ["Nadia"] }, karim = { userId: "karim", name: "Karim", names: ["Karim"] };
const SECRET = "the purple giraffe spreadsheet";
const ANSWER = `First I opened ${SECRET} and then I checked every row twice`;
const refused = (status) => (e) => { assert.equal(e.status, status, e.message); return true; };
const mark = () => setAi(() => JSON.stringify({ points: [1, 2, 3, 4].map((n) => ({ n, quote: n < 3 ? "checked every row twice" : "", met: n < 3 })), tip: "Say what you found when you checked." }));

/** Every value in every table, as text */
async function everything() {
  const tables = await db.$queryRawUnsafe(`SELECT tablename::text AS t FROM pg_tables WHERE schemaname = 'public'`);
  const all = await Promise.all(tables.map(({ t }) => db.$queryRawUnsafe(`SELECT coalesce(string_agg(x::text, ' '), '') AS v FROM "${t}" x`)));
  return all.map(([r]) => r.v).join("\n");
}

beforeEach(async () => {
  await empty();
  await db.role.create({ data: { id: ROLE, title: "Junior Data Analyst", description: "", onetId: "1", onetTitle: "", onetVersion: "1" } });
  await Promise.all([learner("nadia"), learner("karim")]);
});

test("an answer, its quotes and the tip are saved in the interview and nowhere else, and no test score changes", async () => {
  const s = await I.startInterview(nadia, ROLE, "text");
  assert.equal(s.questions.length, 5);
  assert.ok(!JSON.stringify(s).includes("checklist"), "the points are not shown before an answer");
  mark();
  for (let n = 0; n < 5; n++) {
    const got = await I.answerInterview(nadia, s.id, { n, answer: ANSWER });
    assert.deepEqual([got.score, got.scorePct], [2, n === 4 ? 50 : null]);
  }
  const { turns } = await db.interviewSession.findUniqueOrThrow({ where: { id: s.id } });
  assert.deepEqual(Object.values(turns).map((t) => t.answer), Array(5).fill(ANSWER));
  await db.interviewSession.updateMany({ data: { turns: {} } });
  const saved = await everything();
  assert.ok(saved.includes(s.id), "the search looks at the right place");
  for (const text of [SECRET, "checked every row twice", "Say what you found"]) assert.ok(!saved.includes(text), text);
  assert.deepEqual([await db.testResult.count(), await db.testSession.count(), await db.upliftReport.count()], [0, 0, 0]);
});

test("with a test open, starting and answering are both refused", async () => {
  const s = await I.startInterview(nadia, ROLE, "text");
  const { id: learnerId } = await db.learnerProfile.findUniqueOrThrow({ where: { authUserId: "nadia" } });
  await db.testSession.create({ data: { learnerId, roleId: ROLE, form: "A", deadline: new Date(Date.now() + 600_000), questionIds: [] } });
  await assert.rejects(I.startInterview(nadia, ROLE, "voice"), refused(403));
  await assert.rejects(I.answerInterview(nadia, s.id, { n: 0, answer: ANSWER }), refused(403));
  assert.equal(await db.interviewSession.count(), 1);
});

test("nobody can read or answer another learner's interview", async () => {
  const s = await I.startInterview(nadia, ROLE, "text");
  await assert.rejects(I.readInterview(karim, s.id), refused(404));
  await assert.rejects(I.answerInterview(karim, s.id, { n: 0, answer: ANSWER }), refused(404));
  assert.equal((await I.listInterviews(karim)).interviews.length, 0);
});

test("four interviews in 24 hours, in all modes together", async () => {
  await I.startInterview(nadia, ROLE, "text");
  await I.startInterview(nadia, ROLE, "voice");
  await I.startInterview(nadia, ROLE, "video");
  await I.startInterview(nadia, ROLE, "video");
  await assert.rejects(I.startInterview(nadia, ROLE, "video"), refused(429));
  await I.startInterview(karim, ROLE, "text"); // the limit is for each learner
  await db.interviewSession.updateMany({ data: { startedAt: new Date(Date.now() - 25 * 3_600_000) } });
  await I.startInterview(nadia, ROLE, "video");
});

test("a busy AI marks nothing, and the same answer can be sent again, but only once", async () => {
  const s = await I.startInterview(nadia, ROLE, "text");
  setAi(() => { throw Object.assign(new Error("busy"), { statusCode: 429 }); });
  await assert.rejects(I.answerInterview(nadia, s.id, { n: 0, answer: ANSWER }), refused(503));
  mark();
  await I.answerInterview(nadia, s.id, { n: 0, answer: ANSWER });
  await assert.rejects(I.answerInterview(nadia, s.id, { n: 0, answer: ANSWER }), refused(409));
});
