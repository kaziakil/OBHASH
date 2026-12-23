// Shared data shapes. They mirror the future database tables (docs/technical/diagrams.md, data model),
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

/** A role a learner can aim for (an O*NET occupation), from /api/roles */
export interface Role {
  id: string;
  title: string;
  description: string;
  /** Whether we have a test for this role yet. Without one, screens say "Your test is being prepared". */
  hasTest: boolean;
  /** When a search matched another job title for the role, the one that matched */
  matchedTitle?: string;
  /** O*NET code, e.g. "29-1141.00". Only on a single role. */
  onetCode?: string;
  /** Daily tasks. Only on a single role. */
  tasks?: string[];
}

/** A skill a role needs. Importance comes from list order (first 3 core, next 3 important, the rest useful). */
export interface RoleSkill {
  roleId: string;
  skillId: string;
  importance: Importance;
  /** The name to show for this role, e.g. "Python" where the skill is "Python (pandas)" */
  label: string;
  /** The role's default order, from 0 */
  position: number;
}

/** One role with its skills */
export interface RoleDetail extends Role {
  skills: RoleSkill[];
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
  /** Only on profiles saved before we stopped reading it */
  location?: string;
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
/** What GET /api/assessment/[roleId] says about a role's test. Questions are never sent here: the test session hands them out one at a time. */
export interface AssessmentInfo {
  roleId: string;
  durationMinutes: number;
  /** generating: more questions are still being written; failed: writing stopped (it is retried later) */
  status: "generating" | "ready" | "failed";
  /** How many questions each form will have once written */
  expected: { A: number; B: number };
  /** How many questions each form has so far */
  written: { A: number; B: number };
}
/** A question as the test session shows it: no answer key or rubric */
export type TestQuestion = Omit<Question, "answerIndex" | "rubric">;
/** A learner's test in progress, kept on the server. Positions are 0-based. */
export interface TestSessionState {
  sessionId: string;
  roleId: string;
  form: "A" | "B";
  total: number;
  deadline: string;
  serverNow: string;
  /** Positions below this can be opened */
  unlocked: number;
  answered: number[];
  expired: boolean;
  status: "generating" | "ready" | "failed";
}
export type TestQuestionResponse =
  | (TestSessionState & { waiting?: false; n: number; question: TestQuestion; answer?: string | number })
  | (TestSessionState & { waiting: true });
export type AssessmentAnswers = Record<string, string | number>;
export interface AssessmentResult {
  form: "A" | "B";
  takenAt: string;
  answers: AssessmentAnswers;
  scorePct: number;
  bySkill: Record<string, number>;
  integrity: { tabSwitches: number; pastes: number };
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

/** One of the two tests in an uplift report */
export interface UpliftTest {
  takenAt: string;
  scorePct: number;
  bySkill: Record<string, number>;
  integrity: { tabSwitches: number; pastes: number };
}
/** The learner's own report for a role, made by the server when the re-test is submitted */
export interface UpliftReport {
  roleId: string;
  before: UpliftTest;
  after: UpliftTest;
  /** Skill match when the report was made, 0 to 100 */
  cvMatchPct: number;
  scoringVersion: number;
  createdAt: string;
  sharing: {
    /** The id in the public link, or null when the report is not shared */
    publicId: string | null;
    /** The name on the public page now */
    displayName: string | null;
    /** The name it can show, such as "Nadia R.", or null when the profile has no usable name */
    nameWithInitial: string | null;
    /** Why it cannot be shared, or null when it can */
    problem: string | null;
  };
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
  score: number;
  onCv: boolean;
  priority: "Start here" | "Next" | "Later";
  why: string;
  evidence: string;
}
