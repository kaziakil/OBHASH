// Query keys in one place, so cache reads and invalidations always match.
export const queryKeys = {
  roles: ["roles"] as const,
  role: (roleId: string) => ["roles", roleId] as const,
  roleSkills: (roleId: string) => ["roles", roleId, "skills"] as const,
  skills: ["skills"] as const,
  demoLearner: ["learner", "demo"] as const,
};
