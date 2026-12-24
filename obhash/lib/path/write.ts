import "server-only";
import { generateText } from "ai";
import { answeredBy } from "@/lib/assessment/generate";
import { NEMOTRON, pickModel } from "@/lib/ai/rate-limit";
import { logAiRequest } from "@/lib/ai/request-log";
import { Prisma } from "@/lib/generated/prisma/client";
import { db } from "@/lib/prisma";
import { mayTeach } from "@/lib/path/allowed";
import { readLessonSet } from "@/lib/path/lesson-set";

// Writes the lessons for a skill with AI, once, for every learner who needs that skill. Like lib/assessment/generate.ts:
// one server holds a short lease on the LessonPrep row. If it dies, the lease runs out and the next visit takes over.

// Only Nemotron, as in lib/coach/reply.ts. Flint thinks until its time or tokens run out and returned no lesson in any
// QA try, and each of those counted as a failure. A busy Nemotron is tried again while the learner's page is open.
const MODELS = [NEMOTRON] as const;
// Waiting for a model and writing together stay below the 60 seconds a function may run, and below the lease.
const SLOT_WAIT_MS = 10_000;
const CALL_MS = 40_000;
const LEASE_MS = 65_000;
const MAX_FAILURES = 3;
const RETRY_FAILED_MS = 10 * 60_000;
/** Skills written at the same time for one path. The free models are shared by the whole app. */
const AT_ONCE = 2;
/** No new skill is started later than this in a run; the next visit to the path carries on */
const START_UNTIL_MS = 8_000;

const SYSTEM = `You write short self-study lessons for job seekers, many of them beginners aiming for an entry-level job.
Plain English, short sentences, no hype. Teach things that stay true: no version numbers, prices, statistics or claims about who uses what.
Every lesson must be complete on its own. The body explains the idea. The example works through one small case step by step, with made-up values and the result. The mistake is one that beginners make, and how to avoid it.
Check every calculation, formula and piece of code. Leave out anything you are not sure of.
Learners aiming for many different jobs share these lessons. Teach the typical way the skill is used at work, and never say which job the reader has. Use a different kind of workplace, such as a shop, a hotel, a delivery company or an office, in each example and in the task.
The practice task must be possible with only paper or a free tool, using data or a situation written out in full in the task.
The learner sees only your text. Never mention a space, box or form to write in, an attachment, a picture, or a table that is not written out. Say 'Write your reply on paper or in a document' instead.
Never include links or web addresses, never name a country, a real company or a real person, and never promise a job or a result.
Never repeat a title. In text, quote with single quotes ('like this'), never double quotes, so the JSON stays valid.
Put each paragraph in its own list item. Put every piece of code, formula or symbol inside backticks, also in the middle of a sentence.
Reply with JSON only, no other text:
{"lessons":[{"title":"...","why":"one or two sentences: why this matters at work","body":["paragraph","..."],"example":["paragraph","..."],"mistake":"...","minutes":10},{"title":"...","why":"...","body":["..."],"example":["..."],"mistake":"...","minutes":10}],
"practice":{"title":"...","why":"...","task":["paragraph","..."],"minutes":20,"checklist":["what a good answer has","...","..."],
"steps":{"question":"one question that gets the learner thinking about the task, without giving anything away","hint":"a hint that points to the method, not the answer","explain":"a worked explanation of how to do the task"}}}`;

/** After this many failures the quick checks of a skill rest, and its lessons stop saying that a check is coming */
export const MAX_QUIZ_FAILURES = 3;

export type PrepState = "ready" | "writing" | "failed" | "none";

/** Where lesson writing stands for each skill. "none": nothing written, nobody writing. */
export async function prepStates(skillIds: string[]): Promise<Map<string, { state: PrepState; leased: boolean; retryable: boolean; checksComing: boolean }>> {
  const [preps, written] = await Promise.all([
    db().lessonPrep.findMany({ where: { skillId: { in: skillIds } } }),
    db().lesson.groupBy({ by: ["skillId"], where: { skillId: { in: skillIds }, status: { not: "retired" } } }),
  ]);
  const has = new Set(written.map((w) => w.skillId));
  const now = Date.now();
  return new Map(skillIds.map((id) => {
    const p = preps.find((x) => x.skillId === id);
    const leased = !!p?.leaseUntil && p.leaseUntil.getTime() > now;
    // While a failed skill is tried again it still counts as failed, so the re-assessment doesn't lock again.
    const failed = !!p && (p.status === "failed" || p.failures >= MAX_FAILURES);
    const state: PrepState = has.has(id) || p?.status === "ready" ? "ready" : failed ? "failed" : p ? "writing" : "none";
    return [id, { state, leased, retryable: failed && !leased && (p.status !== "failed" || p.updatedAt.getTime() < now - RETRY_FAILED_MS), checksComing: p?.status === "ready" && p.quizFailures < MAX_QUIZ_FAILURES }];
  }));
}

