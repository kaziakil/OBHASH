// Takes personal details out of text before it goes to an AI company or is saved. No imports: the browser, the server
// and scripts/check-private.mjs all use it. Best effort: it lowers how much personal data we share, it does not make
// text anonymous. After a change, run `npm run check:private`.
// Every repeat below is limited or can match in one way only, so long text can't make it slow.

const EMAIL = /[\p{L}\p{N}._%+'-]{1,64}@[\p{L}\p{N}-]{1,63}(?:\.[\p{L}\p{N}-]{1,63}){1,5}/gu;
const LINK = /(?:\bhttps?:\/\/|\bwww\.)[^\s<>"'`]+/giu;
/** Sites and tools people name as a skill or ask about. Only without a path: linkedin.com/in/rahim is still removed. */
const KNOWN = "(?:asp|vb|ado)\\.net|(?:monday|bdjobs|linkedin|github|indeed|upwork|fiverr|salesforce|make|booking|findahelpline)\\.com|(?:draw|socket)\\.io|(?:coursera|khanacademy)\\.org";
/** Links without https://: an address with a path, or one with a common ending. Not "Node.js/Express" or "B.Sc/M.Sc". */
const BARE_LINK = new RegExp(
  `(?<![\\p{L}\\p{N}.-])(?!(?:${KNOWN})(?![\\p{L}\\p{N}-]|\\/[^\\s]{2})|(?:asp|vb|ado)\\.net\\b)(?:[a-z0-9-]{1,63}\\.){0,3}(?:`
  + "(?:[a-z0-9-]{2,63}\\.(?!(?:js|ts|jsx|tsx|css|html?|py|php|sc)\\/)[a-z]{2,24}|t\\.me|x\\.com|m\\.me)\\/[^\\s<>\"'`]+"
  + "|[a-z0-9-]{1,63}\\.(?:com|org|net|edu|gov|io|dev|me|app|info|xyz|bd)(?![\\p{L}\\p{N}]))", "giu");
/** Nine or more digits, in any script and with the usual spacing: phone, ID and card numbers. Dates are put back by `number`. */
const LONG_NUMBER = /[+(]{0,2}\p{Nd}(?:[ \t\u00a0()./\-\u2010-\u2015]{0,3}\p{Nd}){8,}/gu;
/** With a plus sign, fewer digits are enough */
const PLUS_NUMBER = /\+\p{Nd}(?:[ \t\u00a0()./\-\u2010-\u2015]{0,3}\p{Nd}){6,}/gu;
const PASSPORT = /\b(passport[^\n\d]{0,20}?)[A-Z]{1,2}[ -]?\d{6,8}\b/giu;

/** "2016 - 2020 2020 - 2022" or "01/2019 - 05/2022" has as many digits as a phone number, but it is only dates (or a grade). */
function number(found: string): string {
  const groups = found.replace(/[\u09e6-\u09ef]/g, (d) => String(d.charCodeAt(0) - 0x09e6)).replace(/(?<!\d)\d\.\d{1,3}(?!\d)/g, "0").split(/\D+/).filter(Boolean);
  const years = groups.filter((g) => /^(?:19|20)\d\d$/.test(g)).length;
  const short = groups.filter((g) => g.length <= 2).length;
  return years && years + short === groups.length && short <= years * 2 + 1 ? found : "[number]";
}

// Lines many CVs have and we never need: "Religion: Islam", "Date of birth: 1 Jan 2000". Some are sensitive data by law.
const CLEAR = [
  "date of birth", "birth date", "d\\.?o\\.?b\\.?", "place of birth", "religion", "nationality", "citizenship", "sexual orientation",
  "marital status", "blood group", "blood type", "medical conditions?", "health conditions?", "political (?:party|views?)", "trade union(?: membership)?", "union membership",
  "(?:father|mother|husband|wife|spouse|guardian)(?:['\u2019]?s)? name", "(?:present|permanent|current|home|mailing|postal|street|residential) address",
  "(?:national id|nid|passport|driving licen[cs]e|birth certificate|ssn)(?: card)?(?: (?:no|number))?\\.?",
  "জন্ম ?তারিখ", "ধর্ম", "জাতীয়তা", "বৈবাহিক অবস্থা", "রক্তের গ্রুপ", "(?:পিতার|মাতার|স্বামীর|স্ত্রীর) নাম", "(?:বর্তমান|স্থায়ী) ঠিকানা", "জাতীয় পরিচয়পত্র(?: নম্বর)?",
].join("|").normalize("NFC");
/** Also ordinary words ("I address: ..."), so these count only at the start of a line or field */
const COMMON = [
  "caste", "ethnicity", "race", "gender", "sex", "height", "weight", "disability", "disabilities", "address", "tax id", "tin",
  "(?:father|mother|husband|wife|spouse|guardian)(?:['\u2019]?s)?", "লিঙ্গ", "ঠিকানা",
].join("|").normalize("NFC");
/** What can follow on the same line, when a PDF puts several fields on one line */
const NEXT = `(?:${CLEAR}|${COMMON}|skills?|experience|work|education|projects?|languages?|email|e-mail|phone|mobile|contact|objective|summary|certifications?)`;
const SEPARATOR = "(\\s{0,5}[:\uff1a]|[ \\t]{1,5}[-\u2013])[ \\t]{0,5}(?=[^\\s])";
const VALUE = `(?:[^\\n|;\u2022]{1,160}?(?=[ \\t]+${NEXT}\\s{0,5}[:\uff1a]|[\\n|;\u2022]|$)|[^\\n|;\u2022]{1,160})`;
const CLEAR_LINE = new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])(${CLEAR})${SEPARATOR}${VALUE}`, "giu");
const COMMON_LINE = new RegExp(`(?<=(?:^|[\\n|;,\u2022]|\\[(?:private|email|number|link)\\])[ \\t]{0,10})(${COMMON})${SEPARATOR}${VALUE}`, "giu");
/** A table in a Word file comes out with each cell on its own line: "Religion", ":", "Islam". A next label is not a value. */
const TABLE_ROW = new RegExp(`(?<=^|\\n)([ \\t]{0,10}(?:${CLEAR}|${COMMON})[ \\t]{0,5}(?:\\n\\s{0,10})?[:\uff1a]?[ \\t]{0,5}\\n\\s{0,10})(?!${NEXT}[ \\t]{0,5}(?:[:\uff1a]|\\n|$)|\\[private\\]|[:\uff1a])[^\\s][^\\n]{0,79}(?=\\n|$)`, "giu");

/** The text without emails, links, phone and ID numbers, and labelled private details such as religion or date of birth. */
export function withoutPrivate(text: string): string {
  return text.normalize("NFC")
    .replace(EMAIL, "[email]").replace(LINK, "[link]").replace(BARE_LINK, "[link]")
    .replace(PASSPORT, "$1[number]").replace(PLUS_NUMBER, "[number]").replace(LONG_NUMBER, number)
    .replace(CLEAR_LINE, "$1$2 [private]")
    // Twice: a second field on the line counts only once the one before it is out.
    .replace(COMMON_LINE, "$1$2 [private]").replace(COMMON_LINE, (all, label, sep) => (all.endsWith("[private]") ? all : `${label}${sep} [private]`))
    .replace(TABLE_ROW, "$1[private]");
}
