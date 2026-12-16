import React from "react";
import { connection } from "next/server";
import {
  fetchPersonalizedRecommendations,
  fetchUserEvidence,
} from "@/core";
import { getPersistenceContext } from "@/core/persistence";
import { getGuestProfile } from "@/core/guest-store";
import { TodayClient } from "@/components/today/TodayClient";

export default async function TodayPage() {
  await connection();
  const ctx = await getPersistenceContext();
  const userId = ctx.userId || "demo-session-user";

  const [recommendations, evidence] = await Promise.all([
    fetchPersonalizedRecommendations(userId, 1),
    fetchUserEvidence(userId),
  ]);

  const guestProfile = getGuestProfile(userId);
  const displayName = guestProfile?.display_name || "Explorer";

  return (
    <TodayClient
      displayName={displayName}
      nextRecommendation={recommendations[0] || null}
      recentEvidence={evidence}
    />
  );
}
