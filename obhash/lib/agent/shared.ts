// Used by the server and the browser.

/** What a learner can let an AI app read, in the words they see when they choose */
export const PERMISSIONS = {
  readiness: { label: "Readiness", detail: "Your target role, readiness score, top 3 gaps and test date" },
  skills: { label: "Skills", detail: "Your skill names, and your test score for each" },
  uplift: { label: "Uplift", detail: "Your scores before and after learning" },
  path: { label: "Learning path", detail: "Your lesson titles, and which are done" },
} as const;
export type Permission = keyof typeof PERMISSIONS;
export const PERMISSION_IDS = Object.keys(PERMISSIONS) as [Permission, ...Permission[]];

/** An app nobody uses for this long has to be allowed again */
export const UNUSED_DAYS = 90;
/** Calls a minute for one learner, over all their apps */
export const CALLS_A_MINUTE = 30;
export const KEEP_CALLS_DAYS = 30;

export type CallResult = "allowed" | "no_permission" | "test_open";
export interface AgentConnections {
  connections: { id: string; appName: string; clientId: string; permissions: string[]; allowedAt: string; lastUsedAt: string | null; state: "active" | "removed" | "unused" }[];
  calls: { id: string; appName: string; tool: string; result: CallResult; at: string }[];
}
