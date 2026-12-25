import { load } from "../helpers/unit.mjs";
import assert from "node:assert/strict";
import { beforeEach, describe, test } from "node:test";

const KEY = "obhash-learner";
const disk = new Map();
// The store looks for localStorage while it loads, so this comes first.
Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: (k) => disk.get(k) ?? null, setItem: (k, v) => disk.set(k, v), removeItem: (k) => disk.delete(k) } });
globalThis.window = globalThis;
const { useLearnerStore: store } = await load("store/client/learner-store.ts");
const { ADDED_BY_YOU } = await load("lib/cv/consent.ts");

const s = () => store.getState();
/** The data without the actions */
const data = (state) => JSON.parse(JSON.stringify(state));
const saved = () => JSON.parse(disk.get(KEY)).state;
const person = { name: "Rahim Khan", status: "student", education: "Diploma", weeklyHours: 5, language: "en" };
const result = (scorePct, form = "A") => ({ form, takenAt: "2026-12-01T00:00:00.000Z", answers: {}, scorePct, bySkill: {}, integrity: { tabSwitches: 0, pastes: 0 } });
const skill = (skillId, evidence = ADDED_BY_YOU) => ({ skillId, confidence: "high", evidence });
const cv = { headline: "Analyst", experience: [], education: [], allSkills: ["Excel"], certifications: [], languages: [] };
const account = (change) => ({ profile: person, targetRoleId: "analyst", cvConsent: false, cvProfile: null, cvFile: null, confirmedSkills: [], ...change });
const fill = () => {
  s().loadProfile("user-a", account({ cvConsent: true, cvFile: { name: "rahim.pdf" }, confirmedSkills: [skill("sql", "Rahim used SQL")] }));
  s().setCvProfile(cv);
  s().setBaseline(result(40));
  s().setReassessment(result(60, "B"));
  s().setTargetRole("nurse");
  s().setBaseline(result(20));
  s().setSkillOrder("nurse", ["care"]);
  s().confirmAge();
  s().setSpeechToMaker(true);
  s().setSettings({ agentAccess: true });
};
beforeEach(() => s().reset());

describe("onboarding", () => {
  test("a new learner starts blank and is not onboarded", () => {
    s().signIn(person);
    assert.deepEqual([s().signedIn, s().onboarded, s().targetRoleId], [true, false, null]);
  });
  test("finishing it saves the profile and the role", () => {
    s().completeOnboarding(person, "analyst");
    assert.deepEqual([s().onboarded, s().profile, s().targetRoleId], [true, person, "analyst"]);
  });
  test("a learner who chose Other finishes without a role", () => {
    s().completeOnboarding(person, null);
    assert.deepEqual([s().onboarded, s().targetRoleId], [true, null]);
  });
  test("a returning learner keeps the saved profile", () => {
    s().completeOnboarding(person, "analyst");
    s().signIn({ ...person, name: "Google Name" });
    assert.deepEqual([s().profile.name, s().onboarded], ["Rahim Khan", true]);
  });
  test("a profile change keeps the other fields, and does nothing before there is a profile", () => {
    s().updateProfile({ weeklyHours: 12 });
    assert.equal(s().profile, null);
    s().completeOnboarding(person, null);
    s().updateProfile({ weeklyHours: 12 });
    assert.deepEqual(s().profile, { ...person, weeklyHours: 12 });
  });
});

describe("changing the target role", () => {
  test("each role keeps its own results", () => {
    s().setTargetRole("analyst");
    s().setBaseline(result(40));
    s().setReassessment(result(60, "B"));
    s().setTargetRole("nurse");
    assert.deepEqual([s().baseline, s().reassessment], [null, null]);
    s().setBaseline(result(20));
    s().setTargetRole("analyst");
    assert.deepEqual([s().baseline.scorePct, s().reassessment.scorePct], [40, 60]);
    assert.deepEqual(Object.keys(s().progressByRole), ["nurse"]);
    assert.equal(s().progressByRole.nurse.baseline.scorePct, 20);
  });
  test("choosing the same role again changes nothing", () => {
    s().setTargetRole("analyst");
    s().setBaseline(result(40));
    s().setTargetRole("analyst");
    assert.equal(s().baseline.scorePct, 40);
    assert.deepEqual(s().progressByRole, {});
  });
  test("the skill order belongs to one role and can go back to the default", () => {
    s().setSkillOrder("analyst", ["sql", "excel"]);
    s().setSkillOrder("nurse", ["care"]);
    s().setSkillOrder("analyst", null);
    assert.deepEqual(s().skillOrder, { nurse: ["care"] });
  });
});

