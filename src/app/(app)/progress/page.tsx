import React from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import {
  fetchCompetencyGaps,
  fetchPersonalizedRecommendations,
  fetchUserEvidence,
  fetchIndependenceProfile,
  getCompetencyBySlug,
} from "@/core";
import { getPersistenceContext } from "@/core/persistence";
import { OBHASH_APPLICATIONS, getMicroNicheById } from "@/apps/registry";
import {
  ProgressTabsClient,
  type ProgressTab,
} from "@/components/progress/ProgressTabsClient";
import type { EnrichedEvidence } from "@/components/portfolio/PortfolioClient";
import type { EnrichedIndependenceDimension } from "@/components/growth/IndependenceProfileClient";
import type { AppSlug } from "@/core/types";

export default async function ProgressPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  await connection();
  const params = await searchParams;
  const rawTab = params.tab;
  const initialTab: ProgressTab =
    rawTab === "portfolio" || rawTab === "independence" ? rawTab : "pathways";

  const ctx = await getPersistenceContext();
  const userId = ctx.userId || "demo-session-user";

  const [gaps, baseRecommendations, rawCoreEvidence, v2Profile] = await Promise.all([
    fetchCompetencyGaps(userId),
    fetchPersonalizedRecommendations(userId, 6),
    fetchUserEvidence(userId),
    fetchIndependenceProfile(userId),
  ]);

  let onboardingPrefs: {
    primaryAppSlug?: AppSlug;
    primaryMicroNicheId?: string;
    level?: string;
    weeklyTime?: string;
    goalLabel?: string;
  } | null = null;
  try {
    const cookieStore = await cookies();
    const raw = cookieStore.get("obhash_onboarding_prefs")?.value;
    if (raw) {
      onboardingPrefs = JSON.parse(decodeURIComponent(raw));
    }
  } catch {
    onboardingPrefs = null;
  }

  const personalizedFirst = onboardingPrefs?.primaryAppSlug
    ? (() => {
        const micro = onboardingPrefs.primaryMicroNicheId
          ? getMicroNicheById(onboardingPrefs.primaryMicroNicheId)
          : undefined;
        return {
          id: `onboarding-${onboardingPrefs.primaryMicroNicheId || onboardingPrefs.primaryAppSlug}`,
          applicationSlug: onboardingPrefs.primaryAppSlug,
          competencySlug: micro?.competencySlug || "onboarding-focus",
          priority: "high" as const,
          title: micro
            ? `${micro.titleEn} — Baseline Diagnostic`
            : `${onboardingPrefs.goalLabel || "Selected Studio"} — Baseline Diagnostic`,
          reason: `Tailored to your onboarding goal (${onboardingPrefs.level || "starter"}, ${onboardingPrefs.weeklyTime || "5h/wk"}).`,
          actionUrl: `/apps/${onboardingPrefs.primaryAppSlug}${
            onboardingPrefs.primaryMicroNicheId
              ? `?niche=${onboardingPrefs.primaryMicroNicheId}`
              : ""
          }`,
          ruleApplied: "onboarding-goal-priority",
        };
      })()
    : null;

  const recommendations = personalizedFirst
    ? [
        personalizedFirst,
        ...baseRecommendations.filter((r) => r.actionUrl !== personalizedFirst.actionUrl),
      ].slice(0, 6)
    : baseRecommendations;

  const seenKeys = new Set<string>();
  const coreEvidence = rawCoreEvidence.filter((ev) => {
    const key = ev.sourceId ? `${ev.sourceType}:${ev.sourceId}` : ev.id;
    if (seenKeys.has(key)) return false;
    seenKeys.add(key);
    return true;
  });

  const enrichedEvidence: EnrichedEvidence[] = coreEvidence.map((ev) => {
    const app = OBHASH_APPLICATIONS.find((a) => a.slug === ev.applicationSlug);
    const comp = getCompetencyBySlug(ev.competencySlug);
    const originHref = ev.microNicheId
      ? `/apps/${ev.applicationSlug}?niche=${ev.microNicheId}`
      : `/apps/${ev.applicationSlug}`;

    return {
      ...ev,
      appName: app?.nameEn || ev.applicationSlug,
      appNumber: app?.number || "01",
      competencyName: comp?.nameEn || ev.competencySlug,
      originHref,
    };
  });

  const dimensions: EnrichedIndependenceDimension[] = v2Profile.dimensions.map((dim) => {
    const app = OBHASH_APPLICATIONS.find((a) => a.slug === dim.applicationSlug);
    return {
      competencySlug: dim.competencySlug,
      competencyName: dim.competencyName,
      applicationSlug: dim.applicationSlug,
      appName: app?.nameEn || dim.applicationSlug,
      appNumber: app?.number || "01",
      verificationStatus: dim.verificationStatus,
      averageIndependentScore: dim.averageIndependentScore,
      independentEvidenceCount: dim.independentEvidenceCount,
      averageAiAssistedScore: dim.averageAiAssistedScore,
      aiAssistedEvidenceCount: dim.aiAssistedEvidenceCount,
      latestEvidenceTitle: dim.recentRecords[0]?.title || null,
    };
  });

  return (
    <ProgressTabsClient
      initialTab={initialTab}
      hasExplicitTabParam={Boolean(rawTab)}
      recommendations={recommendations}
      gaps={gaps}
      enrichedEvidence={enrichedEvidence}
      independentCount={v2Profile.independentCount}
      aiAssistedCount={v2Profile.aiAssistedCount}
      dimensions={dimensions}
      rawEvidence={coreEvidence}
    />
  );
}
