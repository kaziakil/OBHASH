"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { sections, type Group } from "./docs-sections";

const G = "#16a34a";
const groups: { name: Group; label: string; dot: string }[] = [
  { name: "Pitch", label: "Pitch deck", dot: G },
  { name: "Technical", label: "Technical docs", dot: "#0a0a0a" },
];
const groupLabel = (g: Group) => groups.find((x) => x.name === g)!.label;

/* All text in an element, with a space between separate pieces. */
function words(el: HTMLElement) {
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const out: string[] = [];
  while (w.nextNode()) out.push(w.currentNode.textContent ?? "");
  return out.join(" ").replace(/\s+/g, " ").trim();
}

/* Turns the print copy of every section into Markdown. */
function toMarkdown(root: HTMLElement) {
  const out: string[] = [];
  const text = (el: Element) => words(el as HTMLElement);
  const walk = (el: Element) => {
    const t = el.tagName;
    if (t === "H1") return out.push(`\n# ${text(el)}\n`);
    if (t === "H2") return out.push(`\n## ${text(el)}\n`);
    if (t === "P") return out.push(`${text(el)}\n`);
    if (t === "LI") return out.push(`- ${text(el)}`);
    if (t === "TABLE") {
      const rows = [...el.querySelectorAll("tr")].map((r) => `| ${[...r.children].map(text).join(" | ")} |`);
      const cols = el.querySelector("tr")?.children.length ?? 1;
      rows.splice(1, 0, `|${" --- |".repeat(cols)}`);
      return out.push("", ...rows, "");
    }
    if (t === "DL") return [...el.children].forEach((d) => out.push(`- **${text(d.children[0])}:** ${text(d.children[1])}`));
    if (t === "svg") return out.push(`_Diagram: ${el.getAttribute("aria-label") ?? ""}_\n`);
    [...el.children].forEach(walk);
  };
  walk(root);
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
}

