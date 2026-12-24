import "server-only";
import { randomInt } from "node:crypto";
import { generateText } from "ai";
import { logAiError } from "@/lib/ai/log";
import { NEMOTRON, pickModel } from "@/lib/ai/rate-limit";
import { logAiRequest } from "@/lib/ai/request-log";
import { answeredBy } from "@/lib/assessment/generate";
import type { InterviewQuestion } from "@/lib/generated/prisma/client";
import { JUNIOR_DATA_ANALYST } from "@/lib/interview/junior-data-analyst";
import { readObject } from "@/lib/interview/score";
import { INTERVIEW_LENGTH, POINTS_EACH } from "@/lib/interview/shared";
import { db } from "@/lib/prisma";

// Writes a role's interview questions once, with AI, and shares them with every learner. The prompt holds only the
// role, never anything about a learner. A role is ready when it has 10 rows: a set is saved whole or not at all.

// Only Nemotron: Flint thinks first and used up the whole 50 seconds without writing a question, so there was no second try.
const MODELS = [NEMOTRON] as const;
const SLOT_WAIT_MS = 10_000;
/** For all tries together. Below the route's maxDuration, with time left to save */
const WRITE_LIMIT_MS = 50_000;
/** A second try only starts with this much time left. One try takes about 10 seconds. */
const RETRY_NEEDS_MS = 25_000;

const KINDS = { experience: 3, situation: 4, skill: 3 } as const;
type Kind = keyof typeof KINDS;
const SET_SIZE = 10;

export type NewQuestion = { kind: Kind; prompt: string; checklist: string[] };

const HAND_WRITTEN: Record<string, NewQuestion[]> = { "junior-data-analyst": JUNIOR_DATA_ANALYST };

const SYSTEM = `You write practice job interview questions for people aiming for an entry-level job. Many are beginners.
Rules:
- Plain English, one or two short sentences for each question, about real work in this exact job.
- experience: "Tell me about a time you had to ...". It must also be possible to answer from study, volunteering or daily life.
- situation: a small realistic problem in this job, ending with "What do you do?" or similar.
- skill: ask them to explain one named skill or idea from this job to someone new to it.
- The person answering does this job themselves. A point about telling someone names a colleague or a manager, never this same job title.
- Never ask for private details of a patient, customer or other person.
- Never ask about age, family, health, religion, nationality, politics or pay.
- Each question has exactly 4 different checklist points. A point is something a good written answer says, that a reader can see in the text. Start each with a verb, such as "Says what the result was" or "Names one safety check". Under 15 words. Never "is clear" or "sounds confident".
- Inside any text, quote speech with single quotes, never double quotes, so the JSON stays valid.
Reply with JSON only: {"experience":[{"prompt":"...","checklist":["...","...","...","..."]}],"situation":[...],"skill":[...]}`;

const same = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const tidy = (v: unknown) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "");
const allDifferent = (list: string[]) => new Set(list.map(same)).size === list.length;

/** The model's set, or null unless it is 10 different questions with 4 different points each */
function readSet(text: string): NewQuestion[] | null {
  const raw = readObject(text);
  if (!raw) return null;
  const set = (Object.keys(KINDS) as Kind[]).flatMap((kind) => {
    const list = Array.isArray(raw[kind]) ? (raw[kind] as unknown[]) : [];
    return list.slice(0, KINDS[kind]).map((q) => {
      const o = (q && typeof q === "object" ? q : {}) as { prompt?: unknown; checklist?: unknown };
      return { kind, prompt: tidy(o.prompt), checklist: Array.isArray(o.checklist) ? o.checklist.map(tidy) : [] };
    });
  });
  const good = set.length === SET_SIZE && allDifferent(set.map((q) => q.prompt)) && set.every((q) =>
    q.prompt.length >= 15 && q.prompt.length <= 400 && !/https?:|[<>{}]/.test(q.prompt) &&
    q.checklist.length === POINTS_EACH && allDifferent(q.checklist) && q.checklist.every((p) => p.length >= 5 && p.length <= 160));
  return good ? set : null;
}

