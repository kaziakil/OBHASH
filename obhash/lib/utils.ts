export { cn } from "cn"

/** The language of text in Bangla letters, for `lang`. Without it a screen reader uses its English voice (WCAG 3.1.2). */
export const langOf = (text: string) => (/[\u0980-\u09ff]/.test(text) ? "bn" : undefined)
