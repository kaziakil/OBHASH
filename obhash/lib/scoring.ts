// Pure functions: the same code can run on the server in Stage 2.
import type {
  AssessmentAnswers, AssessmentResult, Gap, LearnerSkill, Question, RoleSkill,
} from "@/store/types";

/** Goes up when tests are scored in a new way. Scores from different versions must not be compared. */
export const SCORING_VERSION = 1;

const WEIGHT = { core: 3, important: 2, useful: 1 } as const;

/** Share of the role's skills found on the CV, weighted by importance, 0 to 100 */
export function cvMatch(roleSkills: RoleSkill[], cvSkills: LearnerSkill[]): number {
  const have = new Set(cvSkills.map((s) => s.skillId));
  const total = roleSkills.reduce((n, r) => n + WEIGHT[r.importance], 0);
  if (!total) return 0;
  const got = roleSkills.filter((r) => have.has(r.skillId)).reduce((n, r) => n + WEIGHT[r.importance], 0);
  return Math.round((got / total) * 100);
}

/** Open answers: demo rubric. Counts length and key ideas; Stage 2 uses LLM scoring against the stored rubric. */
function openScore(q: Question, answer: string | number | undefined): number {
  const text = String(answer ?? "").trim();
  if (!text) return 0;
  const words = text.split(/\s+/).length;
  const need = q.type === "practical" ? 25 : 14;
  return Math.min(1, words / need) * q.points;
}

export function scoreAssessment(
  form: "A" | "B",
  questions: Question[],
  answers: AssessmentAnswers,
  integrity: AssessmentResult["integrity"],
): AssessmentResult {
  const got: Record<string, number> = {};
  const max: Record<string, number> = {};
  for (const q of questions) {
    const a = answers[q.id];
    const pts = q.type === "mcq" ? (a === q.answerIndex ? q.points : 0) : openScore(q, a);
    got[q.skillId] = (got[q.skillId] ?? 0) + pts;
    max[q.skillId] = (max[q.skillId] ?? 0) + q.points;
  }
  const bySkill: Record<string, number> = {};
  let g = 0, m = 0;
  for (const id of Object.keys(max)) {
    bySkill[id] = Math.round((got[id] / max[id]) * 100);
    g += got[id]; m += max[id];
  }
  return { form, takenAt: new Date().toISOString(), answers, scorePct: m ? Math.round((g / m) * 100) : 0, bySkill, integrity };
}

/** 0.4 x CV match + 0.6 x assessment */
export function readiness(cv: number, assessment: number): number {
  return Math.round(0.4 * cv + 0.6 * assessment);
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
  }).filter((x) => x.score < 70).sort((a, b) => (own ? a.mine - b.mine || a.position - b.position : b.rank - a.rank || a.position - b.position));
  return rows.map((x, i) => ({ ...x.gap, priority: i < 2 ? "Start here" : i < 5 ? "Next" : "Later" }));
}
