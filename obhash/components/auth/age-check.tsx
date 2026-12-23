"use client";

import { useEffect, useRef, useState } from "react";
import { DeleteData, leaveAccount } from "@/components/auth/your-data";
import { Button } from "@/components/ui/button";
import { useLearnerStore } from "@/store/client/learner-store";

/** Asked once, before onboarding or the next time an existing learner opens the app. */
export function AgeCheck() {
  const { confirmAge, onboarded } = useLearnerStore();
  const [under, setUnder] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  // Each view replaces the last one, so focus moves to its heading.
  useEffect(() => heading.current?.focus(), [under]);

  const confirm = () => {
    confirmAge();
    // The next screen takes this one's place: move to its heading, or to the page itself when it has none.
    requestAnimationFrame(() => {
      const next = document.querySelector<HTMLElement>("#main h1") ?? document.getElementById("main");
      if (!next) return;
      if (!next.hasAttribute("tabindex")) { next.tabIndex = -1; next.style.outline = "none"; }
      next.focus();
    });
  };

  return (
    <main id="main" className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-md">
        <h1 ref={heading} tabIndex={-1} className="font-heading text-2xl font-semibold outline-none">{under ? "You can't use OBHASH yet" : "Are you 16 or older?"}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {!under
            ? "OBHASH is for people aged 16 and over. We ask this once, before you add a CV or take a test."
            : `OBHASH is for people aged 16 and over. You are welcome to come back when you are 16.${onboarded ? " You can delete the data you have saved with us now." : ""}`}
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          {under ? (
            <>
              {onboarded && <DeleteData />}
              <Button variant="outline" onClick={() => void leaveAccount()}>Sign out</Button>
              <Button variant="ghost" onClick={() => setUnder(false)}>Go back</Button>
            </>
          ) : (
            <>
              <Button onClick={confirm}>I am 16 or older</Button>
              <Button variant="outline" onClick={() => setUnder(true)}>I am under 16</Button>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
