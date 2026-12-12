// The only place that knows where data comes from.
// Stage 1: static JSON in store/data. Stage 2: replace each function body with a fetch to the API.
// Keep the signatures (async, same return types) so query hooks and screens never change.

import rolesJson from "@/store/data/roles.json";
import skillsJson from "@/store/data/skills.json";
import roleSkillsJson from "@/store/data/role-skills.json";
import demoLearnerJson from "@/store/data/demo-learner.json";
import type { LearnerProfile, LearnerSkill, Role, RoleSkill, Skill } from "@/store/types";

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

export async function getSkills(): Promise<Skill[]> {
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
