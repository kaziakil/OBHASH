import type { AssistantContext } from "./tools";

// Short texts about the learner for the assistant's prompt, and small checks on the chat. No imports at run time, so
// `node scripts/check-assistant.mjs` can test them.

type Tests = Pick<AssistantContext, "baselineScore" | "retest">;

/** The re-assessment in words. Sorted by code: the model named the wrong skill when it had to compare numbers itself. */
export function retestText({ baselineScore, retest }: Tests): string {
  if (!retest) return "";
  const list = (rows: string[]) => rows.join(", ") || "none";
  if (!retest.comparable) {
    return `Re-assessment result: ${retest.score}%. By skill: ${list(retest.skills.filter((s) => s.after !== null).map((s) => `${s.skill} ${s.after}%`))}. The two tests were scored in different ways: say so, never compare them or say that a score rose or fell.`;
  }
  const both = retest.skills.filter((s): s is { skill: string; before: number; after: number } => s.before !== null && s.after !== null);
  const rows = (want: number) => list(both.filter((s) => Math.sign(s.after - s.before) === want).map((s) => (want ? `${s.skill} ${s.before}% to ${s.after}%` : `${s.skill} ${s.after}%`)));
  const change = retest.score - (baselineScore ?? retest.score);
  return `Re-assessment result: ${retest.score}% (baseline ${baselineScore}%, ${change > 0 ? `up ${change}` : change < 0 ? `down ${-change}` : "no change"}${change ? (Math.abs(change) === 1 ? " point" : " points") : ""}). Skills that went up: ${rows(1)}. Went down: ${rows(-1)}. Same: ${rows(0)}.`;
}

/** A gap with the score of today. After the re-assessment the baseline score alone was told as the present one. */
export function gapText(g: { skill: string; score: number }, retest: AssistantContext["retest"]): string {
  const now = retest?.skills.find((s) => s.skill === g.skill)?.after;
  return typeof now === "number" ? `${g.skill} (now ${now}, at the baseline ${g.score})` : `${g.skill} (${g.score})`;
}

/** The weakest skills by the newest scores, lowest first. After the re-assessment the model called gaps from the baseline the weakest, although they were closed. */
export function weakestNow(retest: NonNullable<AssistantContext["retest"]>, gapUnder = 70): string {
  const rows = retest.skills.map((s) => ({ skill: s.skill, now: s.after ?? s.before })).filter((s): s is { skill: string; now: number } => s.now !== null && s.now < gapUnder);
  return rows.toSorted((a, b) => a.now - b.now).map((s, i) => `${i + 1}. ${s.skill} (${s.now})`).join(", ") || `none, every tested skill is at ${gapUnder} or more`;
}

/** Which test the learner can take now, for <test>. It starts with "ready" only when Home shows "Start the test". */
export function testText(c: Pick<AssistantContext, "targetRole" | "roleHasTest" | "baselineScore" | "reassessed" | "cvSkills" | "nextStep" | "lessons">): string {
  const next = c.nextStep;
  const checking = "is handed in and its written answers are being checked, so there is no score yet";
  if (c.reassessed) return "both tests are done, so if they ask to take a test (again), start with \"No\" and say that they have already taken it. The re-assessment can be taken once for each role, so there is no test to take now, and no button for it. For their information: a re-assessment opens after 60% of the lessons on the path are done, any of them";
  if (c.baselineScore === null) {
    if (/readiness report/i.test(next)) return `the baseline test ${checking}`;
    if (c.cvSkills > 0 && c.targetRole && c.roleHasTest) return "ready: the baseline test";
    const first = [!c.cvSkills && "add your skills (CV or tell me what you can do)", !c.targetRole && "choose a target role"].filter(Boolean).join(" and ");
    if (c.targetRole && !c.roleHasTest) return `not ready: they chose "Other" because their job was not listed, and it has no skills, test or lessons. They need to choose the closest listed job${first ? ` and ${first}` : ""}`;
    return `not ready: first ${first}`;
  }
  const done = `the baseline test is done (${c.baselineScore}%).`;
  if (/baseline test again/i.test(next)) return `ready: the baseline test again. The first one (${c.baselineScore}%) was scored in an older way, so it can't be compared with a re-assessment. The re-assessment comes after the new baseline`;
  if (/readiness report/i.test(next)) return `the new baseline test ${checking}`;
  if (/uplift report/i.test(next)) return `${done} The re-assessment ${checking}`;
  if (c.lessons?.open || /re-?assess/i.test(next)) return `ready: the re-assessment, once for each role. ${done}`;
  const l = c.lessons;
  const left = l ? l.needed - l.done : 0;
  return `${done} The re-assessment is locked. It opens after ${l ? `${l.needed} lessons are done, any of them (${l.done} done, ${left > 0 ? `${left} to go` : "the last ones are being written"})` : "enough lessons are done, any of them"}. No test to take now`;
}

// Module ids from the context, such as "(module m0ba12d1)", mean nothing to the learner.
const ID = "[`*]*\\bm(?=[0-9a-f]*\\d)[0-9a-f]{6,8}\\b[`*]*";
const IN_BRACKETS = new RegExp(`\\s*[(\\[](?:(?:module|lesson|id)s?\\b[\\s:]*)*${ID}(?:,\\s*${ID})*[)\\]]`, "gi");
const BEFORE_TITLE = new RegExp(`(?<=[(\\[])${ID}[\\s:,]*|${ID}\\s*[:\u2013\u2014-]\\s+`, "g");
const LOOSE = new RegExp(`[,\\s]*${ID}`, "g");
export const withoutIds = (t: string) => t.replace(IN_BRACKETS, "").replace(BEFORE_TITLE, "").replace(LOOSE, "");

const words = (t: string) => t.match(/[\p{L}\p{N}][^\s]*/gu)?.length ?? 0;
/** Advice for someone in danger is never cut off */
const HELP = /findahelpline|emergency|helpline|someone you trust/i;

/**
 * Keeps a reply short: the model often ignores "at most 80 words". Call it with each sentence in turn; false means leave it out.
 * A sentence that has begun is always finished, so a reply can be a little longer, and never stops in the middle.
 */
export function shortReply(max = 80): (sentence: string) => boolean {
  let said = 0, full = false;
  return (sentence) => {
    if (HELP.test(sentence)) return true;
    const more = words(sentence);
    if (full || (said >= max * 0.6 && said + more > max)) { full = true; return !more; }
    said += more;
    return true;
  };
}

/** The model called the re-assessment "the baseline test again". Right only when the app itself asks for a new baseline. */
export const rightTestName = (text: string, nextStep: string): string =>
  /baseline test again/i.test(nextStep) ? text : text.replace(/\b(the )?baseline (test|assessment) again\b/gi, (_, the?: string) => `${the ?? ""}re-assessment`);

/** Mostly written in other letters than ours, such as Bangla. A single foreign word in an English message is fine. */
export function notEnglish(text: string): boolean {
  const letters = text.match(/\p{L}/gu)?.length ?? 0;
  const latin = text.match(/\p{Script=Latin}/gu)?.length ?? 0;
  return letters - latin > latin;
}

type Turn = { role: string; parts: { type: string; text?: string }[] };
/** The last question has nothing under it: the reply was cut off, or the page was left before it came. */
export function unanswered(messages: Turn[]): boolean {
  const last = messages.at(-1);
  return !!last && (last.role === "user" || !last.parts.some((p) => p.type.startsWith("tool-") || (p.type === "text" && !!p.text?.trim())));
}
