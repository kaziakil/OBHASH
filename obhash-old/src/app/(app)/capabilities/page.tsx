import React from "react";
import Link from "next/link";
import { connection } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  COMPETENCY_TAXONOMY,
  PROFICIENCY_DESCRIPTIONS,
  PROFICIENCY_LEVELS,
  fetchCompetencyGaps,
  fetchPersonalizedRecommendations,
} from "@/core";
import { OBHASH_APPLICATIONS } from "@/apps/registry";

async function resolveUserId(): Promise<string> {
  try {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) return user.id;
    }
  } catch {
    // Fallback when unconfigured
  }
  return "demo-session-user";
}

export default async function MyCapabilitiesPage() {
  await connection();
  const userId = await resolveUserId();
  const [gaps, recommendations] = await Promise.all([
    fetchCompetencyGaps(userId),
    fetchPersonalizedRecommendations(userId, 4),
  ]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#0F5257]">
            OBHASH Core • Human Capability Engine
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-white mt-1">
            My Capabilities
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
            Track your 5-level progression (Emerging → Advanced) across all five OBHASH applications.
          </p>
        </div>
        <Link
          href="/growth/independence"
          className="px-4 py-2 rounded-xl bg-[#0F5257] text-white text-xs font-bold hover:bg-[#0B3E42] self-start"
        >
          View Independence Profile →
        </Link>
      </div>

      {/* 5-Level Proficiency Scale */}
      <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#161421] p-5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-500 mb-3">
          Proficiency Framework (v2.0.0 MVP)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          {PROFICIENCY_LEVELS.map((level, idx) => (
            <div
              key={level}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3 bg-zinc-50 dark:bg-zinc-900/60"
            >
              <div className="text-xs font-extrabold text-[#0F5257]">
                {idx + 1}. {level}
              </div>
              <p className="text-[11px] text-zinc-600 dark:text-zinc-400 mt-1">
                {PROFICIENCY_DESCRIPTIONS[level].en}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Competency Matrix by Application */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-zinc-900 dark:text-white">
          Competency Matrix Across Applications
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {COMPETENCY_TAXONOMY.map((comp) => {
            const gap = gaps.find((g) => g.competencySlug === comp.slug);
            const app = OBHASH_APPLICATIONS.find((a) => a.slug === comp.applicationSlug);
            return (
              <div
                key={comp.slug}
                className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#161421] p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                      {app?.nameEn}
                    </span>
                    <h3 className="font-bold text-sm text-zinc-900 dark:text-white">
                      {comp.nameEn}
                    </h3>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#0F5257]/10 text-[#0F5257] shrink-0">
                    {gap?.currentLevel || "Unassessed"}
                  </span>
                </div>

                <p className="text-xs text-zinc-600 dark:text-zinc-400">
                  {comp.definitionEn}
                </p>

                <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                  <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/20 p-2.5">
                    <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300 block">
                      Independent Score
                    </span>
                    <span className="font-extrabold text-sm text-emerald-900 dark:text-emerald-100">
                      {gap && gap.independentScore > 0 ? `${gap.independentScore}/5` : "Not yet"}
                    </span>
                  </div>
                  <div className="rounded-lg bg-amber-50 dark:bg-amber-950/20 p-2.5">
                    <span className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300 block">
                      AI-Assisted Score
                    </span>
                    <span className="font-extrabold text-sm text-amber-900 dark:text-amber-100">
                      {gap && gap.aiAssistedScore > 0 ? `${gap.aiAssistedScore}/5` : "Not yet"}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-zinc-100 dark:border-zinc-800 text-xs">
                  <span className="text-zinc-500">{gap?.gapSummary}</span>
                  <Link
                    href={`/apps/${comp.applicationSlug}`}
                    className="font-bold text-[#0F5257] hover:underline shrink-0 ml-2"
                  >
                    Practice →
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Personalized Recommendations */}
      {recommendations.length > 0 && (
        <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#161421] p-6 space-y-3">
          <h2 className="text-base font-bold text-zinc-900 dark:text-white">
            Recommended Next Activities
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {recommendations.map((rec) => (
              <Link
                key={rec.id}
                href={rec.actionUrl}
                className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:border-[#0F5257] transition-colors block"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-zinc-900 dark:text-white">
                    {rec.title}
                  </span>
                  <span className="text-[10px] uppercase font-bold text-[#0F5257]">
                    {rec.priority}
                  </span>
                </div>
                <p className="text-xs text-zinc-500 mt-1">{rec.reason}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
