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
  /** The words matched no job, so this one was found by meaning: a guess */
  byMeaning?: boolean;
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
  /** False when too few of its skills are safe for AI to teach, so the role has no lessons */
  hasPath: boolean;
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
export type TestQuestion = Omit<Question, "answerIndex" | "rubric"> & { /** The learner reported a problem with it */ reported?: boolean };
/** A test that can still take answers */
export type OpenTest = { roleId: string; form: "A" | "B"; /** Its time ran out before it was handed in. Opening it hands it in. */ timeUp?: boolean };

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
  /** The next question is still being written: the clock stands still and answers can't be changed */
  paused?: boolean;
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
  /** SCORING_VERSION when it was scored. Missing means 1. Never compare results from different versions */
  scoringVersion?: number;
}
/**
 * What handing in a test returns: the result, or `waiting` while AI still has to check written answers.
 * `reply`: fixed help text, when an answer says that the learner may be in danger.
 */
export type SubmitReply = { reply?: string } & ({ waiting: true } | (AssessmentResult & { waiting?: false; saved: boolean }));
/** The learner's results by role, and the submitted tests that still wait for marks */
export interface TestResults {
  waiting: { roleId: string; form: "A" | "B" }[];
  /** Roles whose baseline has to be taken again before the re-test, because it was scored in an older way */
  retake?: string[];
  /** How many answers were left out of the score of a saved result. Only roles that have any */
  leftOut?: Record<string, { A?: number; B?: number }>;
  results: Record<string, { baseline: AssessmentResult | null; reassessment: AssessmentResult | null }>;
}

/** One lesson or practice task on a learner's path. Lessons are written once per skill and shared. */
export interface PathModule {
  /** AI is still writing its quick check */
  checkComing?: boolean;
  id: string;
  /** "1" or "2-3": the weeks it falls in at the learner's weekly hours */
  week: string;
  gapSkillId: string;
  title: string;
  kind: "Lesson" | "Practice task";
  minutes: number;
  why: string;
  /** Paragraphs with `code` in backticks. Empty for a practice task */
  body: string;
  /** The task, for a practice task */
  practice: string | null;
  checklist: string[];
  /** False until a person has read it */
  reviewed: boolean;
  /** The quick check, without the answers. Null while it has none: then the learner marks the lesson done without it */
  quiz: { prompt: string; options: string[] }[] | null;
  /** Every answer of the quick check was right once */
  passed: boolean;
  /** How long the learner had it open, in use */
  seconds: number;
  /** When the learner marked it done */
  doneAt: string | null;
  reflection: string;
  /** The learner reported a problem with it */
  reported: boolean;
}
export interface PathLink { url: string; title: string; source: string; minutes: number | null }
export interface PathSkill {
  id: string;
  name: string;
  /** writing: AI is writing its lessons; failed: tried again later; tomorrow: the learner's daily limit is reached */
  state: "ready" | "writing" | "failed" | "tomorrow";
  links: PathLink[];
}
export interface LearningPath {
  roleId: string;
  weeklyHours: number;
  /** False until a baseline is saved to the account. Everything below is empty then. */
  hasBaseline: boolean;
  /** The gaps this path covers, most urgent first */
  skills: PathSkill[];
  modules: PathModule[];
  /** Gaps AI may not write lessons for */
  noLesson: string[];
  /** Gaps whose lessons are hidden until a person has checked them */
  hidden: string[];
  /** Gaps that come after this path */
  later: string[];
  /** How many lessons open the re-assessment */
  needed: number;
  /** The re-assessment is open */
  unlocked: boolean;
  /** When the oldest shown link was last checked */
  linksCheckedAt: string | null;
}

export type AssistLevel = "question" | "hint" | "explain";
export interface CoachStep {
  level: AssistLevel;
  text: string;
}
/** How much help a learner used on one practice task, and what is left today */
export interface CoachUsage {
  highest: AssistLevel;
  /** Answers long enough to count. "Explain it" opens after one */
  tries: number;
  /** AI replies left today. Null when AI replies are switched off */
  left: number | null;
}
export interface CoachTask {
  id: string;
  title: string;
  practice: string;
  /** The coach's first question */
  question: string;
  links: PathLink[];
  usage: CoachUsage;
}

export type InterviewMode = "text" | "voice" | "video";
/** How an answer was spoken, measured in the browser. It never changes the score. */
export interface InterviewDelivery { seconds: number; words: number; fillers: number }
/** A marked answer as it is saved: which of `points` were met. `answer`, `quotes` (one for each point) and `tip` are missing in older interviews and after the learner deleted them */
export interface InterviewTurn { met: boolean[]; points: string[]; delivery?: InterviewDelivery; answer?: string; quotes?: (string | null)[]; tip?: string }
export interface InterviewSession {
  id: string;
  roleId: string;
  mode: InterviewMode;
  questions: { n: number; prompt: string }[];
  /** By question number, starting at "0". No entry: not marked yet */
  turns: Record<string, InterviewTurn>;
  /** Percent. Null until all answers are marked */
  scorePct: number | null;
}
/** What the AI found in one answer. `quote`: the learner's own words that cover the point */
export interface InterviewFeedback {
  n: number;
  points: { text: string; met: boolean; quote: string | null }[];
  tip: string;
  /** Points met */
  score: number;
  scorePct: number | null;
}
/** Feedback, or a fixed reply when the answer holds something serious. Then nothing is scored. */
export type InterviewAnswerResult = InterviewFeedback | { n: number; concern: true; reply: string };
export interface InterviewListItem {
  id: string; roleId: string; roleTitle: string; mode: InterviewMode; startedAt: string;
  /** Answers marked so far, out of `total` */
  marked: number; total: number; scorePct: number | null;
}
/** `nextStartAt`: when the learner can start another one, or null when they can now */
export interface InterviewList { interviews: InterviewListItem[]; nextStartAt: string | null }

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
  /** Skills our code found in the advert */
  skills: string[];
  /** The advert on the source's site */
  url: string;
  /** The source's name, shown on every job */
  source: string;
  postedAt: string;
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
/** A work sample the learner added. Nothing in it is checked by us. */
export interface PortfolioItem {
  id: string;
  title: string;
  /** Skill ids from our list */
  skills: string[];
  /** Skills the learner named that are not in our list */
  otherSkills: string[];
  /** The day the work was done, as YYYY-MM-DD */
  date: string;
  summary: string;
  /** Always https */
  url: string | null;
  /** When it was last saved. Sent back with a change, so an older tab can't erase a newer version unseen */
  updatedAt: string;
}

/** A work sample from an older version, still kept in this browser. Skills are the words the learner typed. */
export type OldPortfolioItem = Pick<PortfolioItem, "id" | "title" | "skills" | "date" | "summary">;

export interface Gap {
  skillId: string;
  importance: Importance;
  score: number;
  onCv: boolean;
  priority: "Start here" | "Next" | "Later";
  why: string;
  evidence: string;
}
