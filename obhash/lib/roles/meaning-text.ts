// What the role search by meaning sends to the AI company, and when. No server code here: the scripts use this file too.
import { withoutPrivate } from "../ai/private-text.ts";
import { concernIn } from "../ai/safety.ts";

/**
 * Whether a search that finds no job by its words is tried again by meaning. It costs a little money (no such model is free),
 * and sends the typed words to an AI company, so the owner decides. The privacy page changes with it.
 * Before it is true: run scripts/seed-role-meaning.mjs, and look at `npm run eval:search -- --meaning`.
 */
export const MEANING_SEARCH_OPEN: boolean = false;

/** Turns text into numbers that are close for texts with a close meaning. A change needs the seed script again. */
export const MEANING_MODEL = "openai/text-embedding-3-small";
/** How many numbers that model gives. The same as in the RoleMeaning table */
export const MEANING_SIZE = 1536;
/** Jobs less alike than this are not shown (1 = the same). A first guess: set it with the eval */
export const MIN_ALIKE = 0.3;
export const MAX_FOUND = 5;

/** The text that stands for a role */
export const roleText = (r: { title: string; description: string; otherTitles: string[] }) =>
  `${r.title}. ${r.description}${r.otherTitles.length ? ` Also called: ${r.otherTitles.slice(0, 20).join(", ")}.` : ""}`;

/** The typed text as it may be sent, or null when it may not or is too short to mean anything */
export function sendable(query: string): string | null {
  if (concernIn(query)) return null;
  const text = withoutPrivate(query).replace(/\[(?:email|link|number|private)\]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
  return (text.match(/\p{L}/gu)?.length ?? 0) >= 4 ? text : null;
}
