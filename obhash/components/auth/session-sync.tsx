"use client";

import { useEffect } from "react";
import "@/app/(learner)/cv-builder/draft"; // clears the CV builder edits on sign-out, on any page
import { claimTab } from "@/lib/assistant/tab-data";
import { authClient } from "@/lib/auth/client";
import { startProfileSync, useProfileSync } from "@/lib/profile/sync";
import { useHydrated, useLearnerStore } from "@/store/client/learner-store";
import { usePortfolioImport } from "@/store/queries";

const MESSAGE = {
  load: "We can't load your saved profile. Trying again…",
  save: "Your profile changes are not saved to your account yet.",
  stale: "Your data was changed on another device, so we loaded the latest version. Your last change on this page was not saved.",
};

// Keeps the learner store in step with the Neon Auth session.
// Signed in with Google: load the profile from the database and save later changes. Session gone: clear the store.
export function SessionSync() {
  const { data: session, isPending, error } = authClient.useSession();
  const hydrated = useHydrated();
  const signedIn = useLearnerStore((s) => s.signedIn);
  const signOut = useLearnerStore((s) => s.signOut);
  const failing = useProfileSync((s) => s.failing);
  const userId = session?.user?.id ?? null;

  useEffect(() => {
    if (!hydrated || !userId) return;
    return startProfileSync(userId);
  }, [hydrated, userId]);

  usePortfolioImport(hydrated ? userId : null);

  useEffect(() => {
    // A failed check is not a sign-out: clearing the store here would erase the learner's saved progress.
    if (!hydrated || isPending || error) return;
    if (!userId && signedIn) signOut();
  }, [hydrated, isPending, error, userId, signedIn, signOut]);

  useEffect(() => {
    // Only a finished check counts here too: a learner part-way through onboarding must keep their answers.
    if (isPending || error) return;
    // On the way back from Google the sign-in is not complete until this leaves the address.
    if (!userId && new URLSearchParams(window.location.search).has("neon_auth_session_verifier")) return;
    if (claimTab(userId)) window.location.reload();
  }, [isPending, error, userId]);

  // Nothing is wrong any more, so this one goes away by itself.
  useEffect(() => {
    if (failing !== "stale") return;
    const t = setTimeout(() => useProfileSync.setState({ failing: null }), 20_000);
    return () => clearTimeout(t);
  }, [failing]);

  if (!failing) return null;
  return (
    <div role="status" className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-md border bg-background p-3 text-center text-sm shadow-md print:hidden">
      <p>{MESSAGE[failing]}</p>
    </div>
  );
}

/**
 * For route gates. `ready` is false until the store, the Neon session and the learner's saved profile are known,
 * so a returning learner on a new device is not sent to onboarding while their profile is still loading.
 * `askAge` waits for the saved profile, so the question never flashes for someone who answered it on another device.
 */
export function useAuthGate() {
  const { data: session, isPending } = authClient.useSession();
  const hydrated = useHydrated();
  const userId = session?.user?.id ?? null;
  const loaded = useProfileSync((s) => s.loadedFor === userId);
  // This browser already holds this learner's profile: no need to wait for the network.
  const known = useLearnerStore((s) => s.onboarded && s.ownerUserId === userId);
  const closed = useProfileSync((s) => s.closed);
  const ageConfirmed = useLearnerStore((s) => s.ageConfirmed);
  const askConsent = useProfileSync((s) => s.askConsent);
  return { closed: closed && !!userId, askConsent: !!userId && loaded && !closed && askConsent, askAge: !!userId && loaded && !closed && !ageConfirmed, ready: hydrated && !isPending && (!userId || loaded || known), signedIn: !!userId };
}
