import type { Metadata } from "next";
import { ResultPage, VerifyView } from "@/components/verify/verify-view";
import example from "@/store/data/uplift.json";

export const metadata: Metadata = { title: "Example result", description: "An example of a shared OBHASH result. Not a real person.", robots: { index: false, follow: true } };

export default function ExampleResultPage() {
  return (
    <ResultPage>
      <p className="border-2 border-dashed border-foreground/60 bg-background p-4 font-medium">Example. This is not a real person.</p>
      <VerifyView result={example} example />
    </ResultPage>
  );
}
