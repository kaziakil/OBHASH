import React from "react";
import Link from "next/link";
import { APP_METADATA } from "@/config/constants";

export function Footer() {
  return (
    <footer className="border-t border-[var(--ai-panel-border)] bg-[var(--ai-bg)]/80 backdrop-blur-md py-14 text-sm text-[var(--ai-muted)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-8 pb-10 border-b border-[var(--ai-panel-border)]">
          {/* Brand & Manifesto Column */}
          <div className="md:col-span-2 space-y-3 max-w-sm">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="w-[26px] h-[26px] rounded-[7px] shrink-0"
                style={{
                  background: "conic-gradient(from 135deg, #7C6CFF, #3EE6C4, #FFB547, #7C6CFF)",
                }}
              />
              <span className="font-extrabold text-lg tracking-tight text-[var(--ai-text)]">
                {APP_METADATA.name}
              </span>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[var(--ai-accent-soft)] text-[var(--ai-accent-text)] border border-[var(--ai-accent)]/30">
                Phase 8 · Launch Ready
              </span>
            </div>
            <p className="text-xs text-[var(--ai-muted)] leading-relaxed">
              AI should help people become more capable, not more dependent. A human-centered platform designed to cultivate Critical Thinking, Creative Problem-Solving, and Curiosity through guided inquiry and authentic performance.
            </p>
            <div className="pt-2 text-[13px] font-medium text-zinc-400 flex items-center gap-2">
              <span>Target Audience: Ages 18–30</span>
              <span>•</span>
              <span>Team PastForward</span>
            </div>
          </div>

          {/* Platform Exploration */}
          <div className="space-y-2.5">
            <span className="font-bold tracking-normal text-[#17151F] dark:text-zinc-100 text-xs">
              Platform Journey
            </span>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/assessment" className="hover:text-[#5B3BFF] transition-colors">
                  1. Capability Assessment
                </Link>
              </li>
              <li>
                <Link href="/journey" className="hover:text-[#5B3BFF] transition-colors">
                  2. Personalized Journey
                </Link>
              </li>
              <li>
                <Link href="/coach" className="hover:text-[#5B3BFF] transition-colors">
                  3. Socratic AI Coach
                </Link>
              </li>
              <li>
                <Link href="/challenges" className="hover:text-[#5B3BFF] transition-colors">
                  4. Practical Challenges
                </Link>
              </li>
              <li>
                <Link href="/growth/independence" className="hover:text-[#5B3BFF] transition-colors font-medium text-zinc-700 dark:text-zinc-300">
                  5. Independence Engine
                </Link>
              </li>
              <li>
                <Link href="/portfolio" className="hover:text-[#5B3BFF] transition-colors">
                  6. Growth Portfolio
                </Link>
              </li>
            </ul>
          </div>

          {/* Capabilities & Evidence */}
          <div className="space-y-2.5">
            <span className="font-bold tracking-normal text-[#17151F] dark:text-zinc-100 text-xs">
              Core Capabilities
            </span>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/assessment/critical-thinking" className="hover:text-[#5B3BFF] transition-colors">
                  Critical Thinking
                </Link>
              </li>
              <li>
                <Link href="/assessment/creative-problem-solving" className="hover:text-[#5B3BFF] transition-colors">
                  Creative Problem-Solving
                </Link>
              </li>
              <li>
                <Link href="/assessment/curiosity" className="hover:text-[#5B3BFF] transition-colors">
                  Curiosity Cultivation
                </Link>
              </li>
              <li>
                <Link href="/p/alex-chen" className="hover:text-[#5B3BFF] text-[#5B3BFF] font-semibold transition-colors">
                  Live Portfolio Showcase ↗
                </Link>
              </li>
            </ul>
          </div>

          {/* Access & Verification */}
          <div className="space-y-2.5">
            <span className="font-bold tracking-normal text-[#17151F] dark:text-zinc-100 text-xs">
              Access & Integrity
            </span>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/docs" className="hover:text-[#5B3BFF] text-[#5B3BFF] font-semibold transition-colors">
                  Live Docs & Pitch Deck ↗
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-[#5B3BFF] transition-colors">
                  Sign In
                </Link>
              </li>
              <li>
                <Link href="/signup" className="hover:text-[#5B3BFF] transition-colors">
                  Create Account
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-[#5B3BFF] transition-colors">
                  User Dashboard
                </Link>
              </li>
              <li>
                <Link href="/api/health" className="hover:text-[#5B3BFF] transition-colors">
                  System Health & Uptime
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Credits & Copyright */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-400">
          <div>
            © 2026 OBHASH · Team PastForward · Built for International Competition Evaluation
          </div>
          <div className="flex items-center gap-4 text-[13px]">
            <span>Human-Centered Intelligence</span>
            <span>•</span>
            <span>Zero Unassisted Outsourcing</span>
            <span>•</span>
            <span>Verifiable Capability Growth</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
