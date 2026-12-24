import "server-only";
import { generateText } from "ai";
import { db } from "@/lib/prisma";
import { NEMOTRON, pickModel } from "@/lib/ai/rate-limit";
import { logAiRequest } from "@/lib/ai/request-log";
import { answeredBy } from "@/lib/assessment/answered-by";
import { checkSpeed, openPositions, placeBefore } from "@/lib/assessment/blind-check";
import { checkQuestions } from "@/lib/assessment/check";
import { answerIsLongest, choiceProblems, MAX_GIVEAWAY, nearRepeat, plain, unevenOptions, withoutLabels } from "@/lib/assessment/question-rules";
import { IMPORTANCE_WEIGHT, OTHER_ROLE_ID } from "@/lib/roles/shared";
import { FORM_SIZE, POINTS, missingInB, nextBatch, slotDifficulty, slotType, type Difficulty, type Form, type PrepStatus, type Slot } from "@/lib/assessment/plan";
import type { Importance } from "@/store/types";

// Writes a role's test with AI, a batch at a time, and saves it for every learner aiming for that role.
// Only one server writes for a role at once: it holds a short lease on the AssessmentPrep row. If that server dies,
// the lease runs out and the next request for the role (a learner's page checking for new questions) takes over.
// After each batch AI checks the answers without seeing the key (lib/assessment/check.ts). What it rejects leaves a gap,
// which the next batch fills.

export { answeredBy };

const LEASE_MS = 75_000;
const SLOT_WAIT_MS = 20_000;
/** The re-test opens days later, so writing it leaves these requests a minute to learners who wait for a score or a reply */
const RE_TEST_KEEPS_FREE = 2;
const MAX_FAILURES = 5;
const RETRY_FAILED_MS = 10 * 60_000;
/** Questions in one request, except the first batch of a test, which is smaller */
const MAX_BATCH = 5;
/** After a failure: less to get wrong */
const SMALL_BATCH = 2;
const WRITE_MS = 45_000;
/** All model slots are taken: how long to wait before asking again */
const BUSY_MS = 8_000;
/** A slow check needs this much of a run. With less left, the next run does it. */
const SLOW_CHECK_MS = 35_000;
/** The same for writing one more batch */
const NEXT_BATCH_MS = 12_000;

// Each question gets one of the role's own daily tasks and an angle, so the model can't fall back on the same stock
// question every time. Made-up workplaces are not used: they put nurses in shops and patients in the news.
const ANGLES = ["spotting a mistake", "choosing the best next step", "explaining something to a beginner", "comparing two options",
  "handling an unexpected problem", "checking work for quality", "planning a small task", "reading and using given information"];

/** How the model is told what a difficulty means */
const LEVELS: Record<Difficulty, string> = {
  1: "1 of 3, basic: one common fact or first step of the job",
  2: "2 of 3, normal daily work",
  3: "3 of 3, needs judgement: all options look reasonable, and a fact in the question decides",
};

/** Random picks without repeats inside one batch */
function draw<T>(list: readonly T[], n: number): T[] {
  const pool = [...list].sort(() => Math.random() - 0.5);
  return Array.from({ length: n }, (_, i) => pool[i % pool.length]);
}

/** One question as the model writes it, after readJson has filled any missing fields */
type ModelQuestion = { skill: string; prompt: string; options: string[]; answerIndex: number; rubric: string };

