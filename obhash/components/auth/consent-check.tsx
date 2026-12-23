"use client";

import { useEffect, useRef, useState } from "react";
import { ExportData } from "@/components/auth/your-data";
import { ConfirmDialog } from "@/components/app/confirm-dialog";
import { Button } from "@/components/ui/button";
import { CV_CONSENT_LABEL, CV_CONSENT_NOTE } from "@/lib/cv/consent";
import { useLearnerStore } from "@/store/client/learner-store";
import { deleteCvData, giveCvConsent, useProfileSync } from "@/lib/profile/sync";

/** Asks again when we have no date for a CV consent, or it was given to an older wording. Either answer leads back to the app. */
export function ConsentCheck() {
  const [state, setState] = useState<"" | "busy" | "agree-failed" | "delete-failed">("");
  const hasFile = useLearnerStore((s) => !!s.cvFile);
  const [confirm, setConfirm] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);

  const run = async (work: () => Promise<boolean>, failed: typeof state) => {
    if (state === "busy") return;
    setState("busy");
    // An outdated page is reloaded, and then the question can be gone even though this answer was not saved.
    if (!(await work()) && useProfileSync.getState().askConsent) return setState(failed);
    // The app takes this screen's place: move to its heading, or to the page itself when it has none.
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
        <h1 ref={heading} tabIndex={-1} className="font-heading text-2xl font-semibold outline-none">Can we keep using your CV?</h1>
        <p className="mt-2 text-sm text-muted-foreground">You added a CV before. We have made our text about it clearer, so we need to ask you again. You can use OBHASH either way.</p>
        <p className="mt-4 text-sm font-medium">{CV_CONSENT_LABEL}</p>
        <p className="mt-1 text-sm text-muted-foreground">{CV_CONSENT_NOTE}{hasFile && " We also store the CV file you uploaded, so you can download it. You can delete it on your profile."}</p>
        {state === "agree-failed" && <p role="alert" className="mt-3 text-sm text-destructive">We couldn&apos;t save your answer. Reload this page and try again.</p>}
        {state === "delete-failed" && <p role="alert" className="mt-3 text-sm text-destructive">We couldn&apos;t delete all of your CV data. Some of it may already be gone. Try again.</p>}
        <div className="mt-6 flex flex-wrap gap-2">
          <Button aria-disabled={state === "busy"} className="aria-disabled:opacity-50" onClick={() => void run(async () => (await giveCvConsent()) === true, "agree-failed")}>I agree</Button>
          <Button variant="outline" aria-disabled={state === "busy"} className="aria-disabled:opacity-50" onClick={() => { if (state !== "busy") setConfirm(true); }}>No, delete my CV data</Button>
          <ExportData label="Download my data" />
        </div>
        <ConfirmDialog
          open={confirm} onOpenChange={setConfirm} title="Delete your CV data?" action="Delete CV data"
          text="This removes your CV file and what we read from it. It cannot be undone. Your skills stay, but the lines quoted from your CV are removed."
          onConfirm={() => void run(deleteCvData, "delete-failed")}
        />
      </div>
    </main>
  );
}
