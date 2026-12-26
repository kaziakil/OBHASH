// Query keys in one place, so cache reads and invalidations always match.
export const queryKeys = {
  roleSearch: (query: string) => ["roles", "search", query] as const,
  role: (roleId: string) => ["roles", roleId] as const,
  nearRoles: (skills: string, exclude: string) => ["roles", "near", skills, exclude] as const,
  skills: ["skills"] as const,
  assessment: (roleId: string, form?: "A" | "B") => (form ? ["assessment", roleId, form] : ["assessment", roleId]) as readonly string[],
  openTest: ["open-test"] as const,
  testResults: (userId: string | null) => ["test-results", userId] as const,
  path: (roleId: string, userId = "", results = "") => ["path", roleId, userId, results] as const,
  coach: (lessonId: string) => ["coach", lessonId] as const,
  interviews: ["interviews"] as const,
  uplift: (roleId: string, userId?: string | null) => (userId ? ["uplift", roleId, userId] : ["uplift", roleId]) as readonly string[],
  jobs: ["jobs"] as const,
  orders: ["orders"] as const,
  portfolio: ["portfolio"] as const,
  agentConnections: ["agent-connections"] as const,
};
