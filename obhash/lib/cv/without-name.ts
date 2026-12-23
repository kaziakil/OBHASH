/** Takes the person's full name out of CV text, however it is spaced or capitalised. Single words are kept: they can be ordinary words. */
export function withoutName(text: string, name: string): string {
  // The same letters can be stored in two ways (common in Bangla PDFs). Dots and dashes are optional: "Md. Rahim" is also "Md Rahim".
  const words = name.normalize("NFC").split(/[\s_.,-]+/).filter(Boolean);
  if (words.length < 2) return text;
  const pattern = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("[\\s_.,-]+");
  return text.normalize("NFC").replace(new RegExp(`(?<![\\p{L}\\p{N}])${pattern}(?![\\p{L}\\p{N}])`, "giu"), "[name]");
}
