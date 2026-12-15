"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useLanguage } from "@/lib/i18n/context";

const TABS = [
  {
    href: "/",
    en: "Home",
    bn: "হোম",
    match: (p: string) => p === "/",
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0h6" />
      </svg>
    ),
  },
  {
    href: "/apps",
    en: "Studios",
    bn: "স্টুডিও",
    match: (p: string) => p.startsWith("/apps"),
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
      </svg>
    ),
  },
  {
    href: "/progress?tab=pathways",
    en: "Journey",
    bn: "যাত্রা",
    match: (p: string, tab: string | null) =>
      p.startsWith("/journey") || (p.startsWith("/progress") && (!tab || tab === "pathways")),
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
      </svg>
    ),
  },
  {
    href: "/progress?tab=portfolio",
    en: "Portfolio",
    bn: "পোর্টফোলিও",
    match: (p: string, tab: string | null) =>
      p.startsWith("/portfolio") || (p.startsWith("/progress") && tab === "portfolio"),
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
      </svg>
    ),
  },
  {
    href: "/progress?tab=independence",
    en: "Growth",
    bn: "বিকাশ",
    match: (p: string, tab: string | null) =>
      p.startsWith("/growth") || (p.startsWith("/progress") && tab === "independence"),
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
      </svg>
    ),
  },
];

function MobileBottomTabBarContent() {
  const pathname = usePathname() || "/";
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const { lang } = useLanguage();

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="min-[860px]:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--ai-panel-border)] bg-[var(--ai-bg)]/90 backdrop-blur-xl px-2 py-1.5"
    >
      <div className="grid grid-cols-5 gap-1">
        {TABS.map((tab) => {
          const isActive = tab.match(pathname, tabParam);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={isActive ? "page" : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-[var(--ai-radius-row)] text-xs font-semibold transition-colors ${
                isActive
                  ? "bg-[var(--ai-panel)] text-[var(--ai-text)] border border-[var(--ai-panel-border)]"
                  : "text-[var(--ai-muted)] hover:text-[var(--ai-text)] border border-transparent"
              }`}
            >
              <span className={isActive ? "text-[var(--ai-accent-text)]" : ""}>
                {tab.icon}
              </span>
              <span className="break-words max-w-full">
                {lang === "bn" ? tab.bn : tab.en}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function MobileBottomTabBar() {
  return (
    <Suspense fallback={null}>
      <MobileBottomTabBarContent />
    </Suspense>
  );
}
