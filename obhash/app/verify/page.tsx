import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { VerifyLookup } from "@/components/landing/v4/verify-lookup";

export const metadata: Metadata = pageMeta("Open a shared result", "Open an OBHASH result from its link or ID, and see what it shows.", "/verify");

export default function Verify() {
  return <VerifyLookup />;
}
