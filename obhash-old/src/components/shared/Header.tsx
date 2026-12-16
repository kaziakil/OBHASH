"use client";

import React, { useEffect, useRef, useState, useSyncExternalStore, Suspense } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { APP_METADATA } from "@/config/constants";
import { useLanguage } from "@/lib/i18n/context";
import { resetLocalDemoSessionAction } from "@/apps/actions";
import { ProfileSwitcherModal } from "@/components/shared/ProfileSwitcherModal";
import type { PublicGuestProfile } from "@/core/guest-store";

const APP_LINKS = [
  { href: "/apps/career-readiness", en: "Career Readiness", bn: "ক্যারিয়ার প্রস্তুতি" },
  { href: "/apps/personal-development", en: "Personal Development", bn: "ব্যক্তিগত বিকাশ" },
  { href: "/apps/critical-thinking", en: "Critical Thinking", bn: "সমালোচনামূলক চিন্তা" },
  { href: "/apps/lifelong-learning", en: "Lifelong Learning", bn: "আজীবন শিক্ষা" },
  { href: "/apps/creative-development", en: "Creative Development", bn: "সৃজনশীল বিকাশ" },
];

interface ActivityPointer {
  title: string;
  href: string;
}

function subscribeActivity(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", callback);
  window.addEventListener("obhash:activity-updated", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("obhash:activity-updated", callback);
  };
}

function getCtaStateSnapshot(): string {
  try {
    const last = localStorage.getItem("obhash_last_activity");
    if (last) return last;
    const onboard = localStorage.getItem("obhash_onboarding_profile");
    if (onboard) {
      const parsed = JSON.parse(onboard) as {
        primaryAppSlug?: string;
        primaryMicroNicheId?: string;
        goalId?: string;
      };
      if (parsed.primaryAppSlug) {
        return JSON.stringify({
          title: parsed.goalId ? parsed.goalId.replace(/-/g, " ") : parsed.primaryAppSlug,
          href: `/apps/${parsed.primaryAppSlug}${
            parsed.primaryMicroNicheId ? `?niche=${parsed.primaryMicroNicheId}` : ""
          }`,
        });
      }
    }
  } catch {
    // Ignore storage errors
  }
  return "";
}

