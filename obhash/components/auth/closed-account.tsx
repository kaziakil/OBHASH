"use client";

import { useEffect, useRef, useState } from "react";
import { DeleteData, ExportData, leaveAccount } from "@/components/auth/your-data";
import { Button } from "@/components/ui/button";
import { setAccountClosed } from "@/lib/profile/sync";

/** Shown instead of the app while the account is closed. */
export function ClosedAccount() {
  const [state, setState] = useState<"" | "busy" | "failed">("");
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);

  const reopen = async () => {
    if (state === "busy") return;
    setState("busy");
    if (await setAccountClosed(false)) window.location.assign("/chat"); // a full load, so the saved profile is read again
    else setState("failed");
  };

  return (
    <main id="main" className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-md">
        <h1 ref={heading} tabIndex={-1} className="font-heading text-2xl font-semibold outline-none">Your account is closed</h1>
        <p className="mt-2 text-sm text-muted-foreground">We have stopped using your data, but we still store it. Reopen your account to carry on. You can also download your data, or delete your profile, CV, skills, answers and scores now.</p>
        {state === "failed" && <p role="alert" className="mt-3 text-sm text-destructive">We couldn&apos;t reopen your account. Try again.</p>}
        <div className="mt-6 flex flex-wrap gap-2">
          <Button aria-disabled={state === "busy"} className="aria-disabled:opacity-50" onClick={reopen}>{state === "busy" ? "Reopening…" : "Reopen my account"}</Button>
          <ExportData label="Download my data" />
          <DeleteData />
          <Button variant="outline" onClick={() => void leaveAccount()}>Sign out</Button>
        </div>
      </div>
    </main>
  );
}
