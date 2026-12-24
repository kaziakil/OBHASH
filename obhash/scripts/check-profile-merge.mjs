// Tests how an outdated copy of the profile is brought together with the saved one. Offline. Run: node --test scripts/check-profile-merge.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { consentPart, mergeProfile } from "../lib/profile/merge.ts";

const base = {
  profile: { name: "A", status: "student", education: "BSc", weeklyHours: 5, language: "en" },
  targetRoleId: "css", ageConfirmed: true, cvConsent: true, cvProfile: { headline: "x", allSkills: ["a"] }, cvFile: null, skillOrder: {}, confirmedSkills: [],
};
const change = (o, profile = {}) => ({ ...base, ...o, profile: { ...base.profile, ...profile } });

test("changes to different fields are both kept", () => {
  const { data, kept, lost } = mergeProfile(base, change({}, { name: "B" }), change({ targetRoleId: "jda" }, { weeklyHours: 9 }));
  assert.deepEqual(data, change({ targetRoleId: "jda" }, { name: "B", weeklyHours: 9 }));
  assert.deepEqual([kept, lost], [true, false]);
});
test("for the same field the saved change wins, and the loss is told", () => {
  const { data, kept, lost } = mergeProfile(base, change({}, { name: "B" }), change({}, { name: "C" }));
  assert.equal(data.profile.name, "C");
  assert.deepEqual([kept, lost], [false, true]);
});
test("without a base nothing local is kept, so deleted CV data stays deleted", () => {
  const saved = change({ cvConsent: false, cvProfile: null });
  const { data, kept, lost } = mergeProfile(null, change({}, { name: "B" }), saved);
  assert.deepEqual(data, saved);
  assert.deepEqual([kept, lost], [false, true]);
});
test("the order of keys is not a change", () => {
  const saved = change({ cvProfile: { allSkills: ["a"], headline: "x" } });
  assert.deepEqual(mergeProfile(null, base, saved), { data: saved, kept: false, lost: false });
});
test("an ordinary save does not change the consent part of a version", () => {
  assert.equal(consentPart("1.2.0.5"), consentPart("1.2.0.9"));
  assert.equal(consentPart("1.2.0"), consentPart("1.2.0.9"));
  assert.notEqual(consentPart("1.2.0.5"), consentPart("1.2.3.5"));
  assert.equal(consentPart(null), null);
});
