import { SCORING_VERSION } from "../../lib/scoring";
import type { SavedProfile } from "../../lib/profile/schema";
import type { AssessmentInfo, AssessmentResult, LearningPath, PathModule, PortfolioItem, RoleDetail, Skill, TestResults, UpliftReport } from "../../store/types";

// Made-up data for the fake API. Typed with the app's own types, so `npm run check:types` fails when a shape changes.

export const USER = { id: "user-nadia-1", name: "Nadia Rahman", email: "nadia@example.com" };
export const ROLE_ID = "junior-data-analyst";

export const skills: Skill[] = [
  { id: "sql", name: "SQL", kind: "tested", aliases: ["mysql"] },
  { id: "excel", name: "Excel", kind: "tested", aliases: ["spreadsheets"] },
  { id: "statistics", name: "Statistics", kind: "tested" },
  { id: "communication", name: "Communication", kind: "essential" },
];

export const role: RoleDetail = {
  id: ROLE_ID, title: "Junior Data Analyst", description: "Turns data into clear answers for a team.", hasTest: true, hasPath: true,
  onetCode: "15-2051.01", tasks: ["Clean data sets", "Write weekly reports"],
  skills: skills.map((s, position) => ({ roleId: ROLE_ID, skillId: s.id, label: s.name, position, importance: position < 3 ? "core" : "important" })),
};
export const otherRole: RoleDetail = {
  ...role, id: "software-engineer", title: "Software Engineer", description: "Builds software.",
  skills: role.skills.slice(0, 2).map((s) => ({ ...s, roleId: "software-engineer" })),
};

export const profile = (change: Partial<SavedProfile> = {}): SavedProfile => ({
  profile: { name: USER.name, status: "student", education: "Bachelor's degree", weeklyHours: 5, language: "en" },
  targetRoleId: ROLE_ID, ageConfirmed: true, cvConsent: false, cvProfile: null, cvFile: null, skillOrder: {},
  confirmedSkills: [{ skillId: "excel", confidence: "high", evidence: "Added by you" }],
  version: "1760000000000.0.0.1760000000000", results: {}, askConsent: false, ...change,
});

export const result = (form: "A" | "B", scorePct: number, change: Partial<AssessmentResult> = {}): AssessmentResult => ({
  form, takenAt: form === "A" ? "2026-11-01T09:00:00.000Z" : "2026-12-01T09:00:00.000Z", answers: {}, scorePct,
  bySkill: { sql: scorePct - 10, excel: scorePct + 10, statistics: scorePct },
  integrity: { tabSwitches: 0, pastes: 0 }, scoringVersion: SCORING_VERSION, ...change,
});
/** Results of a learner who took the baseline, or both tests */
export const results = (...forms: AssessmentResult[]): TestResults => ({
  waiting: [], results: forms.length ? { [ROLE_ID]: { baseline: forms[0], reassessment: forms[1] ?? null } } : {},
});

export const assessment: AssessmentInfo = { roleId: ROLE_ID, durationMinutes: 30, status: "ready", expected: { A: 3, B: 3 }, written: { A: 3, B: 3 } };

export const LESSON_ID = "0190a000-0000-7000-8000-000000000001";
export const PRACTICE_ID = "0190a000-0000-7000-8000-000000000002";
export const lesson = (change: Partial<PathModule> = {}): PathModule => ({
  id: LESSON_ID, week: "1", gapSkillId: "sql", title: "Read rows with SELECT", kind: "Lesson", minutes: 15, why: "Most data questions start with a SELECT.",
  body: "A query asks the database for rows.\n\nUse `SELECT` to choose columns.", practice: null, checklist: ["Choose columns"], reviewed: true,
  quiz: [{ prompt: "Which word chooses columns?", options: ["SELECT", "WHERE", "FROM"] }], passed: false, seconds: 0, doneAt: null, reflection: "", reported: false, ...change,
});
export const path = (change: Partial<LearningPath> = {}): LearningPath => ({
  roleId: ROLE_ID, weeklyHours: 5, hasBaseline: true,
  skills: [{ id: "sql", name: "SQL", state: "ready", links: [{ url: "https://example.com/sql", title: "SQL basics", source: "Example", minutes: 20 }] }],
  modules: [lesson(), lesson({ id: PRACTICE_ID, kind: "Practice task", title: "Write your first query", body: "", practice: "List all customers from Dhaka.", quiz: null })],
  noLesson: [], hidden: [], later: [], needed: 2, unlocked: false, linksCheckedAt: "2026-12-01T00:00:00.000Z", ...change,
});

export const portfolioItem = (change: Partial<PortfolioItem> = {}): PortfolioItem => ({
  id: "0190a000-0000-7000-8000-0000000000a1", title: "Sales dashboard", skills: ["excel"], otherSkills: [], date: "2026-10-01",
  summary: "A dashboard for a small shop.", url: "https://example.com/dashboard", updatedAt: "2026-10-02T00:00:00.000Z", ...change,
});

export const uplift = (change: Partial<UpliftReport> = {}): UpliftReport => {
  const before = result("A", 50), after = result("B", 80);
  const pick = ({ takenAt, scorePct, bySkill, integrity }: AssessmentResult) => ({ takenAt, scorePct, bySkill, integrity });
  return {
    roleId: ROLE_ID, before: pick(before), after: pick(after), cvMatchPct: 40, scoringVersion: SCORING_VERSION, createdAt: after.takenAt,
    sharing: { publicId: null, displayName: null, nameWithInitial: "Nadia R.", problem: null }, ...change,
  };
};