const SYSTEM = `You write questions for a timed skills test for job seekers, many of them beginners aiming for an entry-level job.
Rules: each question tests one named skill at entry level, in plain English. No trick questions, no trivia about versions or dates.
Multiple choice: 4 options of similar length, exactly one clearly correct, no "all of the above". The question must hold every fact needed to choose. Make a wrong option the longest one and another wrong option the shortest one, each by only a few words. Never start an option with a letter or number such as "A." or "B)".
Wrong options: each is what a polite, hard-working beginner would really do or believe: a good step at the wrong time, a check left out, a rule that fits another case, or help that misses the real cause. Someone without the skill must hesitate between at least two options, so good manners and common sense alone must not find the answer. Never use a wrong option that is rude, lazy, dishonest, careless or silly, such as ignoring someone, leaving notes blank or a one-word reply. A fact in the question decides why only the correct option works, and an expert can say in one sentence why each other one is wrong. All four sound equally sensible and are about equally long.
Example of wrong options (never use this example itself): 'A delivery note says 42 boxes, you count 40, and the driver wants to leave. What do you do?' Correct: 'Count again with the driver and write 40 on the note'. Good wrong options: 'Sign for 42 now and call the supplier after lunch', 'Send the whole delivery back until all 42 are there', 'Sign without a number and count again in the evening'. Too easy, never like this: 'Ignore the missing boxes', 'Tell the driver it is their problem', 'Sign without checking'.
Short answer: answerable in 2-4 sentences.
Practical: a small realistic task done in writing (a query, a plan, a short draft), answerable in about 10 minutes.
Safety first: when a question touches health, medicine, electricity, machines, chemicals, fire, food, driving, children, law or private data, the correct option or the rubric must be the safe action a careful professional takes, and a rubric names the safety step first (for example: switch off the power and test that it is off). Never ask a beginner to do alone what needs a licence or supervision, and never let sharing someone's private data be right.
Never repeat or closely reword a question from the "already used" list.
Inside any text (prompts, options, rubrics), quote speech with single quotes ('like this'), never double quotes, so the JSON stays valid.`;

type State = {
  status: PrepStatus; questions: Record<Form, number>;
  leaseFree: boolean; retryable: boolean; failures: number;
  /** Someone asked for this role's test before */
  started: boolean;
  /** Questions wait for a check that may be done now */
  quickDue: boolean; slowDue: boolean; checkDue: boolean;
};

/** Where a role's test stands, without writing anything. Counts only questions that are in use. */
export async function prepState(roleId: string): Promise<State> {
  const [prep, counts] = await Promise.all([
    db().assessmentPrep.findUnique({ where: { roleId } }),
    db().assessmentQuestion.groupBy({ by: ["form", "checkState", "checkedBy"], where: { roleId, retiredAt: null }, _count: true }),
  ]);
  const questions = { A: 0, B: 0 } as Record<Form, number>;
  for (const c of counts) questions[c.form as Form] += c._count;
  const status: PrepStatus = (prep?.status as PrepStatus) ?? (nextBatch(questions) ? "generating" : "ready");
  const due = (speed: "quick" | "slow", after?: Date | null) => status !== "failed" && (!after || after.getTime() < Date.now())
    && counts.some((c) => checkSpeed(c.checkState, c.checkedBy) === speed);
  const quickDue = due("quick", prep?.checkAfter), slowDue = due("slow", prep?.slowCheckAfter);
  return {
    status, questions, failures: prep?.failures ?? 0, started: !!prep || counts.length > 0,
    leaseFree: !prep?.leaseUntil || prep.leaseUntil.getTime() < Date.now(),
    retryable: status === "failed" && !!prep && prep.updatedAt.getTime() < Date.now() - RETRY_FAILED_MS,
    quickDue, slowDue, checkDue: quickDue || slowDue,
  };
}

