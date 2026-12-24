import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { PricingPage } from "@/components/landing/v4/pricing";

export const metadata: Metadata = pageMeta("Pricing", "Start free. Pay once for a readiness pass, or go Plus for up to 3 target roles with re-assessments included.", "/pricing");

export default function Pricing() {
  return <PricingPage />;
}
