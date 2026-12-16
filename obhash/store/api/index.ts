// The only place that knows where data comes from.
// Stage 1: static JSON in store/data. Stage 2: replace each function body with a fetch to the API.
// Keep the signatures (async, same return types) so query hooks and screens never change.

import rolesJson from "@/store/data/roles.json";
import skillsJson from "@/store/data/skills.json";
import roleSkillsJson from "@/store/data/role-skills.json";
import demoLearnerJson from "@/store/data/demo-learner.json";
import assessmentsJson from "@/store/data/assessments.json";
import pathJson from "@/store/data/path.json";
import coachJson from "@/store/data/coach-scripts.json";
import interviewJson from "@/store/data/interview-scripts.json";
import upliftJson from "@/store/data/uplift.json";
import jobsJson from "@/store/data/jobs.json";
import ordersJson from "@/store/data/orders.json";
import portfolioJson from "@/store/data/portfolio.json";
import type {
  AssessmentSet, CoachScripts, InterviewScript, Job, LearnerProfile, LearnerSkill, LearningPath, Order,
  PortfolioItem, Role, RoleSkill, Skill, Uplift,
} from "@/store/types";

const roles = rolesJson as Role[];
const skills = skillsJson as Skill[];
const roleSkills = roleSkillsJson as RoleSkill[];
const demoLearner = demoLearnerJson as { profile: LearnerProfile; skills: LearnerSkill[] };

// Return copies so callers can't mutate the shared static data.
const clone = <T>(value: T): T => structuredClone(value);

export async function getRoles(): Promise<Role[]> {
  return clone(roles);
}

export async function getRole(roleId: string): Promise<Role | null> {
  return clone(roles.find((role) => role.id === roleId) ?? null);
}

/** Every skill a learner can have (tested ones and O*NET's), from the database */
export async function getSkills(): Promise<Skill[]> {
  const res = await fetch("/api/skills").catch(() => null);
  if (res?.ok) return res.json();
  // Pages still need the names of the skills our tests cover, so those stay available without the database.
  console.warn("The skill list could not be loaded; showing tested skills only.");
  return clone(skills);
}

/** A role's competency model, most in-demand skill first */
export async function getRoleSkills(roleId: string): Promise<RoleSkill[]> {
  return clone(
    roleSkills
      .filter((item) => item.roleId === roleId)
      .sort((a, b) => b.demandFreq - a.demandFreq),
  );
}

/** Stage 1 sign-in picks this demo learner; Stage 2 reads the signed-in user */
export async function getDemoLearner(): Promise<{ profile: LearnerProfile; skills: LearnerSkill[] }> {
  return clone(demoLearner);
}

// Stage 1 has one item bank (data analyst). Other roles reuse it so the demo loop still works;
// Stage 2 adds a bank per role.
export async function getAssessment(roleId: string): Promise<AssessmentSet | null> {
  const set = assessmentsJson as AssessmentSet;
  return clone({ ...set, roleId });
}
// Same Stage 1 note as getAssessment: one sample path, reused for every role.
export async function getPath(roleId: string): Promise<LearningPath | null> {
  const p = pathJson as LearningPath;
  return clone({ ...p, roleId });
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
