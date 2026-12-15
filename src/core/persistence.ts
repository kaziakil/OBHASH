import { cookies } from "next/headers";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { ensureGuestProfile } from "./guest-store";

export const GUEST_PROFILE_COOKIE = "obhash_profile_id";
export const DEVICE_PROFILES_COOKIE = "obhash_device_profiles";

export type PersistenceContext =
  | {
      supabase: NonNullable<Awaited<ReturnType<typeof createServerSupabaseClient>>>;
      userId: string;
      mode: "supabase";
    }
  | {
      supabase: null;
      userId: string;
      mode: "memory-fallback";
    }
  | {
      supabase: NonNullable<Awaited<ReturnType<typeof createServerSupabaseClient>>>;
      userId: null;
      mode: "unauthenticated";
    };

async function resolveGuestProfileId(): Promise<string> {
  try {
    const cookieStore = await cookies();
    const cookieId = cookieStore.get(GUEST_PROFILE_COOKIE)?.value;
    if (cookieId && cookieId.length >= 8) {
      ensureGuestProfile(cookieId);
      return cookieId;
    }
  } catch {
    // Outside request scope (e.g., unit tests)
  }
  return "demo-session-user";
}

/**
 * Resolves the server-side persistence context.
 * When Supabase is configured, authentication is strictly enforced.
 * When Supabase credentials are absent, resolves the per-user guest profile_id from the httpOnly cookie.
 */
export async function getPersistenceContext(): Promise<PersistenceContext> {
  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      const profileId = await resolveGuestProfileId();
      return { supabase: null, userId: profileId, mode: "memory-fallback" };
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { supabase, userId: null, mode: "unauthenticated" };
    }

    return { supabase, userId: user.id, mode: "supabase" };
  } catch {
    const profileId = await resolveGuestProfileId();
    return { supabase: null, userId: profileId, mode: "memory-fallback" };
  }
}
