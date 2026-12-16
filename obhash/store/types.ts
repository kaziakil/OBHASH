// Shared data shapes. They mirror the future database tables (docs/diagrams.md, data model),
// so swapping static JSON for API calls in Stage 2 does not change any screen.

export type Importance = "core" | "important" | "useful";

export interface Skill {
  id: string;
  name: string;
  /** ESCO / O*NET / Lightcast reference, when known */
  taxonomyRef?: string;
  /** Matching ESCO skill title */
  escoLabel?: string;
  /** "tested" skills have questions in our tests; the others come from O*NET */
  kind?: "tested" | "software" | "work" | "essential" | "transferable" | "knowledge";
  /** For practical job skills: the kind of job that uses it most, e.g. "Healthcare" */
  industry?: string;
  /** Other names people write for the same skill */
  aliases?: string[];
}

export interface Role {
  id: string;
  title: string;
  summary: string;
  onetCode?: string;
  /** From the O*NET Web Services demo endpoint */
  onetTitle?: string;
  onetSkills?: { name: string; importance: number }[];
  escoUri?: string;
  escoLabel?: string;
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

/** Everything else the CV says, kept on the learner's profile to personalise advice. No contact details. */
export interface CvProfile {
  headline: string;
  location: string;
  experience: { title: string; company: string; start: string; end: string; summary: string }[];
  education: { degree: string; school: string; year: string }[];
  allSkills: string[];
  certifications: string[];
  languages: string[];
}

/** The learner's original CV file, kept privately in Blob storage */
export interface CvFile { pathname: string; name: string; size: number; type: string; uploadedAt: string }

export type QuestionType = "mcq" | "short" | "practical";
export interface Question {
  id: string;
  skillId: string;
  type: QuestionType;
  prompt: string;
  options?: string[];
  answerIndex?: number;
  rubric?: string;
  points: number;
}
export interface AssessmentSet {
  roleId: string;
  durationMinutes: number;
  forms: { A: Question[]; B: Question[] };
}
export type AssessmentAnswers = Record<string, string | number>;
export interface AssessmentResult {
  form: "A" | "B";
  takenAt: string;
  answers: AssessmentAnswers;
  scorePct: number;
  bySkill: Record<string, number>;
  integrity: { tabSwitches: number; pastes: number; webcam: "passed" | "not used" };
}

export interface PathModule {
  id: string;
  week: string;
  gapSkillId: string;
  title: string;
  kind: string;
  minutes: number;
  source: string;
  url: string;
  free: boolean;
}
export interface LearningPath {
  roleId: string;
  weeklyHours: number;
  modules: PathModule[];
}

export type AssistLevel = "question" | "hint" | "explain";
export interface CoachStep {
  level: AssistLevel;
  text: string;
}
export type CoachScripts = Record<string, CoachStep[]>;

export interface InterviewScript {
  roleId: string;
  questions: string[];
  feedback: string[];
}

export interface UpliftSnapshot {
  date: string;
  score: number;
  skills: Record<string, number>;
}
export interface Uplift {
  id: string;
  roleId: string;
  before: UpliftSnapshot;
  after: UpliftSnapshot;
  weeksToReady: number;
  integrity: { tabSwitches: number; pastes: number; webcam: string };
  aiFree: boolean;
}

export interface Job {
  id: string;
  title: string;
  company: string;
  location: string;
  skills: string[];
  posted: string;
}
export interface Order {
  id: string;
  date: string;
  item: string;
  listPrice: number;
  coupon: string;
  couponPercent: number;
  paid: number;
  method: string;
  status: string;
  accessFrom: string;
  accessTo: string;
}
export interface PortfolioItem {
  id: string;
  title: string;
  skills: string[];
  date: string;
  summary: string;
  verified: boolean;
}

export interface Gap {
  skillId: string;
  importance: Importance;
  demandFreq: number;
  score: number;
  onCv: boolean;
  priority: "Start here" | "Next" | "Later";
  why: string;
  evidence: string;
}
