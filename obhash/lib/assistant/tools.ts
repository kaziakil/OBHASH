import { tool, type InferUITools, type UIDataTypes, type UIMessage } from "ai";
import { z } from "zod";
import { jobsOpen } from "@/lib/jobs/open";

/**
 * Pages the assistant may open. It never starts, answers or submits a test: "/assessment" opens only
 * the "Before your test" check page, where the learner starts the test themselves.
 */
export const PAGES = {
  "/chat": "Home (chat)",
  "/dashboard": "Progress",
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
  ...(jobsOpen && { "/jobs": "Job matches" }), // hidden until a job source has agreed
  "/pivots": "Explore nearby roles",
  "/plans": "Plans",
  "/settings": "Settings",
  "/profile": "Profile",
  "/reminders": "Reminders",
  "/assessment": "Before your test",
} as const;
/** Where a page id really goes; the test itself is never opened directly. */
export const pageHref = (p: Page) => (p === "/assessment" ? "/assessment/check" : p);
export type Page = keyof typeof PAGES;


export const STATUSES = ["student", "graduate", "working", "switching"] as const;
export const EDUCATIONS = ["Secondary school", "Higher secondary", "Diploma", "Bachelor's degree", "Master's degree"] as const;

/** Routes where an assessment is open; the assistant is off there. */
export const EXAM_ROUTES = ["/assessment", "/reassess"];
export const isExamRoute = (path: string) => EXAM_ROUTES.some((r) => path === r || path.startsWith(r + "/"));

/** Input schemas, shared by the server (what the model may send) and the browser (checked again before running). */
export const schemas = {
  navigate: z.object({ page: z.enum(Object.keys(PAGES) as [Page, ...Page[]]) }),
  // A job title in the learner's words. The browser searches for it and shows the exact role before anything changes.
  set_target_role: z.object({ role: z.string().min(2).max(80) }),
  set_module_done: z.object({ module_id: z.string(), done: z.boolean() }),
  save_reflection: z.object({ module_id: z.string(), text: z.string().min(1).max(1000) }),
  // Names in the learner's words are fine; the browser matches them to tested skills and keeps the rest.
  add_skills: z.object({ skills: z.array(z.string().min(1).max(60)).min(1).max(15) }),
  update_profile: z.object({
    name: z.string().min(2).max(80).regex(/^[^[\]]*$/, "Not a name").optional() /* no "[name]" */,
    education: z.enum(EDUCATIONS).optional(),
    status: z.enum(STATUSES).optional(),
    weekly_hours: z.union([z.literal(2), z.literal(5), z.literal(8), z.literal(12)]).optional(),
  }),
  add_portfolio_item: z.object({ title: z.string().min(2).max(100), summary: z.string().max(300), skills: z.array(z.string().max(60)).max(8) }),
  // The learner's own skill, by name or id. The browser checks that they really have it.
  remove_skill: z.object({ skill: z.string().min(1).max(80) }),
};
export type ToolName = keyof typeof schemas;

const out = z.string();

/**
 * Client-side tools: they have no `execute`, so the model's call comes back to the
 * browser, which shows an Approve / Decline card and runs the action only after approval.
 */
export const tools = {
  navigate: tool({ description: "Open an app page.", inputSchema: schemas.navigate, outputSchema: out }),
  set_target_role: tool({ description: "Change the target role to any job. Pass the job title the learner names (e.g. \"Registered Nurse\"). The learner sees the exact matching role and approves. Progress per role is kept.", inputSchema: schemas.set_target_role, outputSchema: out }),
  set_module_done: tool({ description: "Mark a module done or not done (ids from context). Mark done only a module that says (no check).", inputSchema: schemas.set_module_done, outputSchema: out }),
  save_reflection: tool({ description: "Save the learner's own reflection for a module.", inputSchema: schemas.save_reflection, outputSchema: out }),
  add_skills: tool({ description: "Add skills the learner says they have, in their own words (e.g. Excel, customer service, data entry).", inputSchema: schemas.add_skills, outputSchema: out }),
  update_profile: tool({ description: "Change the learner's name, education, current status or weekly study hours (2, 5, 8 or 12).", inputSchema: schemas.update_profile, outputSchema: out }),
  add_portfolio_item: tool({ description: "Add a work sample the learner describes to their portfolio.", inputSchema: schemas.add_portfolio_item, outputSchema: out }),
  remove_skill: tool({ description: "Remove one confirmed skill, by its name.", inputSchema: schemas.remove_skill, outputSchema: out }),
};

export type AssistantTools = InferUITools<typeof tools>;
export type AssistantMessage = UIMessage<never, UIDataTypes, AssistantTools>;

/** What the browser tells the server about the learner for each request. Never their name: the model does not need it. */
export interface AssistantContext {
  page: string;
  targetRole: string | null;
  /** Whether the target role has a test yet. False: the test is being prepared. */
  roleHasTest: boolean;
  /** Raw baseline test result, percent */
  baselineScore: number | null;
  /** Readiness score shown on the report (CV match and test combined), 0-100 */
  readiness: number | null;
  /** CV skill match for the role, 0-100 (the part that counts 40%) */
  cvMatch?: number;
  /** Top gaps as shown on the readiness report, most important first */
  gaps: { skill: string; score: number }[];
  /** How many gaps the report has; `gaps` holds only the first ones */
  gapsTotal?: number;
  reassessed: boolean;
  /** The marked re-assessment, skill by skill (null: not in that test). Not comparable: the baseline was scored in another way */
  retest?: { score: number; comparable: boolean; skills: { skill: string; before: number | null; after: number | null }[] };
  /** What opens the re-assessment: `needed` lessons done, whichever they are */
  lessons?: { done: number; needed: number; open: boolean };
  /** Skills confirmed from the CV; 0 means no CV yet */
  cvSkills: number;
  /** Names of the confirmed skills */
  skills: string[];
  /** The app's own "next step" for this learner, as shown on the dashboard */
  nextStep: string;
  /** Short summary of the learner's CV and profile, when there is one */
  background?: { status: string; education: string; headline: string; jobs: string[]; cvSkills: string[]; weeklyHours?: number };
  /** `check`: it has a quick check, and passing that is the only way to finish it */
  modules: { id: string; title: string; done: boolean; check?: boolean }[];
}