export function DocsDeck() {
  const [i, setI] = useState(-1); // -1 = cover
  const [q, setQ] = useState("");
  const [menu, setMenu] = useState(false);
  const [toast, setToast] = useState("");
  const lock = useRef(0);
  const main = useRef<HTMLDivElement>(null);
  const all = useRef<HTMLDivElement>(null);
  const exportButton = useRef<HTMLButtonElement>(null);
  const exportMenu = useRef<HTMLDivElement>(null);
  const total = sections.length;
  const [texts, setTexts] = useState<string[]>([]);
  useEffect(() => {
    const els = all.current ? [...all.current.querySelectorAll<HTMLElement>("[data-sec]")] : [];
    setTexts(els.map(words));
  }, []);

  const go = useCallback((n: number) => {
    const next = Math.max(-1, Math.min(total - 1, n));
    setI(next);
    main.current?.scrollTo(0, 0);
    history.replaceState(null, "", next < 0 ? "/docs" : `/docs#${sections[next].id}`);
  }, [total]);

  /** Opens a section from a button that then goes away or is switched off, so focus moves to the section. */
  const open = (n: number) => { go(n); main.current?.focus({ preventScroll: true }); };
  /** Focus in the menu goes back to its button instead of being lost. */
  const closeMenu = () => {
    if (exportMenu.current?.contains(document.activeElement)) exportButton.current?.focus();
    setMenu(false);
  };

  useEffect(() => {
    const sync = () => {
      const n = sections.findIndex((s) => s.id === location.hash.slice(1));
      setI(n);
    };
    sync();
    addEventListener("hashchange", sync);
    return () => removeEventListener("hashchange", sync);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (e.key === "Escape") closeMenu();
      // Not a single character key: those get in the way of speech input.
      if (e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); document.getElementById("docs-search")?.focus(); return; }
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || e.ctrlKey || e.metaKey || e.altKey) return;
      // Scroll a long section to its end before moving on, as the wheel does.
      const el = main.current;
      const by = { ArrowDown: 80, ArrowUp: -80, PageDown: 0.85 * (el?.clientHeight ?? 0), PageUp: -0.85 * (el?.clientHeight ?? 0) }[e.key];
      if (el && by && (by > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 2 : el.scrollTop > 0)) { e.preventDefault(); el.scrollBy({ top: by }); return; }
      if (["ArrowDown", "ArrowRight", "PageDown"].includes(e.key)) { e.preventDefault(); go(i + 1); }
      if (["ArrowUp", "ArrowLeft", "PageUp"].includes(e.key)) { e.preventDefault(); go(i - 1); }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [i, go]);

  const onWheel = (e: React.WheelEvent) => {
    const el = main.current;
    if (el && el.scrollHeight > el.clientHeight + 4) {
      const atTop = el.scrollTop <= 0, atEnd = el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
      if ((e.deltaY > 0 && !atEnd) || (e.deltaY < 0 && !atTop)) return;
    }
    if (Math.abs(e.deltaY) < 20 || Date.now() - lock.current < 700) return;
    lock.current = Date.now();
    go(i + (e.deltaY > 0 ? 1 : -1));
  };

  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(""), 2200); };
  const exportMd = () => {
    if (!all.current) return;
    const url = URL.createObjectURL(new Blob([toMarkdown(all.current)], { type: "text/markdown" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "obhash-docs.md" });
    a.click(); URL.revokeObjectURL(url); closeMenu(); flash("Markdown downloaded");
  };
  const exportPdf = () => { closeMenu(); setTimeout(() => print(), 50); };
  const copyLink = async () => {
    await navigator.clipboard.writeText(location.href);
    closeMenu(); flash("Link copied");
  };

  // Search titles first, then the words inside each section (read from the print copy).
  const hits = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return null;
    return sections.map((s, n) => {
      const inTitle = (s.label + " " + s.title).toLowerCase().includes(term);
      const body = texts[n] ?? "";
      const at = body.toLowerCase().indexOf(term);
      return inTitle || at >= 0 ? { s, n, snip: !inTitle && at >= 0 ? body.slice(Math.max(0, at - 30), at + 60) : "" } : null;
    }).filter(Boolean).slice(0, 8) as { s: (typeof sections)[number]; n: number; snip: string }[];
  }, [q, texts]);

  const s = i >= 0 ? sections[i] : null;
  const firstTech = sections.findIndex((x) => x.group === "Technical");

  return (
    <>
      <div className="flex h-dvh flex-col bg-white text-neutral-900 print:hidden" style={{ fontFamily: "var(--font-inter), system-ui, sans-serif" }}>
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-neutral-200 px-4">
          <Link href="/" className="shrink-0"><Image src="/brand/obhash-logo-primary.svg" alt="OBHASH home" width={120} height={22} priority /></Link>
          <span className="hidden text-sm text-neutral-500 lg:inline">/ Docs and pitch</span>
          <div className="relative mx-auto w-full max-w-sm">
            <input id="docs-search" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && hits?.[0]) { open(hits[0].n); setQ(""); } if (e.key === "Escape") setQ(""); }} placeholder="Search docs… (Ctrl K)" aria-label="Search docs" className="h-9 w-full rounded-lg border border-neutral-500 bg-neutral-50 px-3 text-sm outline-none focus:border-neutral-900 focus:ring-2 focus:ring-neutral-500" />
            <p aria-live="polite" className="sr-only">{hits ? hits.length ? `${hits.length} ${hits.length === 1 ? "result" : "results"}` : `Nothing matches ${q}` : toast}</p>
            {hits && (
              <ul className="absolute inset-x-0 top-11 z-30 max-h-96 overflow-auto rounded-lg border border-neutral-200 bg-white p-1 shadow-lg">
                {hits.length ? hits.map((h) => (
                  <li key={h.s.id}>
                    <button onClick={() => { open(h.n); setQ(""); }} className="w-full rounded-md px-3 py-2 text-left hover:bg-neutral-100">
                      <span className="flex justify-between text-sm"><span>{h.s.title}</span><span className="text-xs text-neutral-500">{groupLabel(h.s.group)}</span></span>
                      {h.snip && <span className="mt-0.5 block truncate text-xs text-neutral-500">…{h.snip}…</span>}
                    </button>
                  </li>
                )) : <li className="px-3 py-2 text-sm text-neutral-500">Nothing matches “{q}”.</li>}
              </ul>
            )}
          </div>
          <span className="hidden font-mono text-xs text-neutral-500 sm:inline">{String(i + 1).padStart(2, "0")} / {total}</span>
          <div className="relative">
            <button ref={exportButton} onClick={() => setMenu((m) => !m)} aria-expanded={menu} className="rounded-lg border border-neutral-200 px-3 py-1.5 text-sm font-medium hover:bg-neutral-50">Export</button>
            {menu && (
              <div ref={exportMenu} className="absolute right-0 top-10 z-30 w-48 rounded-lg border border-neutral-200 bg-white p-1 text-sm shadow-lg">
                <button onClick={exportPdf} className="block w-full rounded-md px-3 py-2 text-left hover:bg-neutral-100">PDF (print)</button>
                <button onClick={exportMd} className="block w-full rounded-md px-3 py-2 text-left hover:bg-neutral-100">Markdown</button>
                <button onClick={copyLink} className="block w-full rounded-md px-3 py-2 text-left hover:bg-neutral-100">Copy link to this section</button>
              </div>
            )}
          </div>
          <Link href="/sign-in" className="hidden rounded-lg bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white sm:block">Try the demo</Link>
        </header>
        <div className="h-0.5 bg-neutral-100"><motion.div className="h-full" style={{ background: G }} animate={{ width: `${((i + 1) / total) * 100}%` }} /></div>

        {/* mobile section picker */}
        <nav aria-label="Sections" className="border-b border-neutral-200 px-4 py-2 md:hidden">
          <select aria-label="Jump to section" value={i} onChange={(e) => go(Number(e.target.value))} className="h-9 w-full rounded-lg border border-neutral-500 bg-white px-2 text-sm text-neutral-900">
            <option value={-1}>Cover</option>
            {groups.map((g) => <optgroup key={g.name} label={g.label}>{sections.map((x, n) => x.group === g.name && <option key={x.id} value={n}>{x.label}</option>)}</optgroup>)}
          </select>
        </nav>

        <div className="flex min-h-0 flex-1">
          <nav aria-label="Documentation" className="hidden w-60 shrink-0 overflow-y-auto border-r border-neutral-200 p-4 md:block">
            {groups.map((g) => (
              <div key={g.name} className="mb-6">
                <button onClick={() => go(sections.findIndex((x) => x.group === g.name))} className="mb-2 flex items-center gap-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-neutral-500 hover:text-neutral-700"><span className="size-1.5 rounded-full" style={{ background: g.dot }} />{g.label}</button>
                <ul className="space-y-0.5">
                  {sections.map((sl, n) => sl.group === g.name && (
                    <li key={sl.id}><a href={`#${sl.id}`} onClick={(e) => { e.preventDefault(); go(n); }} aria-current={n === i ? "page" : undefined} className={`block rounded-md px-2 py-1.5 text-sm transition-colors ${n === i ? "bg-green-50 font-medium text-green-800" : "text-neutral-600 hover:bg-neutral-100"}`}>{sl.label}</a></li>
                  ))}
                </ul>
              </div>
            ))}
            <p className="mt-8 flex items-center gap-2 px-2 text-xs text-neutral-500"><span className="rounded border border-neutral-200 px-1.5 py-0.5 font-mono">v1.0</span><span className="rounded bg-green-50 px-1.5 py-0.5 text-green-700">Live</span></p>
          </nav>

          <div className="relative flex min-w-0 flex-1 flex-col">
            <div ref={main} id="main" role="main" tabIndex={0} aria-label="Documentation section" onWheel={onWheel} className="min-h-0 flex-1 overflow-y-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-neutral-600">
              <AnimatePresence mode="wait">
                {s ? (
                  <motion.article key={s.id} initial={{ y: 20 }} animate={{ y: 0 }} exit={{ y: -12 }} transition={{ duration: 0.25 }} className="mx-auto max-w-3xl px-5 py-10 md:px-10">
                    <div className="flex items-center justify-between">
                      <span className={`rounded-md px-2 py-1 text-[11px] font-semibold uppercase tracking-wider ${s.group === "Pitch" ? "bg-green-50 text-green-700" : "bg-neutral-100 text-neutral-700"}`}>{groupLabel(s.group)}</span>
                      <span className="font-mono text-xs text-neutral-500">{i + 1} / {total}</span>
                    </div>
                    <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">{s.title}</h1>
                    <div className="mt-6 border-t border-neutral-200 pt-8">{s.body}</div>
                  </motion.article>
                ) : (
                  <motion.section key="cover" initial={{ y: 20 }} animate={{ y: 0 }} exit={{ y: -12 }} className="grid min-h-full place-items-center px-6 py-16 text-center" style={{ background: "radial-gradient(60% 50% at 50% 40%, rgba(22,163,74,.08), transparent)" }}>
                    <div>
                      <div className="flex justify-center gap-2 text-xs"><span className="rounded-md border border-neutral-200 px-2 py-0.5 font-mono">v1.0</span><span className="rounded-md bg-green-50 px-2 py-0.5 text-green-700">Live</span></div>
                      <h1 className="mt-5 text-5xl font-semibold tracking-tight sm:text-6xl">OBHASH SkillBridge</h1>
                      <p className="mx-auto mt-4 max-w-xl text-lg text-neutral-600">From CV to proven job-readiness. <strong className="text-neutral-900">AI coaches you, the score is earned without it.</strong></p>
                      <p className="mt-4 text-xs text-neutral-600">{total} sections · scroll or use ↑ ↓ · press Ctrl K to search</p>
                      <div className="mt-6 flex flex-wrap justify-center gap-3">
                        <button onClick={() => open(0)} className="rounded-lg bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white">View pitch deck</button>
                        <button onClick={() => open(firstTech)} className="rounded-lg border border-neutral-200 bg-white px-5 py-2.5 text-sm font-medium">Technical docs</button>
                      </div>
                    </div>
                  </motion.section>
                )}
              </AnimatePresence>
            </div>

            <footer className="flex h-12 shrink-0 items-center justify-between gap-3 border-t border-neutral-200 px-4 text-sm sm:px-6">
              <button onClick={() => (i <= 0 ? open : go)(i - 1)} disabled={i < 0} className="truncate text-neutral-500 hover:text-neutral-900 disabled:opacity-30">↑ {i > 0 ? sections[i - 1].label : "Previous"}</button>
              <div className="hidden lg:flex">
                {sections.map((sl, n) => <button key={sl.id} aria-label={sl.label} title={sl.label} onClick={() => go(n)} aria-current={n === i ? "true" : undefined} className="grid h-6 min-w-6 place-items-center"><span className="h-1.5 rounded-full transition-all" style={{ width: n === i ? 18 : 6, background: n === i ? G : "#737373" }} /></button>)}
              </div>
              <button onClick={() => (i >= total - 2 ? open : go)(i + 1)} disabled={i >= total - 1} className="truncate text-neutral-500 hover:text-neutral-900 disabled:opacity-30">{i < total - 1 ? sections[i + 1].label : "Next"} ↓</button>
            </footer>
          </div>
        </div>
        {toast && <div aria-hidden="true" className="fixed bottom-16 left-1/2 -translate-x-1/2 rounded-lg bg-neutral-900 px-4 py-2 text-sm text-white shadow-lg"><p>{toast}</p></div>}
      </div>

      {/* Every section stacked: used for print/PDF, Markdown export and full-text search. */}
      <div ref={all} className="hidden bg-white text-neutral-900 print:block" style={{ fontFamily: "var(--font-inter), system-ui, sans-serif" }}>
        <h1 className="px-10 pt-10 text-4xl font-semibold">OBHASH SkillBridge: docs and pitch</h1>
        {sections.map((x) => (
          <section key={x.id} data-sec={x.id} className="break-after-page px-10 py-8">
            <p className="text-xs font-semibold uppercase tracking-wider text-green-700">{groupLabel(x.group)}</p>
            <h2 className="mt-2 text-3xl font-semibold">{x.title}</h2>
            <div className="mt-6">{x.body}</div>
          </section>
        ))}
      </div>
    </>
  );
}
