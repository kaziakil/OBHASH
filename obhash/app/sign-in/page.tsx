"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DemoBadge } from "@/components/app/ui-bits";
import { useHydrated, useLearnerStore } from "@/store/client/learner-store";
import { useDemoLearner } from "@/store/queries";

export default function SignInPage() {
  const router = useRouter();
  const hydrated = useHydrated();
  const { signedIn, signIn } = useLearnerStore();
  const demo = useDemoLearner();

  // useEffect(() => {
  //   if (hydrated && signedIn) router.replace("/dashboard");
  // }, [hydrated, signedIn, router]);

  function go() {
    if (!demo.data) return;
    // Google gives us only the account; the learner fills in the rest on /onboarding.
    signIn({ ...demo.data.profile, name: "", education: "", weeklyHours: 0 });
    const st = useLearnerStore.getState();
    router.push(st.onboarded && st.profile?.name ? "/chat" : "/onboarding");
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="flex flex-col justify-between gap-8 bg-primary p-6 text-primary-foreground sm:p-10">
        <Link href="/" aria-label="OBHASH SkillBridge home"><Image src="/brand/obhash-logo-on-brand.svg" alt="OBHASH SkillBridge" width={140} height={28} priority /></Link>
        <div>
          <h2 className="font-heading text-3xl font-bold sm:text-4xl">AI coaches you. Your score is earned without it.</h2>
          <p className="mt-3 max-w-md opacity-90">Your readiness report shows what you can do on your own, so employers and institutions can trust it.</p>
          <ul className="mt-6 space-y-2 text-sm">
            {["Skills matched to international job skill lists (ESCO and O*NET)", "Free learning resources first"].map((t) => (
              <li key={t} className="flex items-center gap-2"><Check className="size-4" aria-hidden />{t}</li>
            ))}
          </ul>
        </div>
      </aside>
      <main className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-sm">
          <h1 className="font-heading text-2xl font-semibold">Sign in to OBHASH</h1>
          <p className="mt-1 text-sm text-muted-foreground">Save your skills, scores and learning path. One account, no password to remember.</p>
          <Button variant="outline" className="mt-6 h-12 w-full text-base" onClick={go} disabled={!demo.data}>
            <svg viewBox="0 0 24 24" className="size-5" aria-hidden><path fill="#4285F4" d="M23 12.3c0-.8-.1-1.5-.2-2.2H12v4.3h6.2a5.3 5.3 0 0 1-2.3 3.5v2.9h3.7c2.2-2 3.4-5 3.4-8.5Z" /><path fill="#34A853" d="M12 23.5c3.1 0 5.700-1 7.600-2.800l-3.700-2.900c-1 .7-2.300 1.100-3.900 1.100-3 0-5.500-2-6.400-4.800H1.800v3A11.500 11.500 0 0 0 12 23.500Z" /><path fill="#FBBC05" d="M5.600 14.100a6.900 6.900 0 0 1 0-4.400v-3H1.800a11.500 11.500 0 0 0 0 10.400l3.800-3Z" /><path fill="#EA4335" d="M12 5.400c1.700 0 3.200.6 4.400 1.700l3.300-3.300A11.500 11.500 0 0 0 1.800 6.700l3.800 3C6.500 7.400 9 5.400 12 5.400Z" /></svg>
            Continue with Google
          </Button>
          <div className="mt-3 flex items-start gap-2 border border-dashed p-3 text-sm">
            <DemoBadge />
            <p className="text-muted-foreground">Demo sign-in. No Google account is used. You will continue as the demo learner{demo.data ? ` ${demo.data.profile.name}` : ""}.</p>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">We keep your skills, not your full CV, unless you choose to keep it. Free to start. No card needed.</p>
          <p className="mt-2 text-xs text-muted-foreground">By continuing you agree to the <Link href="/terms" className="underline underline-offset-2">terms</Link> and <Link href="/privacy" className="underline underline-offset-2">privacy notice</Link>.</p>
        </div>
      </main>
    </div>
  );
}
