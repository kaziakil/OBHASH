import "server-only";
import { generateText } from "ai";
import { db } from "@/lib/prisma";
import { FLINT, NEMOTRON, pickModel } from "@/lib/ai/rate-limit";
import { logAiRequest } from "@/lib/ai/request-log";
import { IMPORTANCE_WEIGHT, OTHER_ROLE_ID } from "@/lib/roles/shared";
import { POINTS, isLoaded, missingInB, nextBatch, slotType, type Form, type PrepStatus, type Slot } from "@/lib/assessment/plan";
import type { Importance } from "@/store/types";

// Writes a role's test with AI, a batch at a time, and saves it for every learner aiming for that role.
// Only one server writes for a role at once: it holds a short lease on the AssessmentPrep row. If that server dies,
// the lease runs out and the next request for the role (a learner's page checking for new questions) takes over.

const MODELS = [NEMOTRON, FLINT] as const;
const LEASE_MS = 75_000;
const SLOT_WAIT_MS = 20_000;
const MAX_FAILURES = 5;
const RETRY_FAILED_MS = 10 * 60_000;

// Each question gets a random workplace and angle, so the model can't fall back on the same stock question every time.
const SETTINGS = ["a small online shop", "a hospital", "a school", "a bank branch", "a delivery company", "a mobile phone company",
  "a garment factory", "a travel agency", "a restaurant chain", "a government office", "a software startup", "a news website",
  "a pharmacy", "a hotel", "a charity", "a university", "a farm supply store", "a ride-sharing app", "an electronics store", "a gym"];
const ANGLES = ["spotting a mistake", "choosing the best next step", "explaining something to a beginner", "comparing two options",
  "handling an unexpected problem", "checking work for quality", "planning a small task", "reading and using given information"];

/** Random picks without repeats inside one batch */
function draw<T>(list: readonly T[], n: number): T[] {
  const pool = [...list].sort(() => Math.random() - 0.5);
  return Array.from({ length: n }, (_, i) => pool[i % pool.length]);
}

/** One question as the model writes it, after readJson has filled any missing fields */
type ModelQuestion = { skill: string; prompt: string; options: string[]; answerIndex: number; rubric: string };

const SYSTEM = `You write questions for a timed skills test for job seekers, many of them beginners aiming for an entry-level job.
Rules: each question tests one named skill at entry level, in plain English. No trick questions, no trivia about versions or dates.
Multiple choice: 4 options of similar length, exactly one clearly correct, no "all of the above". Short answer: answerable in 2-4 sentences.
Practical: a small realistic task done in writing (a query, a plan, a short draft), answerable in about 10 minutes.
Never repeat or closely reword a question from the "already used" list.
Inside any text (prompts, options, rubrics), quote speech with single quotes ('like this'), never double quotes, so the JSON stays valid.`;

type Prep = { status: PrepStatus; questions: Record<Form, number> };

/** Where a role's test stands, without writing anything */
export async function prepState(roleId: string): Promise<Prep & { leaseFree: boolean; retryable: boolean }> {
  const [prep, counts] = await Promise.all([
    db().assessmentPrep.findUnique({ where: { roleId } }),
    db().assessmentQuestion.groupBy({ by: ["form"], where: { roleId }, _count: true }),
  ]);
  const questions = { A: 0, B: 0 } as Record<Form, number>;
  for (const c of counts) questions[c.form as Form] = c._count;
  const status: PrepStatus = (prep?.status as PrepStatus) ?? (nextBatch(questions) ? "generating" : "ready");
  return {
    status, questions,
    leaseFree: !prep?.leaseUntil || prep.leaseUntil.getTime() < Date.now(),
    retryable: status === "failed" && !!prep && prep.updatedAt.getTime() < Date.now() - RETRY_FAILED_MS,
  };
}