const lock = (tx: Prisma.TransactionClient, skillId: string) => tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"lessons:" + skillId}))`;
const written = (tx: Prisma.TransactionClient, skillId: string) => tx.lesson.count({ where: { skillId, status: { not: "retired" } } });

/** Takes the skill's writing lease. After 3 failures a skill rests, then gets one try at a time. False when it is written, resting, or someone else is writing */
async function claim(skillId: string): Promise<boolean> {
  return db().$transaction(async (tx) => {
    await lock(tx, skillId);
    if (await written(tx, skillId)) return false;
    const prep = await tx.lessonPrep.findUnique({ where: { skillId } });
    const retry = prep?.status === "failed" && prep.updatedAt.getTime() < Date.now() - RETRY_FAILED_MS;
    if (prep && !retry && (prep.status !== "generating" || (prep.leaseUntil && prep.leaseUntil.getTime() > Date.now()))) return false;
    const leaseUntil = new Date(Date.now() + LEASE_MS);
    await tx.lessonPrep.upsert({ where: { skillId }, create: { skillId, status: "generating", leaseUntil }, update: { status: "generating", leaseUntil } });
    return true;
  });
}

/** AI slots left for learners who wait for a score: every baseline starts lessons for several skills at once */
const KEEP_FREE = 1;
type Outcome = "saved" | "busy" | "unusable";

async function writeSet(skill: { id: string; name: string; aliases: string[] }): Promise<Outcome> {
  const model = await pickModel(MODELS, SLOT_WAIT_MS, KEEP_FREE);
  if (!model) return "busy";
  // The skill's name only: no learner data and no role, because every learner shares these lessons.
  const prompt = `Skill: ${skill.name}${skill.aliases.length ? `\nAlso called: ${skill.aliases.slice(0, 6).join("; ")}` : ""}
Write 2 lessons and 1 practice task that teach this skill to a beginner. Lesson 1: the basics someone needs first. Lesson 2: the next step, used in everyday work. The practice task uses both.
If the skill is about dealing with people or with their requests, customers count as much as coworkers: the example of lesson 1 is a worker with a customer from outside the company, the example of lesson 2 is with a coworker, and the practice task is with a customer again. Say in the body that both happen. For any other skill, choose the examples freely.
Each lesson: a body of 4 to 7 paragraphs, 200 to 350 words, then the example and the mistake. Checklist: 3 to 5 items.`;
  const call = { feature: "lesson_writing", requestedModel: model, startedAt: Date.now() } as const;
  const { text, usage, finishReason, response, providerMetadata } = await generateText({
    model, system: SYSTEM, prompt, reasoning: "none", temperature: 0.4, maxOutputTokens: 4000, maxRetries: 0,
    abortSignal: AbortSignal.timeout(CALL_MS),
  }).catch((error: unknown) => {
    logAiRequest({ ...call, status: "error", error });
    throw error;
  });
  const set = readLessonSet(text, skill.name);
  logAiRequest({ ...call, status: "problem" in set ? "unusable" : "ok", usage, finishReason, usedModel: answeredBy(response.modelId, providerMetadata) });
  if ("problem" in set) { console.warn("[lessons] unusable:", skill.id, set.problem, finishReason); return "unusable"; }
  await db().$transaction(async (tx) => {
    // A writer that lost its lease may finish second: the first set stays.
    await lock(tx, skill.id);
    if (await written(tx, skill.id)) return;
    await tx.lesson.createMany({ data: set.lessons.map(({ coachSteps, ...l }, position) => ({ ...l, skillId: skill.id, position, coachSteps: coachSteps ? (coachSteps as unknown as Prisma.InputJsonArray) : Prisma.DbNull })) });
    await tx.lessonPrep.update({ where: { skillId: skill.id }, data: { status: "ready", leaseUntil: null, failures: 0 } });
  });
  return "saved";
}

/** Writes one skill's lessons, if nobody else is and AI may teach it */
async function prepareSkill(skillId: string): Promise<void> {
  const skill = await db().skill.findUnique({ where: { id: skillId }, select: { id: true, name: true, aliases: true, kind: true, industry: true } });
  if (!skill || !mayTeach(skill) || !(await claim(skillId))) return;
  let outcome: Outcome = "unusable";
  try {
    outcome = await writeSet(skill);
  } catch (e) {
    const err = e as { name?: string; statusCode?: number; code?: string };
    if (err.statusCode === 429) outcome = "busy";
    console.error("[lessons] writing failed:", err.name, err.statusCode ?? err.code ?? "");
  }
  if (outcome === "saved") return;
  // No free model, or one over its limit, is not the skill's fault, so it does not count as a failure.
  const prep = await db().lessonPrep.update({ where: { skillId }, data: { leaseUntil: null, ...(outcome === "unusable" && { failures: { increment: 1 } }) } });
  if (prep.failures >= MAX_FAILURES) await db().lessonPrep.update({ where: { skillId }, data: { status: "failed" } });
}

/** Writes the missing lessons among these skills, in order, a few at a time. Never throws: run it after the response. */
export async function prepareLessons(skillIds: string[]): Promise<void> {
  const started = Date.now();
  try {
    const states = await prepStates(skillIds);
    const all = [...states.values()];
    const todo = skillIds.filter((id) => {
      const s = states.get(id)!;
      return !s.leased && (s.state === "none" || s.state === "writing" || s.retryable);
    });
    const worker = async () => {
      while (todo.length && Date.now() - started < START_UNTIL_MS) await prepareSkill(todo.shift()!);
    };
    await Promise.all(Array.from({ length: Math.max(0, AT_ONCE - all.filter((s) => s.leased).length) }, worker));
  } catch (e) {
    console.error("[lessons]", (e as Error).name, (e as { code?: string }).code ?? "");
  }
}