describe("loading the account", () => {
  test("the saved profile replaces the local one and counts as saved", () => {
    store.setState({ profileUnsaved: true });
    s().loadProfile("user-a", account());
    assert.deepEqual([s().ownerUserId, s().signedIn, s().onboarded, s().profileUnsaved, s().targetRoleId], ["user-a", true, true, false, "analyst"]);
  });
  test("an account without a profile keeps what this learner did before", () => {
    s().completeOnboarding(person, "analyst");
    s().loadProfile("user-a", null);
    assert.deepEqual([s().ownerUserId, s().profile, s().targetRoleId], ["user-a", person, "analyst"]);
  });
  test("a saved role that differs files the local results away", () => {
    s().setTargetRole("nurse");
    s().setBaseline(result(20));
    s().loadProfile("user-a", account());
    assert.equal(s().baseline, null);
    assert.equal(s().progressByRole.nurse.baseline.scorePct, 20);
  });
  test("nothing of another learner stays, with or without a saved profile", () => {
    for (const next of [null, account({ profile: { ...person, name: "Mina" }, targetRoleId: "driver" })]) {
      s().reset();
      fill();
      s().loadProfile("user-b", next);
      assert.equal(s().ownerUserId, "user-b");
      assert.deepEqual([s().baseline, s().reassessment, s().cvProfile, s().cvFile], [null, null, null, null]);
      assert.deepEqual([s().progressByRole, s().skillOrder, s().confirmedSkills], [{}, {}, []]);
      assert.deepEqual([s().ageConfirmed, s().speechToMaker, s().cvConsent, s().settings.agentAccess], [false, false, false, false]);
      assert.doesNotMatch(disk.get(KEY), /Rahim|user-a/);
    }
  });
  test("a saved result wins and a local one stays where none is saved", () => {
    s().setTargetRole("analyst");
    s().setBaseline(result(40));
    s().setReassessment(result(60, "B"));
    s().loadResults({ analyst: { baseline: result(45), reassessment: null }, nurse: { baseline: result(20), reassessment: null } });
    assert.deepEqual([s().baseline.scorePct, s().reassessment.scorePct], [45, 60]);
    assert.deepEqual([s().progressByRole.nurse.baseline.scorePct, s().progressByRole.nurse.reassessment], [20, null]);
  });
  test("no saved results change nothing", () => {
    s().setTargetRole("analyst");
    s().setBaseline(result(40));
    s().loadResults({});
    assert.equal(s().baseline.scorePct, 40);
  });
});

describe("skills and CV", () => {
  test("a skill is added once and can be removed", () => {
    s().addSkill(skill("sql"));
    s().addSkill(skill("sql", "again"));
    assert.deepEqual(s().confirmedSkills, [skill("sql")]);
    s().removeSkill("missing");
    assert.equal(s().confirmedSkills.length, 1);
    s().removeSkill("sql");
    assert.deepEqual(s().confirmedSkills, []);
  });
  test("other skills work without a CV and are not repeated in other capitals", () => {
    s().addOtherSkills(["Cooking"]);
    s().addOtherSkills(["cooking", "Driving"]);
    assert.deepEqual(s().cvProfile.allSkills, ["Cooking", "Driving"]);
    s().addOtherSkills(["Sewing", "sewing"]);
    assert.deepEqual(s().cvProfile.allSkills, ["Cooking", "Driving", "Sewing"], "one call with the same name twice");
  });
  test("taking consent back forgets the CV and its quotes, and keeps the skills", () => {
    fill();
    s().setConfirmedSkills([skill("sql", "Rahim used SQL at Acme"), skill("excel"), skill("care", "Told the assistant")]);
    s().withdrawCv();
    assert.deepEqual([s().cvConsent, s().cvProfile, s().cvFile], [false, null, null]);
    assert.deepEqual(s().confirmedSkills, [skill("sql"), skill("excel"), skill("care", "Told the assistant")]);
    assert.doesNotMatch(disk.get(KEY), /Acme/);
    assert.equal(s().baseline.scorePct, 20);
  });
  test("only imported work samples are forgotten", () => {
    store.setState({ addedPortfolio: [{ id: "a" }, { id: "b" }] });
    s().dropImported(["a", "x"]);
    assert.deepEqual(s().addedPortfolio, [{ id: "b" }]);
  });
});

test("signing out clears everything, in memory and in the browser", () => {
  fill();
  s().signOut();
  assert.deepEqual(data(s()), data(store.getInitialState()));
  assert.deepEqual(saved(), data(store.getInitialState()));
  assert.doesNotMatch(disk.get(KEY), /Rahim|user-a|nurse|analyst/);
});

describe("data from an older version of the app", () => {
  const open = async (version, state) => { disk.set(KEY, JSON.stringify({ version, state })); await store.persist.rehydrate(); };
  test("a learner from before onboarding goes through it once, with their results", async () => {
    await open(2, { profile: person, onboarded: true, targetRoleId: "analyst", baseline: result(40) });
    assert.deepEqual([s().onboarded, s().baseline.scorePct, s().progressByRole, s().skillOrder], [false, 40, {}, {}]);
  });
  test("a later version does not repeat onboarding", async () => { await open(5, { profile: person, onboarded: true }); assert.equal(s().onboarded, true); });
  test("old lesson progress, coach help and settings are dropped, and the path page may say so", async () => {
    await open(7, { settings: { agentAccess: true, language: "bn" }, completedModuleIds: [], coachLevels: { x: 1 }, progressByRole: { nurse: { baseline: result(20), reassessment: null, completedModuleIds: ["m1"], reflections: {}, minutesSpent: 5, coachLevels: {} } } });
    assert.equal(s().hadOldPath, true);
    assert.deepEqual(s().settings, { agentAccess: true });
    assert.deepEqual(Object.keys(s().progressByRole.nurse), ["baseline", "reassessment"]);
    assert.equal("completedModuleIds" in s() || "coachLevels" in s(), false);
    s().dismissOldPath();
    assert.equal(s().hadOldPath, false);
  });
  test("a learner without old lessons gets no such note", async () => { await open(7, { completedModuleIds: [], progressByRole: {} }); assert.equal(s().hadOldPath, false); });
});
