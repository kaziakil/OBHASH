// The only place that knows where data comes from.
// Roles and skills come from the API. The rest is still static JSON in store/data, until its stage 2.
// Keep the signatures (async, same return types) so query hooks and screens never change.

import skillsJson from "@/store/data/skills.json";
import demoLearnerJson from "@/store/data/demo-learner.json";
import pathJson from "@/store/data/path.json";
import coachJson from "@/store/data/coach-scripts.json";
import interviewJson from "@/store/data/interview-scripts.json";
import upliftJson from "@/store/data/uplift.json";
import jobsJson from "@/store/data/jobs.json";
import ordersJson from "@/store/data/orders.json";
import portfolioJson from "@/store/data/portfolio.json";
import { hasStaticTest } from "@/lib/roles/shared";
import type {
  AssessmentAnswers, AssessmentResult, AssessmentSet, CoachScripts, InterviewScript, Job, LearnerProfile, LearnerSkill, LearningPath, Order,
  PortfolioItem, Role, RoleDetail, Skill, Uplift,
} from "@/store/types";

const skills = skillsJson as Skill[];
const demoLearner = demoLearnerJson as { profile: LearnerProfile; skills: LearnerSkill[] };

// Return copies so callers can't mutate the shared static data.
const clone = <T>(value: T): T => structuredClone(value);

/** Up to 20 roles matching the text (job title or another title for it), or the main roles when it is empty */
export async function searchRoles(query: string, signal?: AbortSignal): Promise<Role[]> {
  const res = await fetch(`/api/roles?q=${encodeURIComponent(query.trim())}`, { signal });
  if (!res.ok) throw new Error("Roles are not available right now.");
  return res.json();
}

/** One role with its skills in the role's default order, or null when there is no such role */
export async function getRole(roleId: string): Promise<RoleDetail | null> {
  const res = await fetch(`/api/roles/${encodeURIComponent(roleId)}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("Roles are not available right now.");
  return res.json();
}

/** The 3 closest roles for the skills a learner has */
export async function getNearRoles(skillIds: string[], exclude?: string): Promise<Role[]> {
  const res = await fetch("/api/roles/near", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ skillIds, exclude }) });
  if (!res.ok) throw new Error("Roles are not available right now.");
  return res.json();
}

/** Every skill a learner can have (tested ones and O*NET's), from the database */
export async function getSkills(): Promise<Skill[]> {
  const res = await fetch("/api/skills").catch(() => null);
  if (res?.ok) return res.json();
  // Pages still need the names of the skills our tests cover, so those stay available without the database.
  console.warn("The skill list could not be loaded; showing tested skills only.");
  return clone(skills);
}

/** Stage 1 sign-in picks this demo learner; Stage 2 reads the signed-in user */
export async function getDemoLearner(): Promise<{ profile: LearnerProfile; skills: LearnerSkill[] }> {
  return clone(demoLearner);
}

// Only roles with a test (lib/roles/shared.ts) get one. Every other role gets null and screens say "Your test is being prepared",
// never another role's questions.
export async function getAssessment(roleId: string, form: "A" | "B" = "A"): Promise<AssessmentSet | null> {
  const res = await fetch(`/api/assessment/${encodeURIComponent(roleId)}?form=${form}`);
  if (res.status === 404) return null;
  if (res.status === 403) throw new Error((await res.json().catch(() => null))?.error ?? "Take the baseline test first.");
  if (!res.ok) throw new Error("The test is not available right now.");
  const set: AssessmentSet = await res.json();
  // Nothing written and writing stopped: screens say "being prepared"
  return set.status === "failed" && !set.forms[form].length ? null : set;
}
/** Starts writing the role's questions if it has none; resolves once the first few exist (or another request is writing them) */
export async function prepareAssessment(roleId: string): Promise<void> {
  await fetch(`/api/assessment/${encodeURIComponent(roleId)}/prepare`, { method: "POST" }).catch(() => null);
}
/** Scores a finished test on the server, which has the answer keys */
export async function scoreTest(roleId: string, form: "A" | "B", shown: string[], answers: AssessmentAnswers, integrity: AssessmentResult["integrity"]): Promise<AssessmentResult> {
  const res = await fetch(`/api/assessment/${encodeURIComponent(roleId)}/score`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ form, shown, answers, integrity }),
  });
  if (!res.ok) throw new Error("We couldn't score your test. Check your connection and try again.");
  return res.json();
}
export async function getPath(roleId: string): Promise<LearningPath | null> {
  // Learning paths are still written by hand, so only those roles have one.
  if (!hasStaticTest(roleId)) return null;
  return clone({ ...(pathJson as LearningPath), roleId });
}
export async function getCoachScripts(): Promise<CoachScripts> {
  return clone((coachJson as { modules: CoachScripts }).modules);
}
export async function getInterview(roleId: string): Promise<InterviewScript | null> {
  const i = interviewJson as InterviewScript;
  return i.roleId === roleId ? clone(i) : null;
}
export async function getUplift(id: string): Promise<Uplift | null> {
  const u = upliftJson as Uplift;
  return u.id === id ? clone(u) : null;
}
export async function getDemoUplift(): Promise<Uplift> {
  return clone(upliftJson as Uplift);
}
export async function getJobs(): Promise<Job[]> {
  return clone(jobsJson as Job[]);
}
export async function getOrders(): Promise<Order[]> {
  return clone(ordersJson as Order[]);
}
export async function getPortfolio(): Promise<PortfolioItem[]> {
  return clone(portfolioJson as PortfolioItem[]);
}