/** Takes the role's writing lease, or returns false when it is done, failed, or someone else is writing */
async function claim(roleId: string): Promise<boolean> {
  const { checkDue } = await prepState(roleId);
  return db().$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"assessment:" + roleId}))`;
    const prep = await tx.assessmentPrep.findUnique({ where: { roleId } });
    // A failed role is tried again once it has rested, in case the models were only down for a while.
    const retry = prep?.status === "failed" && prep.updatedAt.getTime() < Date.now() - RETRY_FAILED_MS;
    if (prep && !retry && ((prep.status !== "generating" && !(prep.status === "ready" && checkDue)) || (prep.leaseUntil && prep.leaseUntil.getTime() > Date.now()))) return false;
    const leaseUntil = new Date(Date.now() + LEASE_MS);
    await tx.assessmentPrep.upsert({ where: { roleId }, create: { roleId, status: "generating", leaseUntil }, update: { leaseUntil, ...(retry && { status: "generating", failures: 0 }) } });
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
  return { title: role.title, tasks: role.tasks.slice(0, 6), allTasks: role.tasks, skills, rotation };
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
  // From "skill" on, not from its {: the model sometimes leaves that bracket out.
  const starts = [...text.matchAll(/"skill"\s*:/g)].map((m) => m.index!);
  return starts.flatMap((from, k) => {
    const limit = starts[k + 1] ?? text.length;
    // Try each closing brace before the next question, shortest first.
    for (let to = text.indexOf("}", from); to !== -1 && to < limit; to = text.indexOf("}", to + 1)) {
      try { return [parseLoose(`{${text.slice(from, to + 1)}`)]; } catch { /* try a longer slice */ }
    }
    return [];
  });
}

/** Puts the options in a random order, so the right answer is not always in the same place */
function shuffle(options: string[], answerIndex: number) {
  const order = options.map((_, i) => i).sort(() => Math.random() - 0.5);
  return { options: order.map((i) => options[i]), answerIndex: order.indexOf(answerIndex) };
}

/** Writes and saves one batch. `saved`: usable questions that need no check. `check`: a check decides. `busy`: no free model. */
async function writeBatch(roleId: string, have: Record<Form, number>, failures: number, end: number): Promise<"saved" | "check" | "busy" | "unusable"> {
  const next = nextBatch(have);
  if (!next) return "saved";
  const role = await roleForPrompt(roleId);
  if (!role || !role.rotation.length) throw new Error("no-skills");

  const used = await db().assessmentQuestion.findMany({
    where: { roleId }, orderBy: { position: "asc" },
    select: { prompt: true, form: true, position: true, skillId: true, type: true, options: true, answerIndex: true, retiredAt: true, difficulty: true },
  });
  const active = (form: Form) => used.filter((u) => u.form === form && !u.retiredAt) as ((typeof used)[number] & Slot)[];
  const current = active(next.form);
  // A gap left by a rejected question goes along with the next batch, so it does not cost requests of its own.
  const following = have[next.form] ? nextBatch({ ...have, [next.form]: next.to }) : null;
  const to = following?.form === next.form ? following.to : next.to;
  const positions = openPositions(current.map((u) => u.position), to, failures ? SMALL_BATCH : have[next.form] ? MAX_BATCH : next.to);

  // Only when a place keeps failing does it move on to the next skill, so that one hard skill can't stop the whole test.
  const shift = Math.max(0, failures - 1);
  // Form B gets what it still lacks compared with form A, so both cover the same skills in the same amounts and are
  // equally hard, also when form A was loaded from a file with a mix of its own.
  const missing = next.form === "B" ? missingInB(active("A"), current) : [];
  let hasPractical = current.some((u) => u.type === "practical");
  const slots = positions.map((position, k) => {
    // In form A a new question takes over the skill, type and difficulty of the one that was removed from its place.
    const old = next.form === "A" ? used.findLast((u) => u.form === "A" && u.retiredAt && placeBefore(u.position) === position) : undefined;
    const want = (missing[k] ?? old) as Slot | undefined;
    let type = want?.type ?? slotType(next.form, position);
    // Older tests can have their practical task in another place. There is only ever one.
    if (type === "practical" && hasPractical) type = "mcq";
    if (type === "practical") hasPractical = true;
    const skill = (want && !shift && (role.skills.find((s) => s.id === want.skillId) ?? { id: want.skillId, label: want.skillId }))
      || role.rotation[(position + shift) % role.rotation.length];
    // An older question of form A has no difficulty to copy: then none is asked for or saved.
    const difficulty = want ? want.difficulty ?? null : slotDifficulty(type, position);
    return { position, skill, type, difficulty };
  });
  const tasks = draw(role.allTasks, slots.length), angles = draw(ANGLES, slots.length);

  // Only Nemotron. Flint thinks for more than a minute first and gave nothing usable in 17 of 17 batches, also as the
  // gateway's fallback. Waiting for Nemotron is much faster.
  const model = await pickModel([NEMOTRON], Math.min(SLOT_WAIT_MS, Math.max(0, end - Date.now())), next.form === "B" ? RE_TEST_KEEPS_FREE : 0);
  if (!model) return "busy";
  const typeName = {
    mcq: "multiple choice (4 options, answerIndex set, rubric empty; the longest option must be a wrong one; the 3 wrong options are well-meant beginner mistakes that sound just as helpful and professional as the correct one)",
    short: "short answer: an open question answered in 2-4 sentences (options empty, answerIndex -1, rubric = what a full answer must say)",
    practical: "practical task: ask them to produce something in writing, e.g. write a query, a function, a plan or a short draft, never a recall question (options empty, answerIndex -1, rubric = what a full answer must contain)",
  };
  const prompt = `Role: ${role.title}
Daily tasks: ${role.tasks.join("; ") || "not listed"}
Write exactly ${slots.length} questions, in this order:
${slots.map((s, i) => `${i + 1}. Skill "${s.skill.label}" - ${typeName[s.type]}. ${s.difficulty ? `Difficulty: ${LEVELS[s.difficulty]}. ` : ""}${tasks[i] ? `If it fits the skill, use this daily task: "${tasks[i]}" ` : ""}Focus on ${angles[i]}.`).join("\n")}
Every question happens in the normal workplace of this role and is something this role really does.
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
    maxRetries: 0, // a retry would be a request the shared limit does not know about
    abortSignal: AbortSignal.timeout(Math.min(WRITE_MS, Math.max(0, end - Date.now()) + 10_000)),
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

  const seen = new Set(used.map((u) => plain(u.prompt)));
  // The longest option may be the right one only so often in a whole test (the rule of scripts/check-questions.mjs).
  const choices = Array.from({ length: FORM_SIZE[next.form] }, (_, i) => slotType(next.form, i)).filter((t) => t === "mcq").length;
  let longestLeft = Math.floor(choices * MAX_GIVEAWAY) - current.filter((u) => u.type === "mcq" && answerIsLongest({ options: u.options, answerIndex: u.answerIndex ?? -1 })).length;
  const dropped: string[] = [];
  type Row = { roleId: string; form: string; position: number; batch: number; skillId: string; type: string; prompt: string; points: number; difficulty: number | null; options: string[]; answerIndex: number | null; rubric: string | null; writtenBy: string; checkState: string | null };
  const usedModel = answeredBy(response.modelId, providerMetadata);
  const rows = answers.flatMap(({ q, slot: s }): Row[] => {
    const slot = s!;
    const text = q?.prompt?.trim().slice(0, 1200);
    if (!q || !text || text.length < 10 || seen.has(plain(text)) || [...seen].some((s) => nearRepeat(s, text))) { dropped.push("empty or a repeat"); return []; }
    seen.add(plain(text));
    const base = { roleId, form: next.form, position: slot.position, batch: next.batch, skillId: slot.skill.id, type: slot.type, prompt: text, points: POINTS[slot.type], difficulty: slot.difficulty, writtenBy: (usedModel ?? model).slice(0, 100), checkState: null };
    if (slot.type === "mcq") {
      const options = withoutLabels((q.options ?? []).map((o) => o.trim().slice(0, 400)).filter(Boolean));
      const problems = choiceProblems({ options, answerIndex: q.answerIndex });
      if (unevenOptions(options)) problems.push("options differ too much in length");
      if (!problems.length && answerIsLongest({ options, answerIndex: q.answerIndex }) && longestLeft-- <= 0) problems.push("the answer is the longest option too often");
      if (problems.length) { dropped.push(...problems); return []; }
      return [{ ...base, ...shuffle(options, q.answerIndex), rubric: null, checkState: "waiting" }];
    }
    const rubric = q.rubric?.trim().slice(0, 1000);
    return rubric ? [{ ...base, options: [], answerIndex: null, rubric, checkState: "waiting" }] : [];
  });
  logAiRequest({
    ...call, status: rows.length ? "ok" : "unusable", usage, finishReason,
    usedModel, text: { input: prompt, output: text },
  });
  // The answer itself stays out of the server log: it can hold answer keys.
  if (dropped.length) console.warn("[assessment] left out:", dropped.join("; "));
  if (!rows.length) { console.warn("[assessment] unusable answer:", model, finishReason, `${text.length} characters`); return "unusable"; }
  await db().assessmentQuestion.createMany({ data: rows, skipDuplicates: true });
  return rows.some((row) => row.checkState === "waiting") ? "check" : "saved";
}

