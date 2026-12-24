// Used by both the server and the browser: how a role's test is built up, batch by batch.

/**
 * Questions on each form after each batch. The first batch is small so a learner can start within seconds;
 * the rest are written in the background, at most 5 per batch (the free models allow a few requests a minute).
 * Form A (baseline) is written first, then form B (re-assessment).
 */
export const BATCH_TOTALS = { A: [2, 6, 10, 14, 18], B: [5, 10, 15, 18] } as const;
export type Form = keyof typeof BATCH_TOTALS;
export const FORM_SIZE = { A: 18, B: 18 } as const;
export const DURATION_MINUTES = 20;
/** Once this much time or less is left, the learner can add the same amount again, as often as they need (WCAG 2.2.1) */
export const EXTEND_MINUTES = 5;

/** The server's refusal of form B when no baseline is saved. The re-assessment page looks for this exact text. */
export const NO_BASELINE = "Take the baseline test first.";

/** The server's refusal of form B when the baseline can't be compared with it. The re-assessment page looks for this exact text. */
export const OLD_BASELINE = "Your baseline was scored in an older way, and its questions have changed since. Take the baseline again, so that your two tests can be compared.";

export type PrepStatus = "generating" | "ready" | "failed";

/** The batch to write next, given how many questions each form already has, or null when both forms are full */
export function nextBatch(have: Record<Form, number>): { form: Form; batch: number; from: number; to: number } | null {
  for (const form of ["A", "B"] as const) {
    const totals = BATCH_TOTALS[form];
    const i = totals.findIndex((t) => t > have[form]);
    if (i !== -1) return { form, batch: form === "A" ? i : BATCH_TOTALS.A.length + i, from: have[form], to: totals[i] };
  }
  return null;
}

/** Question type for a slot on a form: mostly multiple choice, a short answer every sixth, a practical task last */
export function slotType(form: Form, position: number): "mcq" | "short" | "practical" {
  if (position === FORM_SIZE[form] - 1) return "practical";
  return position % 6 === 4 ? "short" : "mcq";
}

export const POINTS = { mcq: 1, short: 2, practical: 4 } as const;

/** 1 = basic, 2 = normal work, 3 = needs judgement (docs/content/question-writing.md) */
export type Difficulty = 1 | 2 | 3;

/** What a question tests and how it is asked. `difficulty` is empty for questions saved before it was recorded. */
export type Slot = { skillId: string; type: "mcq" | "short" | "practical"; difficulty?: Difficulty | null };

/** The difficulty of a question that has nothing to copy it from: about the same mix as the prepared tests, starting with a basic one */
export function slotDifficulty(type: Slot["type"], position: number): Difficulty {
  if (type !== "mcq") return type === "practical" ? 3 : 2;
  return ([1, 2, 3, 2, 2, 2] as const)[position % 6];
}

/**
 * What form A has and form B still lacks, in form A's order. Going by what is missing, not by position, keeps both forms
 * equal when a batch drops a bad question. Questions of the same difficulty are paired first; what is left is paired by
 * skill and type alone, because older questions have no difficulty.
 */
export function missingInB(a: Slot[], b: Slot[]): Slot[] {
  const same = (x: Slot, y: Slot) => x.skillId === y.skillId && x.type === y.type;
  const pair = (from: Slot[], left: Slot[], match: (x: Slot, y: Slot) => boolean) => from.filter((s) => {
    const i = left.findIndex((o) => match(s, o));
    if (i !== -1) left.splice(i, 1);
    return i === -1;
  });
  const left = [...b];
  return pair(pair(a, left, (x, y) => same(x, y) && (x.difficulty ?? 0) === (y.difficulty ?? 0)), left, same);
}

/** Questions loaded from a file have ids that start with the role; AI-written ones have random ids */
export const isLoaded = (roleId: string, questionId: string): boolean => questionId.startsWith(`${roleId}-`);
