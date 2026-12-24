import type { Metadata } from "next";
import { ResultPage, VerifyView } from "@/components/verify/verify-view";
import type { PublicResult } from "@/lib/uplift/shared";

export const metadata: Metadata = { title: "Example result", description: "An example of a shared OBHASH result. Not a real person.", robots: { index: false, follow: true } };

// The same made-up learner as in the film and on the home page: 48 to 74 in 6 weeks. The totals are the averages of the skills.
const example: PublicResult = {
  name: "Sample learner", roleTitle: "Junior Data Analyst",
  before: {
    date: "2026-10-05", scorePct: 48, integrity: { tabSwitches: 1, pastes: 0 },
    bySkill: { sql: 35, excel: 52, "data-cleaning": 40, "power-bi": 30, statistics: 43, "data-visualization": 66, "critical-thinking": 70 },
  },
  after: {
    date: "2026-11-16", scorePct: 74, integrity: { tabSwitches: 0, pastes: 0 },
    bySkill: { sql: 68, excel: 78, "data-cleaning": 72, "power-bi": 61, statistics: 71, "data-visualization": 84, "critical-thinking": 84 },
  },
  skillNames: {
    sql: "SQL", excel: "Excel", "data-cleaning": "Data cleaning", "power-bi": "Power BI", statistics: "Statistics",
    "data-visualization": "Data visualization", "critical-thinking": "Critical thinking",
  },
};

export default function ExampleResultPage() {
  return (
    <ResultPage>
      <p className="border-2 border-dashed border-foreground/60 bg-background p-4 font-medium">Example. This is not a real person.</p>
      <VerifyView result={example} example />
    </ResultPage>
  );
}
