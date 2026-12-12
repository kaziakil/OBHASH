// Shared data shapes. They mirror the future database tables (docs/diagrams.md, data model),
// so swapping static JSON for API calls in Stage 2 does not change any screen.

export type Importance = "core" | "important" | "useful";

export interface Skill {
  id: string;
  name: string;
  /** ESCO / O*NET / Lightcast reference, when known */
  taxonomyRef?: string;
}

export interface Role {
  id: string;
  title: string;
  summary: string;
  onetCode?: string;
  demand: "high" | "steady";
  jobPostsAnalysed: number;
  typicalWeeksToReady: [number, number];
}

export interface RoleSkill {
  roleId: string;
  skillId: string;
  importance: Importance;
  /** Share of job posts that mention the skill, 0 to 1 */
  demandFreq: number;
}

export type Confidence = "high" | "check";

export interface LearnerSkill {
  skillId: string;
  confidence: Confidence;
  /** The CV line the skill was found in */
  evidence: string;
}

export interface LearnerProfile {
  id: string;
  name: string;
  status: "student" | "graduate" | "working" | "switching";
  education: string;
  weeklyHours: number;
  language: string;
}
