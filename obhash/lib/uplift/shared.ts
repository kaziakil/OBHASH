import type { AssessmentResult, UpliftTest } from "@/store/types";

/** Both tests are done, with the re-test after the baseline. The server uses the same rule in lib/uplift/server.ts. */
export const bothTestsDone = (baseline: AssessmentResult | null, reassessment: AssessmentResult | null): boolean =>
  !!baseline && !!reassessment && Date.parse(baseline.takenAt) <= Date.parse(reassessment.takenAt);

/**
 * Whether learners may share a result by link. Written answers are scored on quality since SCORING_VERSION 2, but
 * opening it is the owner's decision (docs/planning/static-features/07-public-result-page.md). While it is false, no link can be made and none opens.
 * The privacy page, settings, assistant, docs, pricing and /verify change their text with it.
 */
export const SHARING_OPEN: boolean = false;

/** How the learner's name shows on a shared page */
export type NameChoice = "initial" | "none";

export interface PublicTest {
  /** The day only, such as "2026-12-24" */
  date: string;
  scorePct: number;
  bySkill: Record<string, number>;
  integrity: { tabSwitches: number; pastes: number };
}
/** Everything a shared page shows. Do not add a field that the learner cannot see in the preview. */
export interface PublicResult {
  name: string | null;
  roleTitle: string;
  before: PublicTest;
  after: PublicTest;
  skillNames: Record<string, string>;
}

/** Copies field by field, so that nothing new in a saved test can reach the public page by itself */
const publicTest = (t: UpliftTest): PublicTest => ({
  date: t.takenAt.slice(0, 10), scorePct: t.scorePct, bySkill: t.bySkill,
  integrity: { tabSwitches: t.integrity.tabSwitches, pastes: t.integrity.pastes },
});

/** The public page and the learner's preview are both made here, so they always match */
export function publicResult(r: { before: UpliftTest; after: UpliftTest }, name: string | null, roleTitle: string, skills: { id: string; name: string }[]): PublicResult {
  const used = new Set([...Object.keys(r.before.bySkill), ...Object.keys(r.after.bySkill)]);
  return {
    name, roleTitle, before: publicTest(r.before), after: publicTest(r.after),
    skillNames: Object.fromEntries(skills.filter((s) => used.has(s.id)).map((s) => [s.id, s.name])),
  };
}
