// Pure functions, used by the server and the browser. Try the test scoring with `npm run check:scoring`.
import type {
  AssessmentAnswers, Gap, LearnerSkill, Question, RoleSkill,
} from "@/store/types";

/**
 * Goes up when tests are scored in a new way. Scores from different versions must not be compared.
 * 1: written answers counted by length. 2: written answers checked against the scoring notes (lib/assessment/mark.ts).
 * 3: short, partly right answers get the points they cover (MARKING_RULES in lib/assessment/written.ts).
 */
export const SCORING_VERSION = 3;

const WEIGHT = { core: 3, important: 2, useful: 1 } as const;

/** Share of the role's skills found on the CV, weighted by importance, 0 to 100 */
export function cvMatch(roleSkills: RoleSkill[], cvSkills: LearnerSkill[]): number {
  const have = new Set(cvSkills.map((s) => s.skillId));
  const total = roleSkills.reduce((n, r) => n + WEIGHT[r.importance], 0);
  if (!total) return 0;
  const got = roleSkills.filter((r) => have.has(r.skillId)).reduce((n, r) => n + WEIGHT[r.importance], 0);
  return Math.round((got / total) * 100);
}

/**
 * One question of a submitted test. `share`: the part of its points earned, 0 to 1, or null while a written answer waits
 * to be marked. `met`: which points of the scoring notes a marked answer covers. `out`: left out of the score.
 */
export type SheetRow = { skillId: string; points: number; share: number | null; met?: boolean[]; out?: true };
/** By question id. It is fixed when the test is submitted, so questions written or changed later never count. */
export type ScoreSheet = Record<string, SheetRow>;

/** Marks what needs no judgement: multiple choice, and written answers that are empty. `out`: ids to leave out of the score. */
export function startSheet(questions: Question[], answers: AssessmentAnswers, out: ReadonlySet<string> = new Set()): ScoreSheet {
  return Object.fromEntries(questions.map((q): [string, SheetRow] => {
    const row = { skillId: q.skillId, points: q.points }, a = answers[q.id];
    if (out.has(q.id)) return [q.id, { ...row, share: 0, out: true }];
    if (q.type === "mcq") return [q.id, { ...row, share: a === q.answerIndex ? 1 : 0 }];
    return [q.id, { ...row, share: String(a ?? "").trim() ? null : 0 }];
  }));
}

/** Adds marks for written answers. A question's points are shared equally between the points of its scoring notes. */
export function addMarks(sheet: ScoreSheet, marks: Record<string, boolean[]>): ScoreSheet {
  const next = { ...sheet };
  for (const [id, met] of Object.entries(marks)) {
    if (next[id]?.share === null && met.length) next[id] = { ...next[id], met, share: met.filter(Boolean).length / met.length };
  }
  return next;
}

/** Leaves these questions out of the score: they add nothing to the points earned or to the points possible */
export const leaveOut = (sheet: ScoreSheet, ids: string[]): ScoreSheet =>
  ({ ...sheet, ...Object.fromEntries(ids.filter((id) => sheet[id]).map((id) => [id, { ...sheet[id], share: 0, out: true as const }])) });

/** How many answers were left out of the score */
export const countLeftOut = (sheet: ScoreSheet): number => Object.values(sheet).filter((row) => row.out).length;

/** Ids of the written answers that are not marked yet */
export const notMarked = (sheet: ScoreSheet): string[] => Object.keys(sheet).filter((id) => sheet[id].share === null);

/** The percent for the test and for each skill, or null while an answer still waits to be marked */
export function scoreSheet(sheet: ScoreSheet): { scorePct: number; bySkill: Record<string, number> } | null {
  if (notMarked(sheet).length) return null;
  const got: Record<string, number> = {}, max: Record<string, number> = {};
  let g = 0, m = 0;
  for (const { skillId, points, share, out } of Object.values(sheet)) {
    if (out) continue;
    got[skillId] = (got[skillId] ?? 0) + share! * points;
    max[skillId] = (max[skillId] ?? 0) + points;
    g += share! * points; m += points;
  }
  return {
    scorePct: m ? Math.round((g / m) * 100) : 0,
    bySkill: Object.fromEntries(Object.keys(max).map((id) => [id, Math.round((got[id] / max[id]) * 100)])),
  };
}

/** 0.4 x CV match + 0.6 x assessment */
export function readiness(cv: number, assessment: number): number {
  return Math.round(0.4 * cv + 0.6 * assessment);
}

/** A skill with a score under this is a gap */
export const GAP_UNDER = 70;

/** The newest score for each skill, from a role's tests. A skill the newer test did not ask about keeps its older score. */
export function newestScores(results: { takenAt: Date | string; bySkill: Record<string, number> }[]): Record<string, number> {
  return Object.assign({}, ...results.toSorted((a, b) => +new Date(a.takenAt) - +new Date(b.takenAt)).map((r) => r.bySkill));
}

/**
 * The skills to work on, most urgent first. With the learner's own order (`order`, skill ids) the gaps follow it.
 * Without one, the biggest gaps in the most important skills come first, then the role's list order.
 * The order only changes this list: it never changes importance or any score.
 */
export function rankGaps(
  roleSkills: RoleSkill[],
  cvSkills: LearnerSkill[],
  bySkill: Record<string, number>,
  skillName: (id: string) => string,
  order?: string[],
): Gap[] {
  void skillName; // kept for callers; names are shown by the screens
  const have = new Set(cvSkills.map((s) => s.skillId));
  const own = order?.length ? new Map(order.map((id, i) => [id, i])) : null;
  const rows = roleSkills.map((r) => {
    const onCv = have.has(r.skillId);
    const tested = bySkill[r.skillId];
    const score = tested ?? (onCv ? 60 : 0);
    const rank = ((100 - score) / 100) * WEIGHT[r.importance];
    const evidence = tested !== undefined
      ? `${onCv ? "On CV" : "Not on CV"}; test score ${tested}%`
      : onCv ? "On CV, not tested" : "Not on CV";
    return {
      gap: {
        skillId: r.skillId, importance: r.importance, score, onCv, evidence,
        why: `${r.importance[0].toUpperCase()}${r.importance.slice(1)} skill for this role`,
        priority: "Later" as Gap["priority"],
      },
      rank, score, position: r.position, mine: own?.get(r.skillId) ?? Infinity,
    };
  }).filter((x) => x.score < GAP_UNDER).sort((a, b) => (own ? a.mine - b.mine || a.position - b.position : b.rank - a.rank || a.position - b.position));
  return rows.map((x, i) => ({ ...x.gap, priority: i < 2 ? "Start here" : i < 5 ? "Next" : "Later" }));
}

/** The numbers of the readiness report. The screen and the tool for AI apps both use this, so they always agree. */
export function readinessReport(roleSkills: RoleSkill[], confirmed: LearnerSkill[], baseline: { scorePct: number; bySkill: Record<string, number> }, skillName: (id: string) => string, order?: string[]) {
  const cv = cvMatch(roleSkills, confirmed);
  return { cv, assessment: baseline.scorePct, score: readiness(cv, baseline.scorePct), gaps: rankGaps(roleSkills, confirmed, baseline.bySkill, skillName, order) };
}
