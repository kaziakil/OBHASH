"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth/client";

const EXPIRED = "This sign-in link has ended. Go back to your AI app and connect again.";
const FAILED = "Google sign-in failed. Try again.";

/** First step of connecting an AI app: signs the learner in, then goes on to the consent page. The address holds a signed request from Neon, which the auth client passes on by itself. */
export default function ConnectSignInPage() {
  const [state, setState] = useState<"checking" | "signed-out" | "leaving">("checking");
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return; // the request can be used once
    started.current = true;
    void (async () => {
      const params = new URLSearchParams(window.location.search);
      if (!params.has("client_id")) { setError(EXPIRED); return; }
      try {
        const { data } = await authClient.getSession();
        if (!data?.user) {
          if (params.has("error")) setError(FAILED);
          setState("signed-out");
          return;
        }
        const { error: ended } = await authClient.oauth2.continue({ selected: true });
        if (ended) setError(EXPIRED); // otherwise the browser is on its way
      } catch {
        setError(EXPIRED);
      }
    })();
  }, []);

  async function signIn() {
    if (state === "leaving") return;
    setState("leaving");
    setError(null);
    const back = new URL(window.location.href);
    back.searchParams.delete("error");
    const here = back.href; // the full address: Neon refuses a path with a "+" in it, and the scope always has one
    try {
      const { error: failed } = await authClient.signIn.social({ provider: "google", callbackURL: here, errorCallbackURL: here });
      if (!failed) return;
    } catch { /* shown below */ }
    setError(FAILED);
    setState("signed-out");
  }

  return (
    <>
      <h1 className="font-heading text-xl font-semibold">Connect an AI app to OBHASH</h1>
      {state === "checking" ? !error && <p role="status" className="mt-2 text-sm text-muted-foreground">Checking your sign-in…</p> : (
        <>
          <p className="mt-2 text-sm text-muted-foreground">Sign in first. On the next page you choose what the app may read.</p>
          <Button className="mt-4 h-11 w-full aria-disabled:opacity-50" onClick={signIn} aria-disabled={state === "leaving"}>{state === "leaving" ? "Redirecting to Google…" : "Continue with Google"}</Button>
        </>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
    </>
  );
}
