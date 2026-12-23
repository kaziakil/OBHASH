import { withoutPrivate } from "@/lib/ai/private-text";
import { withoutName } from "@/lib/cv/without-name";

const escape = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Takes a person's full name out, then each word of it: people write "I'm Rahim". Unlike in a CV, losing an ordinary
 * word that is also a name costs nothing here. Words under 3 letters ("Md") stay.
 */
function withoutNameWords(text: string, name: string): string {
  const words = name.normalize("NFC").split(/[\s_.,-]+/).filter((w) => [...w].length >= 3);
  const rest = withoutName(text, name);
  if (!words.length) return rest;
  return rest.replace(new RegExp(`(?<![\\p{L}\\p{N}])(?:${words.map(escape).join("|")})(?![\\p{L}\\p{N}])`, "giu"), "[name]");
}

/** Text that is safer to save: no private details (lib/ai/private-text.ts), null characters or the given names. */
export function cleanText(text: string, names: readonly string[] = []): string {
  // Postgres refuses the null character.
  return names.reduce(withoutNameWords, withoutPrivate(text.replace(/\u0000/g, ""))).trim();
}

/**
 * Text for an AI company. Only full names go: a single name can be an ordinary word ("Will I pass?"), and here the AI
 * still has to understand the message.
 */
export const textForAi = (text: string, names: readonly string[] = []): string => names.reduce(withoutName, withoutPrivate(text));

/** The same for a CV, which mostly starts with the name: a short line near the top that holds part of it goes too. */
export function cvForAi(cv: string, names: readonly string[]): string {
  const words = names.flatMap((n) => n.normalize("NFC").toLowerCase().split(/[\s_.,-]+/)).filter((w) => [...w].length >= 3);
  const lines = textForAi(cv, names).split("\n");
  let seen = 0;
  return lines.map((line) => {
    const own = line.toLowerCase().split(/[\s_.,-]+/).filter(Boolean);
    if (!own.length || ++seen > 4) return line;
    return own.length <= 3 && own.some((w) => words.includes(w)) ? "[name]" : line;
  }).join("\n");
}
