"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, LazyMotion, domAnimation, m } from "framer-motion";
import { APP_METADATA } from "@/config/constants";
import { useLanguage } from "@/lib/i18n/context";
import { MOTION_EASE, useMotionPreference } from "@/lib/motion";
import { Pill, ProgressBar, Button, GlassCard } from "@/components/ui";
import { ProfileSwitcherModal } from "@/components/shared/ProfileSwitcherModal";
import { AppShellProvider, useAppShell } from "./AppShellContext";
import type { PublicGuestProfile } from "@/core/guest-store";

const SIDEBAR_ITEMS = [
  {
    href: "/today",
    en: "Today",
    bn: "আজ",
    match: (p: string) => p === "/today",
    icon: (
      <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
      </svg>
    ),
  },
  {
    href: "/apps",
    en: "Studios",
    bn: "স্টুডিও",
    match: (p: string) => p.startsWith("/apps"),
    icon: (
      <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
      </svg>
    ),
  },
  {
    href: "/progress",
    en: "Progress",
    bn: "অগ্রগতি",
    match: (p: string) =>
      p.startsWith("/progress") ||
      p.startsWith("/journey") ||
      p.startsWith("/portfolio") ||
      p.startsWith("/growth"),
    icon: (
      <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
      </svg>
    ),
  },
  {
    href: "/coach",
    en: "Coach",
    bn: "সহায়ক",
    match: (p: string) => p.startsWith("/coach"),
    icon: (
      <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
      </svg>
    ),
  },
  {
    href: "/settings",
    en: "Settings",
    bn: "সেটিংস",
    match: (p: string) => p.startsWith("/settings"),
    icon: (
      <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
  },
];

function AppShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const { lang, toggleLang } = useLanguage();
  const { hasUnsavedWork, setHasUnsavedWork, activityProgress, activityMode } = useAppShell();

  const [collapsed, setCollapsed] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const [activeProfileName, setActiveProfileName] = useState("Explorer");
  const [progressTickCount, setProgressTickCount] = useState(0);
  const [flyingEvidence, setFlyingEvidence] = useState(false);
  const { reduced, reduceEffects } = useMotionPreference();

  const isFocusMode = pathname.startsWith("/apps/") && pathname !== "/apps";

  useEffect(() => {
    document.documentElement.dataset.reduceEffects = reduceEffects ? "true" : "false";
  }, [reduceEffects]);

  useEffect(() => {
    const onEvidenceLanded = () => {
      if (!reduced) {
        setFlyingEvidence(true);
        setTimeout(() => {
          setFlyingEvidence(false);
          setProgressTickCount((c) => c + 1);
        }, 550);
      } else {
        setProgressTickCount((c) => c + 1);
      }
    };
    window.addEventListener("obhash:evidence-landed", onEvidenceLanded);
    return () => window.removeEventListener("obhash:evidence-landed", onEvidenceLanded);
  }, [reduced]);

  // Prefetch likely next routes
  useEffect(() => {
    router.prefetch("/today");
    router.prefetch("/apps");
    router.prefetch("/progress");
  }, [router]);

  // Save & restore scroll position per section
  useEffect(() => {
    const key = `obhash_scroll:${pathname}`;
    try {
      const saved = sessionStorage.getItem(key);
      if (saved) {
        const y = parseInt(saved, 10);
        if (!Number.isNaN(y) && y > 0) {
          requestAnimationFrame(() => window.scrollTo(0, y));
        }
      }
    } catch {
      // Ignore
    }

    const onScroll = () => {
      try {
        sessionStorage.setItem(key, String(Math.round(window.scrollY)));
      } catch {
        // Ignore
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  const handleFocusExit = () => {
    if (hasUnsavedWork) {
      setExitConfirmOpen(true);
    } else {
      router.push("/apps");
    }
  };

  return (
    <div className="flex-1 flex flex-col min-[860px]:flex-row min-h-0">
      {/* Desktop Collapsible Left Sidebar (hidden in Focus Mode & < 860px) */}
      {!isFocusMode && (
        <aside
          aria-label="App navigation"
          className={`hidden min-[860px]:flex flex-col justify-between shrink-0 border-r border-[var(--ai-panel-border)] bg-[var(--ai-bg)]/70 backdrop-blur-xl sticky top-0 h-[100dvh] transition-[width] duration-200 ease-[var(--ease-standard)] ${
            collapsed ? "w-[72px]" : "w-60"
          }`}
        >
          <div className="p-3 space-y-4">
            {/* Brand + Collapse Toggle */}
            <div className="flex items-center justify-between gap-2 px-1 py-1">
              <Link href="/today" className="flex items-center gap-2.5 min-w-0">
                <span
                  aria-hidden="true"
                  className="w-[26px] h-[26px] rounded-[7px] shrink-0 shadow-[0_0_16px_rgba(124,108,255,0.35)]"
                  style={{
                    background: "conic-gradient(from 135deg, #7C6CFF, #3EE6C4, #FFB547, #7C6CFF)",
                  }}
                />
                {!collapsed && (
                  <span className="font-extrabold tracking-[0.04em] text-sm text-[var(--ai-text)] break-words">
                    {APP_METADATA.name}
                  </span>
                )}
              </Link>
              <button
                type="button"
                onClick={() => setCollapsed((c) => !c)}
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                className="p-1.5 rounded-lg text-[var(--ai-muted)] hover:text-[var(--ai-text)] hover:bg-[var(--ai-panel)] transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d={collapsed ? "M13 5l7 7-7 7M5 5l7 7-7 7" : "M11 19l-7-7 7-7m8 14l-7-7 7-7"}
                  />
                </svg>
              </button>
            </div>

            {/* Sidebar Links */}
            <nav aria-label="Main navigation" className="space-y-1">
              {SIDEBAR_ITEMS.map((item) => {
                const isActive = item.match(pathname);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch
                    title={lang === "bn" ? item.bn : item.en}
                    aria-current={isActive ? "page" : undefined}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-[var(--ai-radius-row)] text-xs font-semibold transition-colors ${
                      isActive
                        ? "bg-[var(--ai-panel)] text-[var(--ai-text)] border border-[var(--ai-panel-border)]"
                        : "text-[var(--ai-muted)] hover:text-[var(--ai-text)] hover:bg-[var(--ai-panel)]/60 border border-transparent"
                    } ${collapsed ? "justify-center px-0" : ""}`}
                  >
                    <span className={isActive ? "text-[var(--ai-accent-text)]" : ""}>
                      {item.icon}
                    </span>
                    {!collapsed && (
                      <span className="break-words flex-1">{lang === "bn" ? item.bn : item.en}</span>
                    )}
                    {!collapsed && item.href === "/progress" && progressTickCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-[var(--ai-independent-soft)] text-[var(--ai-independent)] text-xs font-bold tabular-nums">
                        +{progressTickCount}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Bottom Sidebar Controls */}
          <div className="p-3 border-t border-[var(--ai-panel-border)] space-y-2">
            <div className={`flex items-center gap-1.5 ${collapsed ? "flex-col" : ""}`}>
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent("obhash:open-command-palette"))}
                aria-label="Open command palette"
                className="motion-press flex-1 px-2.5 py-1.5 rounded-full border border-[var(--ai-panel-border)] bg-[var(--ai-panel)] text-[13px] text-[var(--ai-muted)] hover:text-[var(--ai-text)] text-center"
              >
                ⌘K
              </button>
              <button
                type="button"
                onClick={toggleLang}
                aria-label="Toggle language between English and Bangla"
                className="motion-press flex-1 px-2.5 py-1.5 rounded-full border border-[var(--ai-panel-border)] bg-[var(--ai-panel)] text-xs font-bold text-[var(--ai-text)]"
              >
                {lang === "en" ? "বাংলা" : "EN"}
              </button>
            </div>

            <button
              type="button"
              onClick={() => setSwitcherOpen(true)}
              aria-label="Open profile menu"
              className={`w-full flex items-center gap-2.5 p-2 rounded-[var(--ai-radius-row)] border border-[var(--ai-panel-border)] bg-[var(--ai-panel)] hover:bg-[var(--ai-panel-hover)] transition-colors ${
                collapsed ? "justify-center" : ""
              }`}
            >
              <span className="w-7 h-7 rounded-full bg-[var(--ai-accent-soft)] text-[var(--ai-accent-text)] flex items-center justify-center text-[13px] font-bold shrink-0">
                {activeProfileName.slice(0, 2).toUpperCase() || "EX"}
              </span>
              {!collapsed && (
                <div className="min-w-0 text-left">
                  <span className="text-xs font-bold text-[var(--ai-text)] block break-words">
                    {activeProfileName}
                  </span>
                  <span className="text-xs text-[var(--ai-muted)] block">
                    Switch / Recovery
                  </span>
                </div>
              )}
            </button>
          </div>
        </aside>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Focus Mode Slim Top Bar (inside /apps/[appSlug]) */}
        {isFocusMode && (
          <header className="sticky top-0 z-40 h-14 border-b border-[var(--ai-panel-border)] bg-[var(--ai-bg)]/85 backdrop-blur-xl px-4 sm:px-6 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={handleFocusExit}
              className="motion-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--ai-panel-border)] bg-[var(--ai-panel)] hover:bg-[var(--ai-panel-hover)] text-xs font-semibold text-[var(--ai-text)]"
            >
              <span>←</span>
              <span>{lang === "bn" ? "বের হন" : "Exit"}</span>
            </button>

            <div className="flex-1 max-w-xs hidden sm:block">
              <ProgressBar
                value={activityProgress}
                max={100}
                variant={activityMode === "independent" ? "independent" : "ai_assisted"}
                label="Focus activity progress"
              />
            </div>

            <div className="flex items-center gap-2">
              <Pill variant={activityMode === "independent" ? "independent" : "ai_assisted"}>
                {activityMode === "independent"
                  ? lang === "bn"
                    ? "স্বাধীন"
                    : "Independent"
                  : lang === "bn"
                  ? "এআই-সহায়ক"
                  : "AI-assisted"}
              </Pill>
              <button
                type="button"
                onClick={toggleLang}
                aria-label="Toggle language between English and Bangla"
                className="motion-press px-2.5 py-1 rounded-full border border-[var(--ai-panel-border)] bg-[var(--ai-panel)] text-[13px] font-bold text-[var(--ai-text)]"
              >
                {lang === "en" ? "বাংলা" : "EN"}
              </button>
            </div>
          </header>
        )}

        {/* Route Change Transition Wrapper (220ms fade/slide) */}
        <LazyMotion features={domAnimation}>
          <m.main
            key={pathname}
            initial={reduced ? { opacity: 1 } : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduced ? 0 : 0.22, ease: MOTION_EASE }}
            className="flex-1 flex flex-col"
          >
            {children}
          </m.main>

          <AnimatePresence>
            {flyingEvidence && (
              <m.div
                aria-hidden="true"
                initial={{ opacity: 0.95, scale: 1, x: 0, y: 0 }}
                animate={{ opacity: 0, scale: 0.55, x: -320, y: -220 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.55, ease: MOTION_EASE }}
                className="fixed bottom-24 right-8 z-50 px-3 py-1.5 rounded-full bg-[var(--ai-independent)] text-[#080B1A] text-xs font-bold shadow-xl pointer-events-none"
              >
                +1 Evidence → Portfolio
              </m.div>
            )}
          </AnimatePresence>
        </LazyMotion>
      </div>

      {/* Mobile Bottom Tab Bar (< 860px, hidden in Focus Mode): Today, Studios, Progress, Profile */}
      {!isFocusMode && (
        <nav
          aria-label="Mobile bottom navigation"
          className="min-[860px]:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--ai-panel-border)] bg-[var(--ai-bg)]/90 backdrop-blur-xl px-2 py-1.5"
        >
          <div className="grid grid-cols-4 gap-1">
            <Link
              href="/today"
              aria-current={pathname === "/today" ? "page" : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-[var(--ai-radius-row)] text-xs font-semibold ${
                pathname === "/today"
                  ? "bg-[var(--ai-panel)] text-[var(--ai-text)] border border-[var(--ai-panel-border)]"
                  : "text-[var(--ai-muted)] border border-transparent"
              }`}
            >
              {SIDEBAR_ITEMS[0].icon}
              <span>{lang === "bn" ? "আজ" : "Today"}</span>
            </Link>
            <Link
              href="/apps"
              aria-current={pathname.startsWith("/apps") ? "page" : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-[var(--ai-radius-row)] text-xs font-semibold ${
                pathname.startsWith("/apps")
                  ? "bg-[var(--ai-panel)] text-[var(--ai-text)] border border-[var(--ai-panel-border)]"
                  : "text-[var(--ai-muted)] border border-transparent"
              }`}
            >
              {SIDEBAR_ITEMS[1].icon}
              <span>{lang === "bn" ? "স্টুডিও" : "Studios"}</span>
            </Link>
            <Link
              href="/progress"
              aria-current={pathname.startsWith("/progress") ? "page" : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-[var(--ai-radius-row)] text-xs font-semibold ${
                pathname.startsWith("/progress")
                  ? "bg-[var(--ai-panel)] text-[var(--ai-text)] border border-[var(--ai-panel-border)]"
                  : "text-[var(--ai-muted)] border border-transparent"
              }`}
            >
              {SIDEBAR_ITEMS[2].icon}
              <span>{lang === "bn" ? "অগ্রগতি" : "Progress"}</span>
            </Link>
            <button
              type="button"
              onClick={() => setSwitcherOpen(true)}
              className="flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-[var(--ai-radius-row)] text-xs font-semibold text-[var(--ai-muted)] hover:text-[var(--ai-text)] border border-transparent"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              <span>{lang === "bn" ? "প্রোফাইল" : "Profile"}</span>
            </button>
          </div>
        </nav>
      )}

      {/* Unsaved Work Exit Confirmation Dialog */}
      {exitConfirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Unsaved work confirmation"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
        >
          <GlassCard padding="md" className="w-full max-w-sm space-y-4 bg-[var(--ai-bg)]/95">
            <h2 className="text-base font-bold text-[var(--ai-text)]">
              You have unsaved work
            </h2>
            <p className="text-xs text-[var(--ai-muted)]">
              Exiting now will discard your unsubmitted draft in this activity.
            </p>
            <div className="flex items-center justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setExitConfirmOpen(false)}>
                Stay
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setHasUnsavedWork(false);
                  setExitConfirmOpen(false);
                  router.push("/apps");
                }}
              >
                Exit anyway
              </Button>
            </div>
          </GlassCard>
        </div>
      )}

      <ProfileSwitcherModal
        open={switcherOpen}
        onClose={() => setSwitcherOpen(false)}
        onProfileChanged={(p: PublicGuestProfile) => setActiveProfileName(p.display_name)}
      />
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <AppShellProvider>
      <Suspense fallback={<div className="flex-1 flex flex-col">{children}</div>}>
        <AppShellInner>{children}</AppShellInner>
      </Suspense>
    </AppShellProvider>
  );
}
