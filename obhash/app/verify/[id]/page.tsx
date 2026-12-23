import type { Metadata } from "next";
import { Suspense } from "react";
import { VerifyView } from "@/components/verify/verify-view";

export const metadata: Metadata = { title: "Verified result", description: "An AI-free, verified job-readiness result from OBHASH SkillBridge.", robots: { index: false, follow: true } };

async function Verify({ params }: { params: PageProps<"/verify/[id]">["params"] }) {
  const { id } = await params;
  return <VerifyView id={id} />;
}

export default function VerifyPage({ params }: PageProps<"/verify/[id]">) {
  return (
    <Suspense fallback={<div role="status" className="p-8 text-sm text-muted-foreground"><p>Loading…</p></div>}>
      <Verify params={params} />
    </Suspense>
  );
}
