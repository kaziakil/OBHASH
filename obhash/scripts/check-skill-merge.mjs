// Checks lib/skills/merge.ts: the skill list on /cv after the saved skills changed on another page. Run: npm run check:skill-merge
import assert from "node:assert/strict";
import { test } from "node:test";
import { mergeSkills } from "../lib/skills/merge.ts";

const s = (skillId, evidence = "Added by you") => ({ skillId, evidence, confidence: "high" });
const ids = (l) => l.map((x) => x.skillId).join();

test("without edits the page follows the saved list", () => {
  const before = [s("a", "CV line"), s("b")];
  assert.deepEqual(mergeSkills(before, before, [s("a"), s("c")]), [s("a"), s("c")]); // quote gone, b removed, c added
  assert.deepEqual(mergeSkills(before, before, []), []);
});
test("unsaved edits stay", () => {
  const before = [s("a"), s("b")];
  assert.equal(ids(mergeSkills([s("a"), s("new")], before, [s("a"), s("b"), s("c")])), "a,new,c"); // b was removed here, new added here
  assert.equal(mergeSkills([s("a", "new CV line")], [s("a")], [s("a"), s("c")])[0].evidence, "new CV line");
  assert.equal(ids(mergeSkills([s("c")], [], [s("c")])), "c");
});
