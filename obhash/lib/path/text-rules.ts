// What a lesson or its quick check may not say, as far as code can see it. The prompts ask for the same.
// Try changes with `npm run check:lesson-checks`. No "@/" imports, so that scripts can load this file.

/** Example messages may say "see the attached file": only what the lesson itself says to the learner counts */
const withoutQuotes = (s: string) => s.replace(/"[^"]*"|“[^”]*”/g, " ").replace(/(^|[\s(])'.*?'(?=[\s.,;:!?)]|$)/gm, "$1 ");

/** A place to write in. A lesson page has none for the task. */
const NO_PLACE = /\b(space|box|field|form|lines?|template) (that is |which is )?provided\b|\bprovided (space|box|field|form|template)\b|\b(space|box|field) (above|below)\b|\bfill in the blanks?\b|_{4,}|\byour (reply|answer):\s*$/i;
/** Something to look at. A lesson is text only. */
const NO_PICTURE = /\b(see|look at|use|using|in|from|on) (the|this) ((picture|image|diagram|figure|photo|screenshot|chart|graph) (above|below)\b(?! (it|the|a|this|that)\b)|(above|following) (picture|image|diagram|figure|photo|screenshot|chart|graph)\b)|\b(the|this) (attached|enclosed) (file|document|sheet|form|table|image|picture)\b/i;
const TABLE = /\btable (above|below)\b(?! (it|the|a|this|that)\b)|\b(above|following) table\b/i;
/** Lines that can be the rows of a table */
const ROW = /^.*(\|.*\||\t|,.*,).*$/gm;

/** Whether a text sends the learner to a space, form, picture or table that is not there */
export function pointsAtNothing(text: string): boolean {
  const own = withoutQuotes(text);
  return NO_PLACE.test(own) || NO_PICTURE.test(own) || (TABLE.test(own) && (text.match(ROW) ?? []).length < 2);
}

const words = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
/** A shorter option can only be said in one way, such as a name or a result */
const COPIED_WORDS = 8;

/** Whether an option is a sentence taken word for word from the lesson. Then it can be found without understanding it. */
export const copied = (option: string, lesson: string): boolean =>
  words(option).split(" ").length >= COPIED_WORDS && ` ${words(lesson)} `.includes(` ${words(option)} `);
