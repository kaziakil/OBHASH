import { ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AssistLevel, CoachUsage, PathLink } from "@/store/types";

const STEPS: [AssistLevel, string][] = [["question", "Questions only"], ["hint", "Hint"], ["explain", "Explanation"]];

/** Next to the chat: the help used so far, the lesson's own links, and what is kept */
export function CoachSide({ usage, links }: { usage: CoachUsage; links: PathLink[] }) {
  return (
    <aside className="space-y-4" aria-label="About this practice">
      <section className="border bg-card p-4">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Most help used on this task</h2>
        <ol className="mt-2 grid grid-cols-3 gap-1 text-center text-xs">
          {STEPS.map(([level, label]) => {
            const on = level === usage.highest;
            return <li key={level} aria-current={on ? "step" : undefined} className={cn("border px-1 py-1.5", on ? "border-primary bg-primary/10 font-medium" : "text-muted-foreground")}>{label}</li>;
          })}
        </ol>
        <p className="mt-2 text-xs text-muted-foreground">This is saved to your account, so you can see what you did on your own. It never changes your score.</p>
      </section>
      {links.length > 0 && (
        <section className="border bg-card p-4">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Read more about this skill</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {links.map((l) => (
              <li key={l.url}>
                <a href={l.url} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">{l.title}<ExternalLink className="ml-1 inline size-3" aria-hidden /><span className="sr-only"> (opens in a new tab)</span></a>
                <span className="text-muted-foreground"> · {l.source}{l.minutes ? ` · ${l.minutes} min` : ""}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="border border-dashed p-3 text-xs text-muted-foreground">
        <h2 className="sr-only">Good to know</h2>
        <ul className="space-y-1.5">
          <li>The coach uses AI and can make mistakes.</li>
          <li>This chat is not saved. It is gone when you leave the page.</li>
          <li>The coach is off during every test.</li>
          <li aria-live="polite">{usage.left === null ? "AI replies are off right now. You get prepared answers." : usage.left > 0 ? `${usage.left} AI ${usage.left === 1 ? "reply" : "replies"} left today.` : "No AI replies left today. You still get prepared answers."}</li>
        </ul>
      </section>
    </aside>
  );
}
