/**
 * A key for each entry of a saved CV list, made from what it says and not from its place: Next keeps the CV builder alive
 * in the background, so an entry can be removed on another page while its tick or corrected text is still held here.
 * The same entry twice gets a number. No "@/" imports, so scripts/check-cv-summary.mjs can load this file.
 */
export function entryKeys(kind: string, list: readonly unknown[]): string[] {
  const seen = new Map<string, number>();
  return list.map((x) => {
    const text = JSON.stringify(x), n = seen.get(text) ?? 0;
    seen.set(text, n + 1);
    return `${kind}:${n}:${text}`;
  });
}
