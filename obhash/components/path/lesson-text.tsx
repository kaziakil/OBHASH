import { langOf } from "@/lib/utils";

/** One piece of text with `code` marked, also for use inside a label or a heading */
export function LessonInline({ text }: { text: string }) {
  return text.split(/(`[^`]+`)/).map((t, j) => (/^`[^`]+`$/.test(t) ? <code key={j} className="bg-muted px-1 font-mono text-[0.9em]">{t.slice(1, -1)}</code> : t));
}

/** A lesson's paragraphs, with `code` marked. No other Markdown: in a lesson, SELECT * or 2 * 3 is not emphasis. */
export function LessonText({ text }: { text: string }) {
  return text.split(/\n{2,}/).map((p, i) => (
    <p key={i} lang={langOf(p)} className="whitespace-pre-wrap break-words"><LessonInline text={p.replace(/^```\w*\n?|\n?```$/g, "")} /></p>
  ));
}