/**
 * Writes batches for the role until both forms are full, `maxBatches` is reached, or `budgetMs` runs out, and has them
 * checked. Also does the checks that a finished test still waits for.
 * Does nothing when another server is already writing for this role. Returns whether this call did the writing.
 */
export async function generate(roleId: string, { maxBatches = Infinity, budgetMs = 45_000 } = {}): Promise<boolean> {
  if (roleId === OTHER_ROLE_ID) return false;
  if (!(await claim(roleId))) return false;
  const end = Date.now() + budgetMs;
  const save = (data: { status?: PrepStatus; leaseUntil?: Date | null; failures?: number | { increment: number } }) => db().assessmentPrep.update({ where: { roleId }, data });
  try {
    for (let written = 0; Date.now() < end;) {
      const { status, questions, failures, quickDue, slowDue } = await prepState(roleId);
      /** true: went well. false: count a failure. null: neither */
      let ok: boolean | null = null;
      if (quickDue) {
        const result = await checkQuestions(roleId, "quick");
        // A batch of which nothing survives counts as a failure, so writing and rejecting can't go on forever.
        // Without a checker, writing goes on: the questions keep their mark and are checked later.
        if (!result || result.agreed) ok = true;
        else if (result.removed) ok = false;
      } else if (nextBatch(questions)) {
        if (written >= maxBatches || (written && end - Date.now() < NEXT_BATCH_MS)) break;
        try {
          const batch = await writeBatch(roleId, questions, failures, end);
          if (batch === "busy") await sleep(Math.min(BUSY_MS, Math.max(0, end - Date.now())));
          else written++;
          if (batch === "saved") ok = true;
          else if (batch === "unusable") ok = false;
        } catch (e) {
          if ((e as Error).message === "no-skills") {
            await save({ status: "failed", leaseUntil: null });
            return true;
          }
          const err = e as { name?: string; statusCode?: number; code?: string };
          console.error("[assessment] batch failed:", err.name, err.statusCode ?? err.code ?? "");
          // 429: other apps on the account used up the limit. That passes by itself, so it is not a failure.
          if (err.statusCode === 429) await sleep(Math.min(BUSY_MS, Math.max(0, end - Date.now())));
          else { written++; ok = false; }
        }
      } else {
        if (status !== "ready") await save({ status: "ready", failures: 0 });
        if (!slowDue || end - Date.now() < SLOW_CHECK_MS) break;
        await checkQuestions(roleId, "slow");
      }
      const prep = await save({ leaseUntil: new Date(Date.now() + LEASE_MS), ...(ok !== null && { failures: ok ? 0 : { increment: 1 } }) });
      if (prep.failures >= MAX_FAILURES) {
        await save({ status: "failed", leaseUntil: null });
        return true;
      }
    }
    // Done, or out of time or batches: let go, so the next run can carry on straight away.
    const { questions } = await prepState(roleId);
    await save(nextBatch(questions) ? { leaseUntil: null } : { status: "ready", leaseUntil: null });
    return true;
  } catch (e) {
    console.error("[assessment]", (e as Error).name, (e as { code?: string }).code ?? "");
    await save({ leaseUntil: null }).catch(() => {});
    return false;
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