function HeaderContent() {
  const [studiosMenuOpen, setStudiosMenuOpen] = useState(false);
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [activeProfileName, setActiveProfileName] = useState("Explorer");
  const [resetting, setResetting] = useState(false);
  const pathname = usePathname() || "/";
  const router = useRouter();
  const { lang, toggleLang } = useLanguage();

  const avatarContainerRef = useRef<HTMLDivElement | null>(null);
  const menuItemsRef = useRef<Array<HTMLAnchorElement | HTMLButtonElement | null>>([]);

  const rawCta = useSyncExternalStore(
    subscribeActivity,
    getCtaStateSnapshot,
    () => ""
  );

  let returningActivity: ActivityPointer | null = null;
  if (rawCta) {
    try {
      returningActivity = JSON.parse(rawCta) as ActivityPointer;
    } catch {
      returningActivity = null;
    }
  }

  const isInsideActivity = pathname.startsWith("/apps/") && pathname !== "/apps";
  const isProgressActive =
    pathname.startsWith("/progress") ||
    pathname.startsWith("/journey") ||
    pathname.startsWith("/portfolio") ||
    pathname.startsWith("/growth");

  useEffect(() => {
    if (!avatarMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        avatarContainerRef.current &&
        !avatarContainerRef.current.contains(e.target as Node)
      ) {
        setAvatarMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAvatarMenuOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [avatarMenuOpen]);

  const handleAvatarMenuKeyDown = (e: React.KeyboardEvent) => {
    const items = menuItemsRef.current.filter(Boolean);
    if (items.length === 0) return;
    const currentIndex = items.findIndex((el) => el === document.activeElement);

    if (e.key === "ArrowDown") {
      e.preventDefault();
      const next = items[(currentIndex + 1) % items.length];
      next?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const prev = items[(currentIndex - 1 + items.length) % items.length];
      prev?.focus();
    } else if (e.key === "Escape") {
      setAvatarMenuOpen(false);
    }
  };

  const handleResetDemo = async () => {
    setResetting(true);
    try {
      await resetLocalDemoSessionAction();
      localStorage.removeItem("obhash_onboarding_profile");
      localStorage.removeItem("obhash_last_activity");
      document.cookie = "obhash_onboarding_prefs=; path=/; max-age=0";
      window.dispatchEvent(new Event("obhash:activity-updated"));
      setAvatarMenuOpen(false);
      router.refresh();
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
      {/* Left Zone: Logo */}
      <Link href="/" className="flex items-center gap-2.5 group rounded-full p-1 -ml-1 shrink-0">
        <span
          aria-hidden="true"
          className="w-[26px] h-[26px] rounded-[7px] shrink-0 shadow-[0_0_16px_rgba(124,108,255,0.35)]"
          style={{
            background: "conic-gradient(from 135deg, #7C6CFF, #3EE6C4, #FFB547, #7C6CFF)",
          }}
        />
        <span className="font-extrabold tracking-[0.04em] text-sm text-[var(--ai-text)]">
          {APP_METADATA.name}
        </span>
      </Link>

      {/* Center Zone (>= 860px): Home, Studios, My Progress */}
      <nav
        aria-label="Main navigation"
        className="hidden min-[860px]:flex items-center gap-1 text-xs font-medium text-[var(--ai-muted)]"
      >
        <Link
          href="/"
          aria-current={pathname === "/" ? "page" : undefined}
          className={`px-3.5 py-1.5 rounded-full transition-colors ${
            pathname === "/"
              ? "bg-[var(--ai-panel)] text-[var(--ai-text)] border border-[var(--ai-panel-border)] font-semibold"
              : "border border-transparent hover:text-[var(--ai-text)] hover:bg-[var(--ai-panel)]"
          }`}
        >
          {lang === "bn" ? "হোম" : "Home"}
        </Link>

        {/* Studios Dropdown */}
        <div
          className="relative"
          onMouseEnter={() => setStudiosMenuOpen(true)}
          onMouseLeave={() => setStudiosMenuOpen(false)}
        >
          <button
            type="button"
            onClick={() => setStudiosMenuOpen((v) => !v)}
            aria-expanded={studiosMenuOpen}
            className={`px-3.5 py-1.5 rounded-full transition-colors flex items-center gap-1 ${
              pathname.startsWith("/apps")
                ? "bg-[var(--ai-panel)] text-[var(--ai-text)] border border-[var(--ai-panel-border)] font-semibold"
                : "border border-transparent hover:text-[var(--ai-text)] hover:bg-[var(--ai-panel)]"
            }`}
          >
            <span>{lang === "bn" ? "স্টুডিও" : "Studios"}</span>
            <span
              className={`text-xs inline-block transition-transform duration-150 ${
                studiosMenuOpen ? "rotate-180" : ""
              }`}
            >
              ▾
            </span>
          </button>
          {studiosMenuOpen && (
            <div className="absolute left-0 top-full pt-2 w-60 z-50 motion-dropdown-in">
              <div className="rounded-[var(--ai-radius-card)] border border-[var(--ai-panel-border)] bg-[var(--ai-bg)]/95 backdrop-blur-xl shadow-2xl p-1.5 space-y-0.5">
                <Link
                  href="/apps"
                  onClick={() => setStudiosMenuOpen(false)}
                  className="block px-3 py-2 rounded-[var(--ai-radius-row)] text-xs font-bold text-[var(--ai-accent-text)] hover:bg-[var(--ai-panel)] transition-colors"
                >
                  {lang === "bn" ? "সবগুলো স্টুডিও দেখুন →" : "All 5 Studios →"}
                </Link>
                <div className="border-t border-[var(--ai-panel-border)] my-1" />
                {APP_LINKS.map((app) => (
                  <Link
                    key={app.href}
                    href={app.href}
                    onClick={() => setStudiosMenuOpen(false)}
                    className={`block px-3 py-2 rounded-[var(--ai-radius-row)] text-xs transition-colors ${
                      pathname.startsWith(app.href)
                        ? "bg-[var(--ai-panel)] text-[var(--ai-text)] font-bold"
                        : "text-[var(--ai-muted)] hover:text-[var(--ai-text)] hover:bg-[var(--ai-panel)]"
                    }`}
                  >
                    {lang === "bn" ? app.bn : app.en}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        <Link
          href="/progress"
          aria-current={isProgressActive ? "page" : undefined}
          className={`px-3.5 py-1.5 rounded-full transition-colors ${
            isProgressActive
              ? "bg-[var(--ai-panel)] text-[var(--ai-text)] border border-[var(--ai-panel-border)] font-semibold"
              : "border border-transparent hover:text-[var(--ai-text)] hover:bg-[var(--ai-panel)]"
          }`}
        >
          {lang === "bn" ? "আমার অগ্রগতি" : "My Progress"}
        </Link>
      </nav>

      {/* Right Zone: Language Toggle, One Stateful Primary CTA, Profile Avatar Menu */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent("obhash:open-command-palette"))}
          aria-label="Open command palette"
          className="motion-press hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-[var(--ai-panel-border)] bg-[var(--ai-panel)] hover:bg-[var(--ai-panel-hover)] text-[13px] text-[var(--ai-muted)] hover:text-[var(--ai-text)] transition-colors"
        >
          <span>⌘K</span>
        </button>

        <button
          type="button"
          onClick={toggleLang}
          aria-label="Toggle language between English and Bangla"
          className="motion-press ai-glass-panel px-3 py-1.5 rounded-full text-xs font-bold text-[var(--ai-text)] hover:bg-[var(--ai-panel-hover)] transition-colors"
        >
          {lang === "en" ? "বাংলা" : "EN"}
        </button>

        {/* Stateful Single Primary CTA (hidden inside an activity) */}
        {!isInsideActivity && (
          <Link
            href={returningActivity ? returningActivity.href : "/onboarding"}
            title={
              returningActivity
                ? `Continue: ${returningActivity.title}`
                : "Start your path"
            }
            className="motion-press inline-flex items-center justify-center text-xs font-bold px-4 py-2 rounded-full bg-[var(--ai-button-primary-bg)] text-[var(--ai-button-primary-text)] shadow-[0_0_24px_rgba(124,108,255,0.45)] hover:-translate-y-0.5 hover:shadow-[0_0_30px_rgba(124,108,255,0.65)] transition-[transform,box-shadow,opacity] duration-200 max-w-[180px] sm:max-w-[240px] break-words"
          >
            {returningActivity
              ? lang === "bn"
                ? `চালিয়ে যান: ${returningActivity.title}`
                : `Continue: ${returningActivity.title}`
              : lang === "bn"
              ? "আপনার যাত্রা শুরু করুন"
              : "Start your path"}
          </Link>
        )}

        {/* Profile Avatar Menu */}
        <div className="relative" ref={avatarContainerRef}>
          <button
            type="button"
            onClick={() => setAvatarMenuOpen((v) => !v)}
            aria-label="Open profile menu"
            aria-haspopup="menu"
            aria-expanded={avatarMenuOpen}
            className="motion-press w-9 h-9 rounded-full border border-[var(--ai-panel-border)] bg-[var(--ai-panel)] hover:bg-[var(--ai-panel-hover)] flex items-center justify-center text-xs font-bold text-[var(--ai-text)] transition-colors"
          >
            <span aria-hidden="true">
              {activeProfileName.slice(0, 2).toUpperCase() || "EX"}
            </span>
          </button>

          {avatarMenuOpen && (
            <div
              role="menu"
              aria-label="Profile options"
              onKeyDown={handleAvatarMenuKeyDown}
              className="absolute right-0 top-full mt-2 w-52 rounded-[var(--ai-radius-card)] border border-[var(--ai-panel-border)] bg-[var(--ai-bg)]/95 backdrop-blur-xl shadow-2xl p-1.5 space-y-0.5 z-50 motion-dropdown-in"
            >
              <Link
                ref={(el) => {
                  menuItemsRef.current[0] = el;
                }}
                role="menuitem"
                href="/settings"
                onClick={() => setAvatarMenuOpen(false)}
                className="block px-3 py-2 rounded-[var(--ai-radius-row)] text-xs font-medium text-[var(--ai-text)] hover:bg-[var(--ai-panel)] transition-colors"
              >
                {lang === "bn" ? "সেটিংস" : "Settings"}
              </Link>
              <button
                ref={(el) => {
                  menuItemsRef.current[1] = el;
                }}
                type="button"
                role="menuitem"
                onClick={() => {
                  setAvatarMenuOpen(false);
                  setSwitcherOpen(true);
                }}
                className="w-full text-left px-3 py-2 rounded-[var(--ai-radius-row)] text-xs font-medium text-[var(--ai-text)] hover:bg-[var(--ai-panel)] transition-colors"
              >
                {lang === "bn" ? "প্রোফাইল পরিবর্তন" : "Switch profile"}
              </button>
              <div className="border-t border-[var(--ai-panel-border)] my-1" />
              <button
                ref={(el) => {
                  menuItemsRef.current[2] = el;
                }}
                type="button"
                role="menuitem"
                disabled={resetting}
                onClick={handleResetDemo}
                className="w-full text-left px-3 py-2 rounded-[var(--ai-radius-row)] text-xs font-semibold text-[var(--ai-assisted)] hover:bg-[var(--ai-assisted-soft)] transition-colors disabled:opacity-50"
              >
                {resetting
                  ? "Resetting..."
                  : lang === "bn"
                  ? "ডেমো সেশন রিসেট"
                  : "Reset demo session"}
              </button>
            </div>
          )}
        </div>
      </div>

      <ProfileSwitcherModal
        open={switcherOpen}
        onClose={() => setSwitcherOpen(false)}
        onProfileChanged={(p: PublicGuestProfile) => setActiveProfileName(p.display_name)}
      />
    </div>
  );
}

export function Header() {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-[var(--ai-panel-border)] bg-[var(--ai-bg)]/75 backdrop-blur-xl">
      <Suspense fallback={<div className="max-w-7xl mx-auto px-4 h-16" />}>
        <HeaderContent />
      </Suspense>
    </header>
  );
}
