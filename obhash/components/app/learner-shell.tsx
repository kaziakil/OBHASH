"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { Check, CircleCheckBig, Lock, Menu, Sparkles, X } from "lucide-react";
import { Assistant } from "@/components/app/assistant";
import { AgeCheck } from "@/components/auth/age-check";
import { ConsentCheck } from "@/components/auth/consent-check";
import { ClosedAccount } from "@/components/auth/closed-account";
import { leaveAccount } from "@/components/auth/your-data";
import { useAuthGate } from "@/components/auth/session-sync";
import { isExamRoute } from "@/lib/assistant/tools";
import { jobsOpen } from "@/lib/jobs/open";
import { usePhases, type PhaseState } from "@/lib/use-readiness";
import { cn } from "@/lib/utils";
import { useHydrated, useLearnerStore } from "@/store/client/learner-store";
import { usePrepareAssessment, useResultSync, useRole } from "@/store/queries";

type Item = { href: string; label: string; done?: boolean; /** Uses AI, so it is no link on test pages */ ai?: boolean };
type Group = { title: string; state?: PhaseState; items: Item[] };

export function LearnerShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { onboarded: done, profile, confirmedSkills, targetRoleId, baseline, reassessment } = useLearnerStore();
  // Onboarding counts only once the basic profile is really there.
  const onboarded = done && !!profile?.name;
  // On whichever page the learner lands after choosing a role: get its first questions written, so the test is ready when they open it.
  const hydrated = useHydrated();
  const role = useRole(targetRoleId ?? "");
  usePrepareAssessment(targetRoleId, hydrated && onboarded && !baseline && !!role.data?.hasTest);
  const [open, setOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const chatPanel = useRef<HTMLDivElement>(null);
  const chatButton = useRef<HTMLButtonElement>(null);
  // The button and the panel replace each other, so focus is handed over instead of being lost.
  useEffect(() => {
    if (!chatOpen) return;
    chatPanel.current?.querySelector("textarea")?.focus();
    return () => {
      // The ref is read late on purpose: the button is only back on the page after the panel closes.
      // Focus that has already moved to the page stays there: only lost focus goes to the button.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      requestAnimationFrame(() => { if (!document.activeElement || document.activeElement === document.body) chatButton.current?.focus(); });
    };
  }, [chatOpen]);
  // The panel floats over the page, so Escape closes it from anywhere: a focused item behind it can always be seen (WCAG 2.4.11).
  useEffect(() => {
    if (!chatOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !e.defaultPrevented) setChatOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [chatOpen]);
  const exam = isExamRoute(pathname);
  const [know, learn, prove] = usePhases(onboarded);
  // Home is the chat itself, so the side chat is not shown there.
  const home = pathname === "/chat";
  const side = !exam && !home;

  // Gate on the Neon session, not only the store, so a fresh Google login isn't bounced to /sign-in.
  const auth = useAuthGate();
  useResultSync(auth.ready && !auth.closed && auth.signedIn && onboarded);
  useEffect(() => {
    if (!auth.ready || auth.closed) return;
    if (!auth.signedIn) router.replace("/sign-in");
    else if (!onboarded) router.replace("/onboarding");
  }, [auth.ready, auth.closed, auth.signedIn, onboarded, router]);

  const groups: Group[] = [
    { title: "Home", items: [{ href: "/chat", label: "Chat with your guide" }, { href: "/dashboard", label: "Progress" }] },
    {
      title: "1 · Know your level",
      state: know,
      items: [
        { href: "/cv", label: "My skills", done: confirmedSkills.length > 0 },
        { href: "/roles", label: "Target role", done: !!targetRoleId },
        { href: "/assessment/check", label: "Assessments", done: !!baseline },
        { href: "/readiness", label: "Readiness report", done: !!baseline },
      ],
    },
    {
      title: "2 · Learn and practise",
      state: learn,
      items: [
        { href: "/path", label: "Learning path" },
        { href: "/coach", label: "Coach", ai: true },
        { href: "/interview", label: "Mock interview", ai: true },
      ],
    },
    {
      title: "3 · Prove it and apply",
      state: prove,
      items: [
        { href: "/reassess", label: "Re-assessment", done: !!reassessment },
        { href: "/uplift", label: "Uplift report", done: !!reassessment },
        { href: "/portfolio", label: "Portfolio" },
        { href: "/cv-builder", label: "CV builder" },
        ...(jobsOpen ? [{ href: "/jobs", label: "Job matches" }] : []),
        { href: "/pivots", label: "Explore roles" },
      ],
    },
    {
      title: "Account",
      items: [
        { href: "/profile", label: "My profile" },
        { href: "/plans", label: "Plans" },
        { href: "/settings", label: "Settings" },
      ],
    },
  ];

  if (auth.ready && auth.closed) return <ClosedAccount />;
  if (!auth.ready || !auth.signedIn || !onboarded) {
    return <div role="status" className="flex min-h-screen items-center justify-center text-sm text-muted-foreground"><p>Loading…</p></div>;
  }

  if (auth.askAge && !exam) return <AgeCheck />; // never over a running test: it is asked on the next page
  if (auth.askConsent && !exam) return <ConsentCheck />;

  const nav = (
    <nav aria-label="Main" onClick={(e) => { if ((e.target as HTMLElement).closest("a")) setOpen(false); }} className="flex flex-1 flex-col gap-4 overflow-y-auto p-3">
      {groups.map((g) => (
        <div key={g.title}>
          <div className="mb-1 flex items-center justify-between gap-1.5 px-2">
            <span className="whitespace-nowrap text-[11px] font-semibold text-muted-foreground">{g.title}</span>
            {g.state === "done" && <CircleCheckBig className="size-3.5 shrink-0 text-primary" role="img" aria-label="done" />}
            {g.state && g.state !== "done" && (
              <span
                className={cn(
                  "shrink-0 whitespace-nowrap border border-transparent px-1 py-0.5 text-[10px] font-medium leading-none",
                  g.state === "now" && "border-primary text-primary",
                  g.state === "later" && "bg-muted text-muted-foreground",
                )}
              >
                {g.state === "now" ? "Now" : "Later"}
              </span>
            )}
          </div>
          <ul className={g.state ? "ml-3 border-l pl-1" : ""}>
            {g.items.map((it) => {
              const base = it.href === "/assessment/check" ? "/assessment" : it.href;
              const active = pathname === it.href || pathname === base || pathname.startsWith(base + "/") || (it.href === "/interview" && /^\/(voice|video)-interview/.test(pathname)) || (it.href === "/settings" && /^\/(reminders|agent-access)$/.test(pathname));
              if (it.ai && exam) {
                return (
                  <li key={it.href} className="flex items-center justify-between px-2 py-1.5 text-sm text-muted-foreground">
                    <span>{it.label}<span className="sr-only">, locked on test pages</span></span>
                    <Lock className="size-3.5" aria-hidden />
                  </li>
                );
              }
              return (
                <li key={it.href}>
                  <Link
                    href={it.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center justify-between px-2 py-1.5 text-sm hover:bg-muted",
                      active && "bg-primary/10 font-medium text-primary",
                    )}
                  >
                    {it.label}
                    {it.done && <Check className="size-3.5 text-primary" aria-label="done" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  const footer = (
    <div className="border-t p-3 text-sm">
      <Link href="/profile" className="font-medium hover:underline">{profile?.name}</Link>
      <div className="text-xs text-muted-foreground">All features open</div>
      <button
        // Full page load to home, so the shell's "not signed in → /sign-in" redirect can't win the race.
        onClick={() => void leaveAccount()}
        className="mt-2 text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
      >
        Sign out
      </button>
    </div>
  );

  return (
    // With the assistant sidebar (xl), the page scrolls inside its own column, so its scrollbar sits beside the
    // content instead of next to the assistant's own scrollbar at the window edge.
    <div className={cn("flex min-h-screen", side && "xl:h-dvh xl:overflow-hidden")}>
      {/* Grey until hovered, so the page and chat stay in focus. Only the logo is faded: faded text fails the contrast rule (1.4.3).
          Keyboard focus also brings the colour back; a mouse click does not keep it (focus-visible, not focus-within). */}
      <aside aria-label="Sidebar" className="sticky top-0 group/side hidden h-screen w-52 shrink-0 flex-col border-r bg-sidebar text-muted-foreground grayscale transition-[filter,color] duration-300 hover:text-foreground hover:grayscale-0 has-[:focus-visible]:text-foreground has-[:focus-visible]:grayscale-0 motion-reduce:transition-none md:flex print:hidden">
        <Link href="/chat" className="flex h-14 items-center border-b px-4">
          <Image src="/brand/obhash-logo-primary.svg" alt="OBHASH SkillBridge" width={140} height={28} priority className="opacity-60 transition-opacity duration-300 group-hover/side:opacity-100 group-has-[:focus-visible]/side:opacity-100 motion-reduce:transition-none" />
        </Link>
        {nav}
        {footer}
      </aside>

      {/* relative: keeps absolutely placed content (sr-only labels) inside this scroll area, so it can't stretch the page. */}
      <div className={cn("relative flex min-w-0 flex-1 flex-col", side && "xl:scroll-pt-8 xl:overflow-y-auto")}>
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-background px-4 md:hidden print:hidden">
          <Link href="/chat"><Image src="/brand/obhash-logo-primary.svg" alt="OBHASH SkillBridge" width={120} height={24} /></Link>
          <button aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)} className="p-2"><Menu className="size-5" /></button>
        </header>
        <Dialog.Root open={open} onOpenChange={setOpen}>
          <Dialog.Portal>
            <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/40 md:hidden" />
            <Dialog.Popup className="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col bg-sidebar outline-none md:hidden">
              <div className="flex h-14 items-center justify-between border-b px-4">
                <Dialog.Title className="font-heading font-semibold">Menu</Dialog.Title>
                <button aria-label="Close menu" onClick={() => setOpen(false)} className="p-2"><X className="size-5" /></button>
              </div>
              {nav}
              {footer}
            </Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>
        {/* Below xl there is room at the end, so the last link can scroll clear of the floating assistant button. */}
        {/* Home (chat) fills the whole area so its scrollbar sits at the window edge; other pages keep a readable width. */}
        <main id="main" className={home ? "flex min-h-0 w-full flex-1 flex-col" : cn("mx-auto w-full max-w-5xl flex-1 p-4 sm:p-6 lg:p-8", side && "max-xl:pb-20")}>{children}</main>
      </div>

      {/* Assistant: same conversation on every page. Right sidebar on wide screens, a floating panel below that.
          Hidden while an assessment is open: tests are taken without AI. */}
      {side && (
        <>
          {/* Grey until hovered or typed in, like the left sidebar. It keeps its colour while the assistant needs attention (data-awake). */}
          <aside className={cn(
            "sticky top-0 hidden h-screen w-80 shrink-0 border-l text-muted-foreground grayscale transition-[filter,color] duration-300 motion-reduce:transition-none xl:flex print:hidden",
            "hover:text-foreground hover:grayscale-0 has-[:focus-visible]:text-foreground has-[:focus-visible]:grayscale-0 has-[[data-awake]]:text-foreground has-[[data-awake]]:grayscale-0",
          )} aria-label="Assistant sidebar">
            <Assistant className="h-full w-full border-0" />
          </aside>
          {chatOpen ? (
            <div ref={chatPanel} className="fixed inset-x-3 bottom-3 z-40 h-[min(36rem,80dvh)] shadow-xl sm:left-auto sm:w-96 xl:hidden print:hidden">
              <Assistant className="h-full" onClose={() => setChatOpen(false)} />
            </div>
          ) : (
            <button
              ref={chatButton} type="button" onClick={() => setChatOpen(true)} aria-label="Open assistant"
              className="fixed bottom-4 right-4 z-40 flex items-center gap-2 bg-primary px-4 py-3 text-sm font-medium text-primary-foreground shadow-lg hover:bg-[color-mix(in_oklab,var(--primary),black_15%)] xl:hidden print:hidden"
            >
              <Sparkles className="size-4" aria-hidden />Assistant
            </button>
          )}
        </>
      )}
    </div>
  );
}
