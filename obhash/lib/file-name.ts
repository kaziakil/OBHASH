/** A download name that starts with the person's name, such as "Ada-Lovelace-CV.pdf". Letters of any language are kept. */
export function personFileName(name: string | null | undefined, label: string, ext: string): string {
  const words = (name ?? "").match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  const person = [...words.join("-")].slice(0, 60).join("").replace(/-+$/, "");
  return `${person ? `${person}-` : ""}${label}.${ext}`;
}

/** The content-disposition value for a download. Headers hold only ASCII, so other letters go in filename*. */
export function attachment(file: string, fallback: string): string {
  return `attachment; filename="${/^[\w.-]+$/.test(file) ? file : fallback}"; filename*=UTF-8''${encodeURIComponent(file)}`;
}
