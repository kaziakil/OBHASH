import { Suspense } from "react";
import { LearnerShell } from "@/components/app/learner-shell";

export default function LearnerLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">Loading…</div>}>
      <LearnerShell>{children}</LearnerShell>
    </Suspense>
  );
}
