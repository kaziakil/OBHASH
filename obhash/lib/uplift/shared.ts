import type { AssessmentResult } from "@/store/types";

/** Both tests are done, with the re-test after the baseline. The server uses the same rule in lib/uplift/server.ts. */
export const bothTestsDone = (baseline: AssessmentResult | null, reassessment: AssessmentResult | null): boolean =>
  !!baseline && !!reassessment && Date.parse(baseline.takenAt) <= Date.parse(reassessment.takenAt);
