import type { Metadata } from "next";
import { Suspense } from "react";
import View from "./view";

export const metadata: Metadata = { title: "Learners" };

// The search, filter and page are read from the address, so the view needs a Suspense boundary around it.
export const instant = false;

export default function Page() {
  return (
    <Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Loading…</p>}>
      <View />
    </Suspense>
  );
}