/** Takes the role's writing lease, or returns false when it is done, failed, or someone else is writing */
async function claim(roleId: string): Promise<boolean> {
  return db().$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"assessment:" + roleId}))`;
    const prep = await tx.assessmentPrep.findUnique({ where: { roleId } });
    // A failed role is tried again once it has rested, in case the models were only down for a while.
    const retry = prep?.status === "failed" && prep.updatedAt.getTime() < Date.now() - RETRY_FAILED_MS;
    if (prep && !retry && (prep.status !== "generating" || (prep.leaseUntil && prep.leaseUntil.getTime() > Date.now()))) return false;
    const leaseUntil = new Date(Date.now() + LEASE_MS);
    await tx.assessmentPrep.upsert({ where: { roleId }, create: { roleId, status: "generating", leaseUntil }, update: { status: "generating", leaseUntil, ...(retry && { failures: 0 }) } });
    return true;
  });
}

/** The role's skills to test, most important first. Core skills get two turns in the rotation. */
async function roleForPrompt(roleId: string) {
  const role = await db().role.findUnique({ where: { id: roleId }, include: { skills: { orderBy: { position: "asc" } } } });
  if (!role) return null;
  const skills = role.skills.slice(0, 8).map((s) => ({ id: s.skillId, label: s.label, importance: s.importance as Importance }));
  const rotation = [...skills].sort((a, b) => IMPORTANCE_WEIGHT[b.importance] - IMPORTANCE_WEIGHT[a.importance])
    .flatMap((s) => (s.importance === "core" ? [s, s] : [s]));
  return { title: role.title, tasks: role.tasks.slice(0, 6), skills, rotation };
}

/**
 * JSON.parse that also accepts the model's habit of opening the options list twice and closing it once
 * ("options":[["a","b","c","d"],"answerIndex":1), which is not valid JSON.
 */
function parseLoose(text: string): unknown {
  try { return JSON.parse(text); } catch {
    return JSON.parse(text.replace(/("options"\s*:\s*)\[\s*\[/g, "$1[").replace(/\]\s*\](\s*,\s*"answerIndex")/g, "]$1"));
  }
}

/** The model's JSON, even when wrapped in a code fence or followed by chatter. Fields are checked one by one later. */
function readJson(text: string): { questions: ModelQuestion[] } | null {
  const start = text.indexOf("{"), end = text.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  let list: unknown[];
  try {
    const raw = parseLoose(text.slice(start, end + 1)) as { questions?: unknown };
    list = Array.isArray(raw.questions) ? raw.questions : [];
  } catch {
    // One bad question (often an unescaped " in quoted speech) breaks the whole reply: keep the questions that parse.
    list = salvage(text);
    if (!list.length) return null;
  }
  return {
    questions: list.map((q) => {
      const o = (q && typeof q === "object" ? q : {}) as Record<string, unknown>;
      return {
        skill: typeof o.skill === "string" ? o.skill : "",
        prompt: typeof o.prompt === "string" ? o.prompt : "",
        options: Array.isArray(o.options) ? o.options.flat().map(String) : [], // flat: sometimes a list inside a list
        answerIndex: Number(o.answerIndex ?? -1),
        rubric: Array.isArray(o.rubric) ? o.rubric.join("; ") : typeof o.rubric === "string" ? o.rubric : "",
      };
    }),
  };
}

/** Each question object that parses on its own, from a reply whose JSON as a whole is broken */
function salvage(text: string): unknown[] {
  const starts = [...text.matchAll(/\{\s*"skill"\s*:/g)].map((m) => m.index!);
  return starts.flatMap((from, k) => {
    const limit = starts[k + 1] ?? text.length;
    // Try each closing brace before the next question, shortest first.
    for (let to = text.indexOf("}", from); to !== -1 && to < limit; to = text.indexOf("}", to + 1)) {
      try { return [parseLoose(text.slice(from, to + 1))]; } catch { /* try a longer slice */ }
    }
    return [];
  });
}

/** Puts the options in a random order, so the right answer is not always in the same place */
function shuffle(options: string[], answerIndex: number) {
  const order = options.map((_, i) => i).sort(() => Math.random() - 0.5);
  return { options: order.map((i) => options[i]), answerIndex: order.indexOf(answerIndex) };
}

/** The model that answered. After a gateway fallback the SDK can still report the one we asked for; the gateway's own list is right. */
export function answeredBy(reported: string | undefined, metadata: unknown): string | undefined {
  const tried = (metadata as { gateway?: { routing?: { modelAttempts?: unknown } } } | undefined)?.gateway?.routing?.modelAttempts;
  if (!Array.isArray(tried) || tried.length < 2) return reported;
  return (tried as ({ success?: boolean; canonicalSlug?: string } | null)[]).find((t) => t?.success)?.canonicalSlug ?? reported;
}

/** Writes and saves one batch. Returns false when the model's answer could not be used. */
async function writeBatch(roleId: string, have: Record<Form, number>): Promise<boolean> {
  const next = nextBatch(have);
  if (!next) return true;
  const role = await roleForPrompt(roleId);
  if (!role || !role.rotation.length) throw new Error("no-skills");

  const used = await db().assessmentQuestion.findMany({ where: { roleId }, select: { id: true, form: true, skillId: true, type: true, prompt: true }, orderBy: { position: "asc" } });
  // Form B uses the same rotation as A, so both forms cover the same skills in the same amounts.
  // A form A loaded from a file has its own mix, so there form B gets what it still lacks compared with that form.
  const on = (form: Form) => used.filter((q) => q.form === form) as (Slot & { id: string })[];
  const missing = next.form === "B" && on("A").every((q) => isLoaded(roleId, q.id)) ? missingInB(on("A"), on("B")) : null;
  const slots = Array.from({ length: next.to - next.from }, (_, k) => {
    const position = next.from + k;
    const want = missing?.[k];
    if (want) return { position, skill: role.skills.find((s) => s.id === want.skillId) ?? { id: want.skillId, label: want.skillId }, type: want.type };
    const skill = role.rotation[position % role.rotation.length];
    return { position, skill, type: slotType(next.form, position) };
  });
  const settings = draw(SETTINGS, slots.length), angles = draw(ANGLES, slots.length);

  const model = await pickModel(MODELS, SLOT_WAIT_MS);
  if (!model) { console.warn("[assessment] no free model slot"); return false; }
  const typeName = {
    mcq: "multiple choice (4 options, answerIndex set, rubric empty)",
    short: "short answer: an open question answered in 2-4 sentences (options empty, answerIndex -1, rubric = what a full answer must say)",
    practical: "practical task: ask them to produce something in writing, e.g. write a query, a function, a plan or a short draft, never a recall question (options empty, answerIndex -1, rubric = what a full answer must contain)",
  };
  const prompt = `Role: ${role.title}
