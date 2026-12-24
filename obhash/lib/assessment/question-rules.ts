// The rules a multiple-choice question must pass before anyone checks its answer. One copy for the AI writer
// (lib/assessment/generate.ts) and for the question files (scripts/check-questions.mjs). No imports, so Node can run it as it is.

export type Choice = { prompt: string; options: string[]; answerIndex: number };

/** The right answer may be the longest option in at most this share of a test's questions, and may be in one place that often */
export const MAX_GIVEAWAY = 0.4;

/** Lower case, letters and digits only: for comparing two texts */
export const plain = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

const FILLERS = new Set(["a", "an", "the", "that", "this", "is", "are", "to", "it", "its", "your", "you", "of"]);
/** Punctuation that only code, formulas and paths use. There, one character can be the whole difference. */
const CODE = /[=<>(){}[\]*/\\|&^%$#@+_`~;]|--/;

const gist = (s: string) => plain(s).split(" ").filter((w) => !FILLERS.has(w)).join(" ");

/** Two options that say the same thing in the same words, give or take small words and punctuation */
export function nearIdentical(options: string[]): boolean {
  const words = options.filter((o) => !CODE.test(o)).map(gist).filter(Boolean);
  return new Set(words).size !== words.length;
}

const LABEL = /^\(?([A-Da-d]|[1-4])[.):]\s+/;

/** Takes "A.", "B)" and so on off the options, when all four are labelled in order. The order is mixed for every learner. */
export function withoutLabels(options: string[]): string[] {
  const labels = options.map((o) => LABEL.exec(o)?.[1].toLowerCase()).join("");
  return labels === "abcd" || labels === "1234" ? options.map((o) => o.replace(LABEL, "")) : options;
}

/** Two questions that share nearly all their words, so the second one tests nothing new */
export function nearRepeat(a: string, b: string): boolean {
  const [x, y] = [a, b].map((s) => new Set(gist(s).split(" ")));
  if (Math.min(x.size, y.size) < 6) return false; // too short to say
  const both = [...x].filter((w) => y.has(w)).length;
  return both / (x.size + y.size - both) >= 0.6;
}

/** "All of the above" and its relatives. They point at other options, and the order is mixed for every learner. */
const POINTS_AT_OPTIONS = /\b(all|none|both|any|neither|either) of (the|these) (above|below|options|answers|choices)\b|^(all|none|both|any) of (these|them)\s*\.?$|\b(both|neither) (option |answer )?\(?[a-d]\)? (and|or|nor) (option |answer )?\(?[a-d]\)?(?![\w'])/i;

/** The answer is longer than every other option */
export const answerIsLongest = ({ options, answerIndex }: Pick<Choice, "options" | "answerIndex">): boolean =>
  options.every((o, i) => i === answerIndex || o.length < (options[answerIndex]?.length ?? 0));

/** One option is so much longer or shorter than another that its length says something. Code and formulas are as long as they are. */
export function unevenOptions(options: string[]): boolean {
  if (options.some((o) => CODE.test(o))) return false;
  const sizes = options.map((o) => o.length), long = Math.max(...sizes), short = Math.min(...sizes);
  return long > 2 * short && long - short > 25;
}

/** What is wrong with one question on its own */
export function choiceProblems({ options, answerIndex }: Omit<Choice, "prompt">): string[] {
  const no: string[] = [];
  if (options.length !== 4 || (new Set(options.map(plain)).size !== 4 && new Set(options.map((o) => o.trim())).size !== 4)) no.push("needs 4 different options");
  else if (nearIdentical(options)) no.push("two options say the same thing");
  if (!Number.isInteger(answerIndex) || answerIndex < 0 || answerIndex > 3) no.push("answerIndex must be 0 to 3");
  if (options.filter((o) => LABEL.test(o)).length > 1) no.push("options must not carry their own labels");
  if (options.some((o) => POINTS_AT_OPTIONS.test(o))) no.push("no 'all of the above'");
  return no;
}

/** What gives answers away over a whole test: always the same place, or always the longest option */
export function giveaways(questions: Pick<Choice, "options" | "answerIndex">[]): string[] {
  const no: string[] = [];
  const most = questions.length * MAX_GIVEAWAY;
  for (let i = 0; i < 4; i++) if (questions.filter((q) => q.answerIndex === i).length > most) no.push(`option ${i + 1} is the answer too often`);
  const longest = questions.filter(answerIsLongest).length;
  if (longest > most) no.push(`the answer is the longest option in ${longest} of ${questions.length} questions`);
  return no;
}
