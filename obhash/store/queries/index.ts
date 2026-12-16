"use client";

// Screens read server-side data only through these hooks, never by importing JSON or calling store/api directly.
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { buildSkillIndex } from "@/lib/skills/match";
import {
  getAssessment, getCoachScripts, getDemoLearner, getDemoUplift, getInterview, getJobs, getOrders, getPath,
  getPortfolio, getRole, getRoleSkills, getRoles, getSkills, getUplift,
} from "@/store/api";
import { queryKeys } from "@/store/queries/keys";

export function useRoles() {
  return useQuery({ queryKey: queryKeys.roles, queryFn: getRoles });
}

export function useRole(roleId: string) {
  return useQuery({ queryKey: queryKeys.role(roleId), queryFn: () => getRole(roleId), enabled: Boolean(roleId) });
}

export function useRoleSkills(roleId: string) {
  return useQuery({ queryKey: queryKeys.roleSkills(roleId), queryFn: () => getRoleSkills(roleId), enabled: Boolean(roleId) });
}

export function useSkills() {
  return useQuery({ queryKey: queryKeys.skills, queryFn: getSkills });
}

/** Finds the skill a person means by a name they wrote, e.g. "React.js" */
export function useSkillIndex() {
  const { data } = useSkills();
  return useMemo(() => buildSkillIndex(data ?? []), [data]);
}

export function useDemoLearner() {
  return useQuery({ queryKey: queryKeys.demoLearner, queryFn: getDemoLearner });
}

export function useAssessment(roleId: string) {
  return useQuery({ queryKey: queryKeys.assessment(roleId), queryFn: () => getAssessment(roleId), enabled: Boolean(roleId) });
}
export function usePath(roleId: string) {
  return useQuery({ queryKey: queryKeys.path(roleId), queryFn: () => getPath(roleId), enabled: Boolean(roleId) });
}
export function useCoachScripts() {
  return useQuery({ queryKey: queryKeys.coach, queryFn: getCoachScripts });
}
export function useInterview(roleId: string) {
  return useQuery({ queryKey: queryKeys.interview(roleId), queryFn: () => getInterview(roleId), enabled: Boolean(roleId) });
}
export function useUplift(id: string) {
  return useQuery({ queryKey: queryKeys.uplift(id), queryFn: () => getUplift(id), enabled: Boolean(id) });
}
export function useDemoUplift() {
  return useQuery({ queryKey: queryKeys.uplift("demo"), queryFn: getDemoUplift });
}
export function useJobs() {
  return useQuery({ queryKey: queryKeys.jobs, queryFn: getJobs });
}
export function useOrders() {
  return useQuery({ queryKey: queryKeys.orders, queryFn: getOrders });
}
export function usePortfolio() {
  return useQuery({ queryKey: queryKeys.portfolio, queryFn: getPortfolio });
}

export { queryKeys };
