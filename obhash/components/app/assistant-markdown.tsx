import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { PAGES } from "@/lib/assistant/tools";

/**
 * A small Markdown renderer for assistant replies: paragraphs, bullet and numbered lists,
 * headings, **bold**, *italic*, `code` and [links](url). It builds React elements only
 * (no raw HTML), so model output can't inject markup. Unfinished syntax while a reply is
 * still streaming just shows as plain text until it closes.
 */
export function AssistantMarkdown({ text, onPick }: { text: string; onPick?: (choice: string) => void }) {
  const blocks: ReactNode[] = [];
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  let para: string[] = [];
  let list: { ordered: boolean; items: string[]; lead: string } | null = null;
  let lastPara = "";

  const flushPara = () => {
    if (para.length) {
      lastPara = para.join(" ");
      blocks.push(<p key={blocks.length}>{inline(lastPara)}</p>);
    }
    para = [];
  };
  const flushList = () => {
    if (!list) return;
    const Tag = list.ordered ? "ol" : "ul";
    if (onPick && isChoiceList(list.lead, list.items)) {
      blocks.push(
        <div key={blocks.length} className="flex flex-col gap-1.5" role="group" aria-label="Suggested replies">
          {list.items.map((it, i) => (
            <button
              key={i} type="button" onClick={() => onPick(asReply(it))}
              className="flex items-start gap-2 border border-primary/30 bg-background px-2.5 py-1.5 text-left hover:border-primary hover:bg-primary/5"
            >
              {list!.ordered && <span className="font-medium text-primary">{i + 1}.</span>}
              <span className="flex-1">{inline(it)}</span>
              <span aria-hidden className="text-primary">→</span>
            </button>
          ))}
        </div>,
      );
      list = null;
      return;
    }
    blocks.push(
      <Tag key={blocks.length} className={list.ordered ? "list-decimal space-y-1 pl-5" : "list-disc space-y-1 pl-5"}>
        {list.items.map((it, i) => <li key={i}>{inline(it)}</li>)}
      </Tag>,
    );
    list = null;
  };

  for (const raw of lines) {
    const line = raw.trim();
    const bullet = /^[-*•]\s+(.*)$/.exec(line);
    const numbered = /^\d+[.)]\s+(.*)$/.exec(line);
    const heading = /^#{1,6}\s+(.*)$/.exec(line);

    if (!line) { flushPara(); flushList(); continue; }
    if (bullet || numbered) {
      flushPara();
      const ordered = !!numbered;
      if (list && list.ordered !== ordered) flushList();
      list ??= { ordered, items: [], lead: para.length ? para.join(" ") : lastPara };
      list.items.push((bullet ?? numbered)![1]);
      continue;
    }
    flushList();
    if (heading) { flushPara(); blocks.push(<p key={blocks.length} className="font-semibold">{inline(heading[1])}</p>); continue; }
    para.push(line);
  }
  flushPara();
  flushList();

  return <div className="space-y-2">{blocks}</div>;
}

/** A list is a set of choices when it follows a question ("Would you like to:") or its items are questions. */
const TOOL_NAMES = /^`?(navigate|set_target_role|set_module_done|save_reflection|update_setting)`?\b/i;
function isChoiceList(lead: string, items: string[]) {
  if (items.length < 2 || items.length > 6) return false;
  // A list of internal action names is never a menu of replies.
  if (items.some((it) => TOOL_NAMES.test(it.replace(/[*_]/g, "").trim()))) return false;
  const asks = /(\?|would you like|do you want|want me to|choose|pick|prefer|options?|shall i|should i)\W*:?\s*$/i.test(lead.trim())
    || /would you like|do you want|which (one|would)|prefer/i.test(lead);
  const questions = items.filter((it) => it.trim().endsWith("?")).length >= Math.ceil(items.length / 2);
  return asks || questions;
}

/** Turns "**Take the test** now?" into plain reply text: "Take the test now". */
const asReply = (item: string) => item.replace(/[*_`]/g, "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[?.!\s]+$/, "").trim();

const TOKEN = /(\*\*[^*\n]+\*\*|__[^_\n]+__|`[^`\n]+`|\[[^\]\n]+\]\([^)\s]+\)|\*[^*\n]+\*|(?<![\w/])\/[a-z][a-z-]*(?![\w/-]))/g;

function inline(s: string): ReactNode[] {
  return s.split(TOKEN).filter(Boolean).map((t, i) => {
    if ((t.startsWith("**") && t.endsWith("**")) || (t.startsWith("__") && t.endsWith("__"))) {
      return <strong key={i} className="font-semibold text-foreground">{inline(t.slice(2, -2))}</strong>;
    }
    if (t.startsWith("`") && t.endsWith("`")) return <code key={i} className="bg-background px-1 font-mono text-[0.85em]">{t.slice(1, -1)}</code>;
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(t);
    if (link) return <SafeLink key={i} href={link[2]}>{link[1]}</SafeLink>;
    if (t.length > 2 && t.startsWith("*") && t.endsWith("*")) return <em key={i}>{t.slice(1, -1)}</em>;
    // A bare app path like /jobs becomes a link, but only for pages the assistant knows.
    if (t.startsWith("/") && t in PAGES) return <SafeLink key={i} href={t}>{PAGES[t as keyof typeof PAGES]}</SafeLink>;
    return <Fragment key={i}>{t}</Fragment>;
  });
}

/** In-app paths open in place; outside links only if https, in a new tab. Anything else (javascript:, data:) stays text. */
function SafeLink({ href, children }: { href: string; children: ReactNode }) {
  const cls = "font-medium text-primary underline underline-offset-2";
  if (href.startsWith("/") && !href.startsWith("//")) return <Link href={href} className={cls}>{children}</Link>;
  if (/^https:\/\//i.test(href)) return <a href={href} target="_blank" rel="noopener noreferrer nofollow" className={cls}>{children}</a>;
  return <>{children}</>;
}
