import { Suspense } from "react";
import { LearnerShell } from "@/components/app/learner-shell";

// The shell waits for the browser-saved sign-in state before showing a page, so pages are not part of the instant shell.
export const instant = false;

export default function LearnerLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div role="status" className="flex min-h-screen items-center justify-center text-sm text-muted-foreground"><p>Loading…</p></div>}>
      <LearnerShell>{children}</LearnerShell>
    </Suspense>
  );
}
