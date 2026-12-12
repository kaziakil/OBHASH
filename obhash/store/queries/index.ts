"use client";

// Screens read server-side data only through these hooks, never by importing JSON or calling store/api directly.
import { useQuery } from "@tanstack/react-query";
import { getDemoLearner, getRole, getRoleSkills, getRoles, getSkills } from "@/store/api";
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

export function useDemoLearner() {
  return useQuery({ queryKey: queryKeys.demoLearner, queryFn: getDemoLearner });
}

export { queryKeys };
