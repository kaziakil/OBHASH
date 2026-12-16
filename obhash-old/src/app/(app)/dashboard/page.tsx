import React from "react";
import { connection } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  fetchIndependenceProfile,
  fetchPersonalizedRecommendations,
  fetchUserEvidence,
} from "@/core";
import { V2DashboardClient } from "@/components/dashboard/V2DashboardClient";

export default async function DashboardPage() {
  await connection();
  const supabase = await createServerSupabaseClient();
  let user = null;
  let profile = null;

  if (supabase) {
    const { data } = await supabase.auth.getUser();
    user = data.user;

    if (user) {
      const { data: profileData } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("id", user.id)
        .maybeSingle();

      profile = profileData;
    }
  }

  const userId = user?.id || "demo-session-user";

  const [v2Recommendations, v2Evidence, v2Independence] = await Promise.all([
    fetchPersonalizedRecommendations(userId, 4),
    fetchUserEvidence(userId),
    fetchIndependenceProfile(userId),
  ]);

  const serverDisplayName =
    profile?.display_name ||
    user?.user_metadata?.display_name ||
    user?.email?.split("@")[0] ||
    "Explorer";

  return (
    <V2DashboardClient
      serverDisplayName={serverDisplayName}
      v2Evidence={v2Evidence}
      v2Recommendations={v2Recommendations}
      v2Independence={v2Independence}
    />
  );
}
