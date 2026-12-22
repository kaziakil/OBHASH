import type { LearnerSkill } from "@/store/types";

// The wording people agree to before we read or keep a CV. Change CV_CONSENT_VERSION whenever the wording changes:
// the version is saved with each consent, and people who agreed to an older one are asked again.
export const CV_CONSENT_VERSION = "2026-12-23";
export const CV_CONSENT_LABEL = "I agree that OBHASH may read and keep my CV.";
export const CV_CONSENT_NOTE = "We read it to fill your profile and find your skills. An uploaded file is stored privately so you can download it; you can delete it from your profile at any time. We remove your name, email addresses, phone numbers and links from the text where we can find them, then an AI company reads it. We cannot promise yet that this company will not keep the text or use it to train its AI.";
/** Shown next to the consent, but not part of what the person agrees to */
export const CV_SENSITIVE_NOTE = "Please leave out private details we do not need, such as your health, religion, political views or ID numbers.";

/** Evidence for a skill the learner picked from our list */
export const ADDED_BY_YOU = "Added by you";
/** Evidence that never comes from a CV. Anything else may be a line quoted from it. */
export const OWN_EVIDENCE = [ADDED_BY_YOU, "Told the assistant"];

/** Keeps the skills but drops the lines quoted from the CV, for when consent is withdrawn. */
export const withoutCvQuotes = <T extends Pick<LearnerSkill, "evidence">>(skills: T[]): T[] =>
  skills.map((s) => (OWN_EVIDENCE.includes(s.evidence) ? s : { ...s, evidence: ADDED_BY_YOU }));