Daily tasks: ${role.tasks.join("; ") || "not listed"}
Write exactly ${slots.length} questions, in this order:
${slots.map((s, i) => `${i + 1}. Skill "${s.skill.label}" - ${typeName[s.type]}. Set it in ${settings[i]}; focus on ${angles[i]}.`).join("\n")}
Each question must test only its own skill (a "Git" question is about Git, not SQL). Set "skill" to that skill's name exactly as written above.
Each question must test a different sub-topic or situation from every question in the "already used" list${next.form === "B" ? " (this is a second, parallel test: same skills and difficulty, new situations)" : ""}.
Already used (do not repeat):
${used.map((u) => `- ${u.prompt.slice(0, 140)}`).join("\n") || "- none"}`;

  // Plain text, not the SDK's structured output: the free models often return nothing in that mode.
  const call = { feature: "question_writing", requestedModel: model, startedAt: Date.now() } as const;
  const { text, usage, finishReason, response, providerMetadata } = await generateText({
    model,
    system: `${SYSTEM}\nReply with JSON only, no other text: {"questions":[{"skill":"...","prompt":"...","options":["...","...","...","..."],"answerIndex":0,"rubric":""}]}`,
    prompt,
    reasoning: "none",
    // Same role, same skills, many batches: without some randomness the model writes the same questions again.
    temperature: 0.9,
    maxOutputTokens: 400 * slots.length + 300,
    ...(model === NEMOTRON ? { providerOptions: { gateway: { models: [FLINT] } } } : {}),
  }).catch((error: unknown) => {
    logAiRequest({ ...call, status: "error", error, text: { input: prompt, output: "" } });
    throw error;
  });
  const output = readJson(text);

  // Models don't always keep the order asked for, so each answer goes to the open slot for the skill it names,
  // and only falls back to its place in the list when the name doesn't match.
  const open = new Set(slots.map((_, i) => i));
  const norm = (v: string) => v.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const answers = (output?.questions ?? []).slice(0, slots.length).map((q, i) => {
    const want = norm(q.skill);
    let at = [...open].find((k) => want && norm(slots[k].skill.label) === want && slots[k].type === slots[i]?.type)
      ?? [...open].find((k) => want && norm(slots[k].skill.label) === want);
    if (at === undefined && open.has(i) && (!want || !slots.some((sl) => norm(sl.skill.label) === want))) at = i;
    if (at !== undefined) open.delete(at);
    return { q, slot: at === undefined ? null : slots[at] };
  }).filter((a) => a.slot).sort((a, b) => a.slot!.position - b.slot!.position);

  const seen = new Set(used.map((u) => u.prompt.trim().toLowerCase()));
  type Row = { roleId: string; form: string; position: number; batch: number; skillId: string; type: string; prompt: string; points: number; options: string[]; answerIndex: number | null; rubric: string | null };
  const rows = answers.flatMap(({ q, slot: s }): Row[] => {
    const slot = s!;
    const text = q?.prompt?.trim().slice(0, 1200);
    if (!q || !text || text.length < 10 || seen.has(text.toLowerCase())) return [];
    seen.add(text.toLowerCase());
    const base = { roleId, form: next.form, position: slot.position, batch: next.batch, skillId: slot.skill.id, type: slot.type, prompt: text, points: POINTS[slot.type] };
    if (slot.type === "mcq") {
      const options = (q.options ?? []).map((o) => o.trim().slice(0, 400)).filter(Boolean);
      if (options.length !== 4 || new Set(options.map((o) => o.toLowerCase())).size !== 4) return [];
      if (!Number.isInteger(q.answerIndex) || q.answerIndex < 0 || q.answerIndex > 3) return [];
      return [{ ...base, ...shuffle(options, q.answerIndex), rubric: null }];
    }
    const rubric = q.rubric?.trim().slice(0, 1000);
    return rubric ? [{ ...base, options: [], answerIndex: null, rubric }] : [];
  });
  // Positions must have no gaps: renumber what was usable. A dropped question (a repeat, a bad option list) is made up
  // by the next batch, which starts where this one ends.
  const kept = rows.map((r, i) => ({ ...r, position: next.from + i }));
  logAiRequest({
    ...call, status: kept.length ? "ok" : "unusable", usage, finishReason,
    usedModel: answeredBy(response.modelId, providerMetadata), text: { input: prompt, output: text },
  });
  // The answer itself stays out of the server log: it can hold answer keys.
  if (!kept.length) { console.warn("[assessment] unusable answer:", model, finishReason, `${text.length} characters`); return false; }
  await db().assessmentQuestion.createMany({ data: kept, skipDuplicates: true });
  return true;
}

/**
 * Writes batches for the role until both forms are full, `maxBatches` is reached, or `budgetMs` runs out.
 * Does nothing when another server is already writing for this role. Returns whether this call did the writing.
 */
export async function generate(roleId: string, { maxBatches = Infinity, budgetMs = 45_000 } = {}): Promise<boolean> {
  if (roleId === OTHER_ROLE_ID) return false;
  if (!(await claim(roleId))) return false;
  const end = Date.now() + budgetMs;
  try {
    for (let n = 0; n < maxBatches && Date.now() < end; n++) {
      const { questions } = await prepState(roleId);
      if (!nextBatch(questions)) {
        await db().assessmentPrep.update({ where: { roleId }, data: { status: "ready", leaseUntil: null, failures: 0 } });
        return true;
      }
      let ok = false;
      try {
        ok = await writeBatch(roleId, questions);
      } catch (e) {
        if ((e as Error).message === "no-skills") {
          await db().assessmentPrep.update({ where: { roleId }, data: { status: "failed", leaseUntil: null } });
          return true;
        }
        console.error("[assessment] batch failed:", (e as Error).name, (e as { statusCode?: number }).statusCode ?? (e as { code?: string }).code ?? "");
      }
      const prep = await db().assessmentPrep.update({
        where: { roleId },
        data: ok ? { failures: 0, leaseUntil: new Date(Date.now() + LEASE_MS) } : { failures: { increment: 1 }, leaseUntil: new Date(Date.now() + LEASE_MS) },
      });
      if (prep.failures >= MAX_FAILURES) {
        await db().assessmentPrep.update({ where: { roleId }, data: { status: "failed", leaseUntil: null } });
        return true;
      }
    }
    // Out of time or batches: let go, so the next check can carry on straight away.
    const { questions } = await prepState(roleId);
    await db().assessmentPrep.update({ where: { roleId }, data: nextBatch(questions) ? { leaseUntil: null } : { status: "ready", leaseUntil: null } });
    return true;
  } catch (e) {
    console.error("[assessment]", (e as Error).name, (e as { code?: string }).code ?? "");
    await db().assessmentPrep.update({ where: { roleId }, data: { leaseUntil: null } }).catch(() => {});
    return false;
  }
}
