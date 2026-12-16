"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuthGate } from "@/components/auth/session-sync";

// Sends a signed-in user to the app. This must use the same check as LearnerShell: when the server decided here
// and the browser decided there, a stale browser session made the two redirect to each other forever.
export default function SignInLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { ready, signedIn } = useAuthGate();
  useEffect(() => {
    if (ready && signedIn) router.replace("/chat");
  }, [ready, signedIn, router]);

  return ready && signedIn ? null : children;
}
