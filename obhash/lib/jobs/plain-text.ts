// Turns a source's HTML into plain text. The HTML itself is never saved or shown.

const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", bull: "•", hellip: "…" };

const decode = (s: string) => s.replace(/&(?:#(\d{1,7})|#x([0-9a-f]{1,6})|([a-z]+));/gi, (all, dec, hex, name) => {
  if (name) return NAMED[name.toLowerCase()] ?? all;
  const code = dec ? Number(dec) : parseInt(hex, 16);
  return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : " ";
});

const strip = (s: string) => s
  .replace(/<!--[\s\S]*?-->/g, " ")
  .replace(/<(script|style)\b[\s\S]*?(?:<\/\1\s*>|$)/gi, " ") // with what is inside
  .replace(/<\/?(?:p|div|li|ul|ol|br|h[1-6]|tr|table|section)\b[^>]*>/gi, "\n") // list items and paragraphs stay apart
  .replace(/<\/?[a-z][^>]*(?:>|$)/gi, "");

/** Plain text, with one line per paragraph or list item. Tags hidden as "&lt;script&gt;" are removed too. */
export const plainText = (html: string) => strip(decode(strip(html)))
  .replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, " ") // control and text-direction characters
  .replace(/[^\S\n]+/g, " ").replace(/ ?\n[ \n]*/g, "\n").trim();

/** The same on one line, for titles and names. */
export const plainLine = (html: string, max: number) => {
  const line = plainText(html).replace(/\n/g, " ");
  return line.length > max ? `${line.slice(0, max - 1).trimEnd()}…` : line;
};
