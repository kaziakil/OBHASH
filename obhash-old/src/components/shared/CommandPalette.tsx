"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { OBHASH_APPLICATIONS } from "@/apps/registry";
import { STUDIO_COLORS } from "@/apps/studio-colors";
import { useLanguage } from "@/lib/i18n/context";

interface PaletteItem {
  id: string;
  category: "Studio" | "Focus Area" | "Activity";
  title: string;
  subtitle: string;
  href: string;
  color?: string;
}

export function CommandPalette() {
  const router = useRouter();
  const { lang } = useLanguage();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const allItems = useMemo<PaletteItem[]>(() => {
    const studios: PaletteItem[] = OBHASH_APPLICATIONS.map((app) => ({
      id: `studio-${app.slug}`,
      category: "Studio",
      title: lang === "bn" ? app.nameBn : app.nameEn,
      subtitle: lang === "bn" ? app.purposeBn : app.purposeEn,
      href: `/apps/${app.slug}`,
      color: STUDIO_COLORS[app.slug],
    }));

    const focusAreas: PaletteItem[] = OBHASH_APPLICATIONS.flatMap((app) =>
      app.niches.flatMap((niche) =>
        niche.microNiches.map((m) => ({
          id: `focus-${m.id}`,
          category: "Focus Area" as const,
          title: lang === "bn" ? m.titleBn : m.titleEn,
          subtitle: `${lang === "bn" ? app.nameBn : app.nameEn} • ${niche.title}`,
          href: `/apps/${app.slug}?niche=${m.id}`,
          color: STUDIO_COLORS[app.slug],
        }))
      )
    );

    const activities: PaletteItem[] = [
      {
        id: "act-journey",
        category: "Activity",
        title: lang === "bn" ? "আমার যাত্রা" : "My Journey & Pathways",
        subtitle: "Personalized milestones and competency gaps",
        href: "/journey",
      },
      {
        id: "act-portfolio",
        category: "Activity",
        title: lang === "bn" ? "আমার পোর্টফোলিও" : "My Portfolio",
        subtitle: "Grouped evidence artifacts and attempt history",
        href: "/portfolio",
      },
      {
        id: "act-growth",
        category: "Activity",
        title: lang === "bn" ? "স্বাধীনতা প্রোফাইল" : "Independence Profile & Timeline",
        subtitle: "Independent vs AI-assisted capability timeline",
        href: "/growth/independence",
      },
      {
        id: "act-dashboard",
        category: "Activity",
        title: lang === "bn" ? "ড্যাশবোর্ড" : "Personal Capability Dashboard",
        subtitle: "Workspace overview and active focus",
        href: "/dashboard",
      },
      {
        id: "act-onboarding",
        category: "Activity",
        title: lang === "bn" ? "গাইডেড শুরু" : "3-Step Goal Onboarding",
        subtitle: "Set your goal, level, and weekly plan",
        href: "/onboarding",
      },
      {
        id: "act-coach",
        category: "Activity",
        title: lang === "bn" ? "এআই সহায়ক" : "AI Growth Coach",
        subtitle: "Context-aware capability coaching",
        href: "/coach",
      },
    ];

    return [...studios, ...activities, ...focusAreas];
  }, [lang]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems.slice(0, 10);
    return allItems
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
      )
      .slice(0, 12);
  }, [allItems, query]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    const handleOpenEvent = () => setOpen(true);

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("obhash:open-command-palette", handleOpenEvent);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("obhash:open-command-palette", handleOpenEvent);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const id = requestAnimationFrame(() => {
      setActiveIndex(0);
      inputRef.current?.focus();
    });
    return () => cancelAnimationFrame(id);
  }, [open]);

  if (!open) return null;

  const navigateTo = (href: string) => {
    setOpen(false);
    setQuery("");
    router.push(href);
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (results.length > 0 ? (prev + 1) % results.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        results.length > 0 ? (prev - 1 + results.length) % results.length : 0
      );
    } else if (e.key === "Enter" && results[activeIndex]) {
      e.preventDefault();
      navigateTo(results[activeIndex].href);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search studios, focus areas, and activities"
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-sm px-4 pt-20"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-xl rounded-[var(--ai-radius-card)] border border-[var(--ai-panel-border)] bg-[var(--ai-bg)]/95 backdrop-blur-xl shadow-2xl overflow-hidden motion-dropdown-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-[var(--ai-panel-border)] px-4 py-3">
          <svg
            className="w-4 h-4 text-[var(--ai-muted)] shrink-0"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={handleInputKeyDown}
            placeholder={
              lang === "bn"
                ? "স্টুডিও, ফোকাস ক্ষেত্র বা কার্যক্রম খুঁজুন..."
                : "Search studios, focus areas, or activities..."
            }
            className="w-full bg-transparent text-sm text-[var(--ai-text)] placeholder:text-[var(--ai-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="px-2 py-0.5 rounded-md border border-[var(--ai-panel-border)] text-xs text-[var(--ai-muted)] hover:text-[var(--ai-text)]"
          >
            ESC
          </button>
        </div>

        <ul className="max-h-80 overflow-y-auto p-2 space-y-1">
          {results.length === 0 ? (
            <li className="px-3 py-6 text-center text-xs text-[var(--ai-muted)]">
              No matching studios, focus areas, or activities found.
            </li>
          ) : (
            results.map((item, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => navigateTo(item.href)}
                    className={`w-full text-left px-3 py-2.5 rounded-[var(--ai-radius-row)] flex items-center justify-between gap-3 transition-colors ${
                      isSelected
                        ? "bg-[var(--ai-panel)] border border-[var(--ai-panel-border)]"
                        : "border border-transparent hover:bg-[var(--ai-panel)]/60"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        aria-hidden="true"
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: item.color || "var(--ai-accent)" }}
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[var(--ai-text)] break-words">
                          {item.title}
                        </p>
                        <p className="text-[13px] text-[var(--ai-muted)] break-words">
                          {item.subtitle}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs text-[var(--ai-muted)] shrink-0">
                      {item.category}
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </div>
    </div>
  );
}
