// Checks the rules for a work sample in lib/portfolio/schema.ts. Run: npm run check:portfolio
import assert from "node:assert/strict";
import test from "node:test";
import { changeSchema, itemSchema, oldItemSchema, removeSchema } from "../lib/portfolio/schema.ts";

const good = { title: "Sales sheet", date: "2024-05-01" };
/** The first message for a field, or null */
const problem = (change) => itemSchema.safeParse({ ...good, ...change }).error?.issues[0].message ?? null;

test("dates", () => {
  assert.equal(problem({ date: "1950-01-01" }), null);
  assert.match(problem({ date: "1949-01-01" }), /1950 or later/);
  assert.match(problem({ date: "2999-01-01" }), /not in the future/);
  assert.match(problem({ date: "" }), /Choose the day/);
});

test("links", () => {
  for (const url of [null, "", "https://example.com/a", "HTTPS://example.com"]) assert.equal(problem({ url }), null, url);
  for (const url of ["http://example.com", "example.com", "javascript:alert(1)", "data:text/html,x"]) assert.match(problem({ url }), /must start with https/, url);
  for (const url of ["https://", "https:// "]) assert.match(problem({ url }), /not complete/, url);
  for (const url of ["https://name:pass@site.com", "https://name@site.com"]) assert.match(problem({ url }), /sign-in details/, url);
});

test("skills: up to 8 in all, 80 characters each", () => {
  const names = (n) => Array.from({ length: n }, (_, i) => `skill ${i}`);
  assert.equal(problem({ skillIds: names(4), skillNames: names(4) }), null);
  assert.match(problem({ skillIds: names(4), skillNames: names(5) }), /up to 8/);
  assert.equal(problem({ skillNames: ["x".repeat(80)] }), null);
  assert.ok(problem({ skillNames: ["x".repeat(81)] }));
});

test("a change may say which version it started from", () => {
  assert.equal(changeSchema.parse(good).updatedAt, undefined); // older open tabs
  assert.equal(changeSchema.parse({ ...good, updatedAt: "2026-12-24T10:00:00.123Z" }).updatedAt, "2026-12-24T10:00:00.123Z");
  assert.ok(!changeSchema.safeParse({ ...good, updatedAt: "yesterday" }).success);
  assert.ok(!changeSchema.safeParse({ ...good, skillNames: Array(9).fill("a") }).success); // the shared rules still count
});

test("removing may say which version the learner saw", () => {
  for (const nothing of [null, {}]) assert.equal(removeSchema.parse(nothing)?.updatedAt, undefined); // older open tabs
  assert.equal(removeSchema.parse({ updatedAt: "2026-12-24T10:00:00.123Z" }).updatedAt, "2026-12-24T10:00:00.123Z");
  assert.ok(!removeSchema.safeParse({ updatedAt: "yesterday" }).success); // never taken as "no version"
});

test("items from an older version never fail on their date", () => {
  const today = new Date().toISOString().slice(0, 10);
  for (const date of ["1949-01-01", "2999-01-01", "soon"]) assert.equal(oldItemSchema.parse({ id: "a", title: "A", date }).date, today);
});
