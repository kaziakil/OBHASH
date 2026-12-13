import { tool, type InferUITools, type UIDataTypes, type UIMessage } from "ai";
import { z } from "zod";

/**
 * Pages the assistant may open. Assessment pages are left out on purpose:
 * the assistant never starts, answers or submits a test.
 */
export const PAGES = {
  "/dashboard": "Dashboard",
  "/cv": "My skills (CV)",
  "/roles": "Target role catalog",
  "/readiness": "Readiness report",
  "/path": "Learning path",
  "/coach": "Coach",
  "/interview": "Text mock interview",
  "/voice-interview": "Voice mock interview",
  "/video-interview": "Video mock interview",
  "/uplift": "Uplift report",
  "/portfolio": "Portfolio",
  "/cv-builder": "CV builder",
  "/jobs": "Job matches",
  "/pivots": "Explore nearby roles",
  "/plans": "Plans",
  "/settings": "Settings",
  "/profile": "Profile",
  "/reminders": "Reminders",
} as const;
export type Page = keyof typeof PAGES;

export const ROLE_IDS = ["junior-data-analyst", "digital-marketing-associate", "customer-support-specialist"] as const;
export const SETTINGS = ["reminders", "publicVerification", "employerVisibility"] as const;

/** Routes where an assessment is open; the assistant is off there. */
export const EXAM_ROUTES = ["/assessment", "/reassess"];
export const isExamRoute = (path: string) => EXAM_ROUTES.some((r) => path === r || path.startsWith(r + "/"));

/** Input schemas, shared by the server (what the model may send) and the browser (checked again before running). */
export const schemas = {
  navigate: z.object({ page: z.enum(Object.keys(PAGES) as [Page, ...Page[]]).describe("Route to open") }),
  set_target_role: z.object({ role_id: z.enum(ROLE_IDS) }),
  set_module_done: z.object({ module_id: z.string(), done: z.boolean() }),
  save_reflection: z.object({ module_id: z.string(), text: z.string().min(1).max(1000) }),
  update_setting: z.object({ setting: z.enum(SETTINGS), value: z.boolean() }),
};
export type ToolName = keyof typeof schemas;

const out = z.string();

/**
 * Client-side tools: they have no `execute`, so the model's call comes back to the
 * browser, which shows an Approve / Decline card and runs the action only after approval.
 */
export const tools = {
  navigate: tool({ description: "Open a page of the learner app. The learner approves before the page opens. Assessment pages are not available.", inputSchema: schemas.navigate, outputSchema: out }),
  set_target_role: tool({ description: "Change the learner's target role. Progress is saved per role, so switching back later restores it. Needs approval.", inputSchema: schemas.set_target_role, outputSchema: out }),
  set_module_done: tool({ description: "Mark one learning-path module as done or not done. Use module ids from the context. Needs approval.", inputSchema: schemas.set_module_done, outputSchema: out }),
  save_reflection: tool({ description: "Save a reflection for a module. Only save words the learner wrote or explicitly agreed to. Needs approval.", inputSchema: schemas.save_reflection, outputSchema: out }),
  update_setting: tool({ description: "Turn a setting on or off: reminders, publicVerification (public result page) or employerVisibility. Needs approval.", inputSchema: schemas.update_setting, outputSchema: out }),
};

export type AssistantTools = InferUITools<typeof tools>;
export type AssistantMessage = UIMessage<never, UIDataTypes, AssistantTools>;

/** What the browser tells the server about the learner for each request. */
export interface AssistantContext {
  name: string;
  page: string;
  targetRole: string | null;
  baselineScore: number | null;
  reassessed: boolean;
  modules: { id: string; title: string; done: boolean }[];
  settings: Record<(typeof SETTINGS)[number], boolean>;
}
