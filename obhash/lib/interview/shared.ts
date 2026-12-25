// Used by both the server and the browser.

export const INTERVIEW_MODES = ["text", "voice", "video"] as const;
export type InterviewMode = (typeof INTERVIEW_MODES)[number];

/** Questions in one interview */
export const INTERVIEW_LENGTH = 5;
/** Checklist points for each question */
export const POINTS_EACH = 4;
/** Longest answer, in characters */
export const MAX_ANSWER = 2_000;
/** Interviews a learner can start in 24 hours, in any mode */
export const DAILY_INTERVIEWS = 4;
