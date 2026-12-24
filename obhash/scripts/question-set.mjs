// Turns a question file (data/questions/<role id>.json, 20 questions a form) into the 18 the app uses for a form.
// Used by seed-questions.mjs, check-question-sets.mjs and check-answer-keys.mjs. The size, the type of each place and
// the points come from the app's own plan, so a prepared form counts exactly like one AI wrote.
import { readFile, readdir } from "node:fs/promises";
import { FORM_SIZE, POINTS, slotType } from "../lib/assessment/plan.ts";

/**
 * A file has 2 multiple-choice questions for each of 8 skills, 3 short answers and 1 practical task. The app has room
 * for 14 multiple-choice questions, so the role's 2 least important skills keep one each: the one closest to normal
 * work (difficulty 2), or the first in the file when both are as close. No skill is left out, the core skills keep
 * everything, and the same file always gives the same form.
 */
export function pickForm(questions, skillIds, form) {
  const of = (type) => questions.filter((q) => q.form === form && q.type === type);
  const bySkill = skillIds.map((id) => of("mcq").filter((q) => q.skillId === id));
  for (let extra = of("mcq").length - places(form, "mcq"), i = bySkill.length - 1; extra > 0 && i >= 0; i--) {
    if (bySkill[i].length < 2) continue;
    bySkill[i] = [bySkill[i].toSorted((a, b) => Math.abs(a.difficulty - 2) - Math.abs(b.difficulty - 2))[0]];
    extra--;
  }
  // One question of each skill first, then the second ones, so AI's batches for form B also cover many skills each.
  const queue = {
    mcq: [0, 1].flatMap((n) => bySkill.flatMap((list) => list[n] ?? [])),
    short: of("short"), practical: of("practical"),
  };
  for (const type of Object.keys(queue)) {
    if (queue[type].length !== places(form, type)) throw new Error(`form ${form} needs ${places(form, type)} ${type} questions, found ${queue[type].length}`);
  }
  return Array.from({ length: FORM_SIZE[form] }, (_, position) => queue[slotType(form, position)].shift());
}

const places = (form, type) => Array.from({ length: FORM_SIZE[form] }, (_, p) => slotType(form, p)).filter((t) => t === type).length;

/** The database rows of a role's file. Options keep the file's order: saved answers are positions in this list. */
export function toRows({ roleId, questions }, skillIds) {
  const forms = questions.some((q) => q.form === "B") ? ["A", "B"] : ["A"];
  return forms.flatMap((form) => pickForm(questions, skillIds, form).map((q, position) => ({
    id: q.id, roleId, form, position, batch: 0, skillId: q.skillId, type: q.type, prompt: q.prompt,
    options: q.options ?? [], answerIndex: q.answerIndex ?? null,
    // The same shape as the scoring notes AI writes: the points a full answer makes, in one text
    rubric: q.checklist?.join("; ") ?? null, points: POINTS[q.type], difficulty: q.difficulty,
  })));
}

/** Every role with a question file, except those with a handwritten test of their own (data/tests, loaded by seed-tests.mjs) */
export async function readSets() {
  const names = async (dir) => (await readdir(dir)).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)).sort();
  const handwritten = await names("data/tests");
  const roles = new Map(JSON.parse(await readFile("data/onet-roles.json", "utf8")).roles.map((r) => [r.id, r]));
  const sets = await Promise.all((await names("data/questions")).filter((id) => !handwritten.includes(id)).map(async (id) => {
    const role = roles.get(id);
    if (!role) throw new Error(`${id}: this role is not in data/onet-roles.json`);
    try {
      const file = JSON.parse(await readFile(`data/questions/${id}.json`, "utf8"));
      if (file.roleId !== id) throw new Error("roleId does not match the file name");
      return { roleId: id, title: role.title, skills: role.skills, file, rows: toRows(file, role.skills.map((s) => s.id)) };
    } catch (e) {
      throw new Error(`${id}: ${e.message}`);
    }
  }));
  return { sets, handwritten, roles };
}
