import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

// Everything under /admin is for our team. It is outside the learner app, so the learner shell, its onboarding check and its assistant don't run here.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div role="status" className="flex min-h-screen items-center justify-center p-6 text-sm text-muted-foreground"><p>Loading…</p></div>}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
