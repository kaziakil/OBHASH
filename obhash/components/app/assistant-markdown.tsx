import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { PAGES } from "@/lib/assistant/tools";
import { langOf } from "@/lib/utils";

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
  let list: { ordered: boolean; items: string[]; depths: number[]; lead: string } | null = null;
  let code: string[] | null = null; // lines inside a ``` fence
  let lastPara = "";
  let table: string[][] = [];
  let quote: string[] = [];
  let choicesShown = false;

  const flushTable = () => {
    if (!table.length) return;
    const [head, ...body] = table;
    blocks.push(
      <div key={blocks.length} className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-[0.92em]">
          <thead><tr>{head.map((c, i) => <th key={i} className="border-b border-foreground/15 px-2 py-1.5 font-semibold">{inline(c)}</th>)}</tr></thead>
          <tbody>
            {body.map((r, i) => (
              <tr key={i} className="border-b border-foreground/10 last:border-0">
                {head.map((_, j) => <td key={j} className="px-2 py-1.5 align-top">{inline(r[j] ?? "")}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>,
    );
    table = [];
  };
  const flushQuote = () => {
    if (quote.length) blocks.push(<p key={blocks.length} className="border-l-2 border-primary/50 pl-3 text-foreground/80">{quote.map((l, i) => <Fragment key={i}>{i > 0 && <br />}{inline(l)}</Fragment>)}</p>);
    quote = [];
  };

  const flushPara = () => {
    if (para.length) {
      lastPara = para.join(" ");
      blocks.push(<p key={blocks.length}>{para.map((l, i) => <Fragment key={i}>{i > 0 && <br />}{inline(l)}</Fragment>)}</p>);
    }
    para = [];
  };
  const flushList = () => {
    if (!list) return;
    const Tag = list.ordered ? "ol" : "ul";
    if (onPick && isChoiceList(list.lead, list.items)) {
      choicesShown = true;
      blocks.push(
        <div key={blocks.length} className="flex flex-col gap-1.5" role="group" aria-label="Suggested replies">
          {list.items.map((it, i) => (
            <button
              key={i} type="button" onClick={() => onPick(asReply(it))}
              className="group flex items-center gap-2 rounded-[14px] border border-primary/30 bg-background px-3 py-1.5 text-left hover:border-primary hover:bg-primary/5"
            >
              {list!.ordered && <span className="font-medium text-primary">{i + 1}.</span>}
              <span className="flex-1">{inline(it)}</span>
              <ArrowRight aria-hidden className="size-4 shrink-0 text-primary transition-transform group-hover:translate-x-0.5" />
            </button>
          ))}
        </div>,
      );
      list = null;
      return;
    }
    blocks.push(
      <Tag key={blocks.length} className={list.ordered ? "list-decimal space-y-1 pl-5" : "list-disc space-y-1 pl-5"}>
        {list.items.map((it, i) => <li key={i} className={list!.depths[i] ? "ml-5" : undefined} style={list!.depths[i] ? { listStyleType: list!.ordered ? "lower-alpha" : "circle" } : undefined}>{inline(it)}</li>)}
      </Tag>,
    );
    list = null;
  };

  for (const raw of lines) {
    const line = raw.trim();

    // Fenced code: everything between ``` lines is shown as is, line by line.
    if (line.startsWith("```")) {
      if (code) {
        blocks.push(<pre key={blocks.length} className="overflow-x-auto rounded-[10px] bg-background px-3 py-2 font-mono text-[0.85em] leading-relaxed"><code>{code.join("\n")}</code></pre>);
        code = null;
      } else { flushPara(); flushList(); flushTable(); flushQuote(); code = []; }
      continue;
    }
    if (code) { code.push(raw.replace(/\s+$/, "")); continue; }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line)) { flushPara(); flushList(); flushTable(); flushQuote(); blocks.push(<hr key={blocks.length} className="my-1 border-foreground/15" />); continue; }
    const bullet = /^[-*•]\s+(.*)$/.exec(line);
    const numbered = /^\d+[.)]\s+(.*)$/.exec(line);
    const heading = /^(#{1,6})\s+(.*)$/.exec(line);

    // Tables: rows like "| a | b |"; the "|---|---|" line is skipped.
    if (line.startsWith("|") && line.indexOf("|", 1) > 0) {
      flushPara(); flushList(); flushQuote();
      if (/^\|[\s:|-]+\|?$/.test(line)) continue;
      table.push(line.replace(/^\||\|$/g, "").split("|").map((c) => c.trim()));
      continue;
    }
    flushTable();
    if (line.startsWith(">")) { flushPara(); flushList(); quote.push(line.replace(/^>\s?/, "")); continue; }
    flushQuote();

    if (!line) { flushPara(); flushList(); continue; }
    if (bullet || numbered) {
      flushPara();
      const ordered = !!numbered;
      if (list && list.ordered !== ordered) flushList();
      list ??= { ordered, items: [], depths: [], lead: para.length ? para.join(" ") : lastPara };
      list.items.push((bullet ?? numbered)![1]);
      list.depths.push(/^\s{2,}/.test(raw) ? 1 : 0);
      continue;
    }
    flushList();
    if (heading) {
      flushPara();
      const size = heading[1].length === 1 ? "text-[1.25em]" : heading[1].length === 2 ? "text-[1.12em]" : "";
      blocks.push(<p key={blocks.length} className={`font-semibold ${size}`}>{inline(heading[2])}</p>);
      continue;
    }
    para.push(line);
  }
  flushPara();
  flushList();
  flushTable();
  flushQuote();
  if (code) blocks.push(<pre key={blocks.length} className="overflow-x-auto rounded-[10px] bg-background px-3 py-2 font-mono text-[0.85em] leading-relaxed"><code>{code.join("\n")}</code></pre>);

  // A reply that ends with a yes/no question but gives no options still gets buttons, so the learner can click.
  const ask = lines.map((l) => l.trim()).filter(Boolean).at(-1) ?? "";
  const lastQ = ask.split(/(?<=[.!])\s+/).at(-1) ?? ask;
  if (onPick && !choicesShown && lastQ.endsWith("?") && YES_NO.test(lastQ) && !/^\W*(which|what|where|when|who|whose|how|why)\b/i.test(lastQ) && !/,[^?]*\bor\b/i.test(lastQ)) {
    blocks.push(
      <div key={blocks.length} className="flex flex-wrap gap-1.5" role="group" aria-label="Suggested replies">
        {["Yes, please", "No, thanks"].map((r) => (
          <button key={r} type="button" onClick={() => onPick(r)}
            className="group flex items-center gap-2 rounded-[14px] border border-primary/30 bg-background px-3 py-1.5 hover:border-primary hover:bg-primary/5">
            {r}<ArrowRight aria-hidden className="size-4 shrink-0 text-primary transition-transform group-hover:translate-x-0.5" />
          </button>
        ))}
      </div>,
    );
  }

  return <div className="space-y-2">{blocks}</div>;
}

/** Questions answered with yes or no ("Would you like me to…?", "Shall I…?", "Do you want…?"). */
const YES_NO = /\b(would you like|do you want|want me to|shall i|should i|can i|may i|are you ready|ready to|is that|does that|did that|have you|do you have)\b/i;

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

const TOKEN = /(\*\*\*[^*\n]+\*\*\*|\*\*[^*\n]+\*\*|__[^_\n]+__|~~[^~\n]+~~|`[^`\n]+`|\[[^\]\n]+\]\([^)\s]+\)|\*[^*\n]+\*|(?<![\w])_[^_\n]+_(?![\w])|(?<![\w/])\/[a-z][a-z-]*(?![\w/-]))/g;

function inline(s: string): ReactNode[] {
  return s.split(TOKEN).filter(Boolean).map((t, i) => {
    if (t.length > 6 && t.startsWith("***") && t.endsWith("***")) return <strong key={i} className="font-semibold text-foreground"><em>{inline(t.slice(3, -3))}</em></strong>;
    if (t.length > 4 && t.startsWith("~~") && t.endsWith("~~")) return <del key={i} className="text-muted-foreground">{inline(t.slice(2, -2))}</del>;
    if ((t.startsWith("**") && t.endsWith("**")) || (t.startsWith("__") && t.endsWith("__"))) {
      return <strong key={i} className="font-semibold text-foreground">{inline(t.slice(2, -2))}</strong>;
    }
    if (t.startsWith("`") && t.endsWith("`")) return <code key={i} className="bg-background px-1 font-mono text-[0.85em]">{t.slice(1, -1)}</code>;
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(t);
    if (link) return <SafeLink key={i} href={link[2]}>{link[1]}</SafeLink>;
    if (t.length > 2 && ((t.startsWith("*") && t.endsWith("*")) || (t.startsWith("_") && t.endsWith("_")))) return <em key={i}>{t.slice(1, -1)}</em>;
    // A bare app path like /jobs becomes a link, but only for pages the assistant knows.
    if (t.startsWith("/") && t in PAGES) return <SafeLink key={i} href={t}>{PAGES[t as keyof typeof PAGES]}</SafeLink>;
    const lang = langOf(t);
    return lang ? <span key={i} lang={lang}>{t}</span> : <Fragment key={i}>{t}</Fragment>;
  });
}

/** In-app paths open in place; outside links only if https, in a new tab. Anything else (javascript:, data:) stays text. */
function SafeLink({ href, children }: { href: string; children: ReactNode }) {
  const cls = "font-medium text-primary underline underline-offset-2";
  if (href.startsWith("/") && !href.startsWith("//")) return <Link href={href} className={cls}>{children}</Link>;
  if (/^https:\/\//i.test(href)) return <a href={href} target="_blank" rel="noopener noreferrer nofollow" className={cls}>{children}</a>;
  return <>{children}</>;
}
