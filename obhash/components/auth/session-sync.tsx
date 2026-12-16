"use client";

import { useEffect } from "react";
import { authClient } from "@/lib/auth/client";
import { useHydrated, useLearnerStore } from "@/store/client/learner-store";

// Keeps the learner store in step with the Neon Auth session.
// Signed in with Google but not in the store: sign the learner in. Session gone: clear the store.
export function SessionSync() {
  const { data: session, isPending, error } = authClient.useSession();
  const hydrated = useHydrated();
  const signedIn = useLearnerStore((s) => s.signedIn);
  const signIn = useLearnerStore((s) => s.signIn);
  const signOut = useLearnerStore((s) => s.signOut);

  useEffect(() => {
    // A failed check is not a sign-out: clearing the store here would erase the learner's saved progress.
    if (!hydrated || isPending || error) return;
    if (session?.user && !signedIn) {
      // Google gives only the account; the learner fills in the rest on /onboarding.
      signIn({ name: "", status: "student", education: "", weeklyHours: 0, language: "en" });
    } else if (!session?.user && signedIn) {
      signOut();
    }
  }, [hydrated, isPending, error, session, signedIn, signIn, signOut]);

  return null;
}

/**
 * For route gates. `ready` is false until both the store and the Neon session are known,
 * and `signedIn` is true as soon as Neon has a session, even before SessionSync has updated the store.
 */
export function useAuthGate() {
  const { data: session, isPending } = authClient.useSession();
  const hydrated = useHydrated();
  return { ready: hydrated && !isPending, signedIn: !!session?.user };
}
