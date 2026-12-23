import { withoutName } from "@/lib/cv/without-name";

// Best effort: this lowers how much personal data is saved, it does not make text anonymous.
// Every repeat below is limited or can match in one way only, so long text can't make it slow.

const EMAIL = /[\p{L}\p{N}._%+'-]{1,64}@[\p{L}\p{N}-]{1,63}(?:\.[\p{L}\p{N}-]{1,63}){1,5}/gu;
const LINK = /(?:\bhttps?:\/\/|\bwww\.)[^\s<>"'`]+/giu;
/** Links without https://: any address with a path, or a common ending. Not "ASP.NET" or "Node.js". */
const BARE_LINK = /(?<![\p{L}\p{N}.-])(?!asp\.net\b)(?:[a-z0-9-]{1,63}\.){1,4}(?:[a-z]{2,24}\/[^\s<>"'`]+|(?:com|org|net|edu|gov|io|dev|me|app|info|xyz|bd)(?![\p{L}\p{N}]))/giu;
/** Nine or more digits, in any script and with the usual spacing. Also catches ID and card numbers, and two dates in a row. */
const LONG_NUMBER = /[+(]{0,2}\p{Nd}(?:[ \t\u00a0()./\-\u2010-\u2015]{0,3}\p{Nd}){8,}/gu;
/** With a plus sign, fewer digits are enough */
const PLUS_NUMBER = /\+\p{Nd}(?:[ \t\u00a0()./\-\u2010-\u2015]{0,3}\p{Nd}){6,}/gu;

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

/** Text that is safer to save: no emails, links, phone numbers or the given names. */
export function cleanText(text: string, names: readonly string[] = []): string {
  // Postgres refuses the null character.
  const plain = text.normalize("NFC").replace(/\u0000/g, "")
    .replace(EMAIL, "[email]").replace(LINK, "[link]").replace(BARE_LINK, "[link]")
    .replace(PLUS_NUMBER, "[number]").replace(LONG_NUMBER, "[number]");
  return names.reduce(withoutNameWords, plain).trim();
}
