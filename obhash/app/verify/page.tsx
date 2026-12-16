import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { VerifyLookup } from "@/components/landing/v4/verify-lookup";

export const metadata: Metadata = pageMeta("Verify a result", "Check an OBHASH verified readiness result from its link or ID.", "/verify");

export default function Verify() {
  return <VerifyLookup />;
}
