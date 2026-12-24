import type { LearnerSkill } from "@/store/types";

// The wording people agree to before we read a CV. Change CV_CONSENT_VERSION whenever the wording changes: the version
// is saved with each consent, and people who agreed to one that is not in CV_CONSENT_ACCEPTED are asked again.
export const CV_CONSENT_VERSION = "2026-12-23-b";
/** The wording before pages started to send its version */
export const CV_CONSENT_FIRST = "2026-12-23";
/** Consents that still count. The first wording asked for more (reading and keeping the file), so it covers this one too. */
export const CV_CONSENT_ACCEPTED: readonly string[] = [CV_CONSENT_FIRST, CV_CONSENT_VERSION];
export const CV_CONSENT_LABEL = "I agree that OBHASH may read my CV and save what it finds.";
export const CV_CONSENT_NOTE = "We use it to fill your profile and find your skills. We remove your name, email addresses, phone numbers and links from the text where we can find them, then an AI company reads it. We cannot promise yet that this company will not keep the text or use it to train its AI. You can take this back on your profile at any time.";
/** A separate choice: reading the CV works without it. Change the version whenever the label or note changes: it is saved with the choice. */
export const CV_KEEP_VERSION = "2026-12-23";
export const CV_KEEP_LABEL = "Also keep my file, so I can download it again.";
export const CV_KEEP_NOTE = "Optional. We store it privately, and you can delete it from your profile at any time.";
/** Shown next to the consent, but not part of what the person agrees to */
export const CV_SENSITIVE_NOTE = "Please leave out private details we do not need, such as your health, religion, political views or ID numbers.";

/** Evidence for a skill the learner picked from our list */
export const ADDED_BY_YOU = "Added by you";
/** Evidence that never comes from a CV. Anything else may be a line quoted from it. */
export const OWN_EVIDENCE = [ADDED_BY_YOU, "Told the assistant"];

/** Keeps the skills but drops the lines quoted from the CV, for when consent is withdrawn. */
export const withoutCvQuotes = <T extends Pick<LearnerSkill, "evidence">>(skills: T[]): T[] =>
  skills.map((s) => (OWN_EVIDENCE.includes(s.evidence) ? s : { ...s, evidence: ADDED_BY_YOU }));