/** Asks the AI for a whole set, and once more when its reply can't be used. Null when that fails or no model is free. */
async function writeSet(roleId: string): Promise<NewQuestion[] | null> {
  const role = await db().role.findUnique({
    where: { id: roleId }, select: { title: true, tasks: true, skills: { select: { label: true }, orderBy: { position: "asc" }, take: 8 } },
  });
  if (!role) return null;
  const deadline = Date.now() + WRITE_LIMIT_MS;
  return (await tryToWrite(role, deadline)) ?? (deadline - Date.now() > RETRY_NEEDS_MS ? tryToWrite(role, deadline) : null);
}

async function tryToWrite(role: { title: string; tasks: string[]; skills: { label: string }[] }, deadline: number): Promise<NewQuestion[] | null> {
  const model = await pickModel(MODELS, SLOT_WAIT_MS);
  if (!model) return null;
  const call = { feature: "interview_writing", requestedModel: model, startedAt: Date.now() } as const;
  try {
    // Plain text, not the SDK's structured output: the free models often return nothing in that mode.
    const { text, usage, finishReason, response, providerMetadata } = await generateText({
      model, system: SYSTEM,
      prompt: `Job: ${role.title}
Daily tasks: ${role.tasks.slice(0, 8).join("; ") || "not listed"}
Skills: ${role.skills.map((s) => s.label).join("; ") || "not listed"}
Write 3 experience, 4 situation and 3 skill questions. Each one is about a different task or skill.`,
      reasoning: "none", temperature: 0.7, maxOutputTokens: 3_000, maxRetries: 0, abortSignal: AbortSignal.timeout(Math.max(1_000, deadline - Date.now())),
    });
    const set = readSet(text);
    logAiRequest({ ...call, status: set ? "ok" : "unusable", usage, finishReason, usedModel: answeredBy(response.modelId, providerMetadata) });
    return set;
  } catch (error) {
    logAiError("[interview] writing", error);
    logAiRequest({ ...call, status: "error", error });
    return null;
  }
}

const saved = (roleId: string) => db().interviewQuestion.findMany({ where: { roleId }, orderBy: { position: "asc" } });

/** The role's questions, written first if there are none yet. Null when they could not be written now. */
export async function questionsFor(roleId: string): Promise<InterviewQuestion[] | null> {
  const have = await saved(roleId);
  if (have.length >= SET_SIZE) return have;
  const set = HAND_WRITTEN[roleId] ?? await writeSet(roleId);
  if (!set) return null;
  await db().$transaction(async (tx) => {
    // Two learners can start the same new role at once: the first complete set wins.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"interview:" + roleId}))`;
    if (await tx.interviewQuestion.count({ where: { roleId } })) return;
    await tx.interviewQuestion.createMany({ data: set.map((q, position) => ({ ...q, roleId, position })) });
  });
  return saved(roleId);
}

/** Two situations, then experience and skill questions, new ones first. Asked in the order experience, situation, skill. */
export function pickQuestions(all: InterviewQuestion[], used: ReadonlySet<string>): InterviewQuestion[] {
  // A random order, with the questions this learner has not had yet in front
  const pool = all.map((q) => ({ q, key: (used.has(q.id) ? 1_000 : 0) + randomInt(1_000) })).sort((a, b) => a.key - b.key).map((x) => x.q);
  const first = (kind: Kind, n: number) => pool.filter((q) => q.kind === kind).slice(0, n);
  const chosen = new Set([...first("situation", 2), ...first("experience", 1), ...first("skill", 1)]);
  for (const q of pool) if (chosen.size < INTERVIEW_LENGTH && q.kind !== "situation") chosen.add(q);
  const order = Object.keys(KINDS);
  return [...chosen].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
}
