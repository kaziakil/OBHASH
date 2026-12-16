import React from "react";
import Link from "next/link";
import { connection } from "next/server";
import { getUserCoachingSessions } from "@/lib/coach/actions";
import { getActiveGrowthJourney } from "@/lib/journeys/actions";
import { getUserCapabilityProfiles } from "@/lib/assessments/actions";
import { fetchCompetencyGaps, fetchUserEvidence } from "@/core";
import { getPersistenceContext } from "@/core/persistence";
import { CoachHubClient } from "./CoachHubClient";

export default async function CoachPage() {
  await connection();
  const ctx = await getPersistenceContext();
  const userId = ctx.userId || "demo-session-user";

  const [sessions, activeJourney, capabilityProfiles, coreGaps, coreEvidence] =
    await Promise.all([
      getUserCoachingSessions(),
      getActiveGrowthJourney(),
      getUserCapabilityProfiles(),
      fetchCompetencyGaps(userId),
      fetchUserEvidence(userId),
    ]);

  const priorityGaps = coreGaps
    .filter((g) => g.currentLevel !== "Proficient" && g.currentLevel !== "Advanced")
    .slice(0, 3);

  return (
    <div className="space-y-6">
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#161421] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F5257] dark:text-teal-300">
              Growth Coach • Connected to Your Progress
            </span>
            <p className="text-xs text-zinc-600 dark:text-zinc-300">
              Guided by your <strong>{coreEvidence.length}</strong> recorded activities.{" "}
              {priorityGaps.length > 0 && (
                <>
                  Current focus areas:{" "}
                  <strong>{priorityGaps.map((g) => g.competencyName).join(", ")}</strong>.
                </>
              )}
            </p>
          </div>
          <Link
            href="/apps"
            className="px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 hover:border-[#0F5257] text-xs font-bold shrink-0 self-start md:self-auto"
          >
            Practice in 5 Apps →
          </Link>
        </div>
      </section>

      <CoachHubClient
        initialSessions={sessions}
        activeJourney={activeJourney}
        capabilityProfiles={capabilityProfiles}
      />
    </div>
  );
}
