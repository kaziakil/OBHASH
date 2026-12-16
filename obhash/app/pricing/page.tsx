import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { PricingPage } from "@/components/landing/v4/pricing";

export const metadata: Metadata = pageMeta("Pricing", "Start free. Pay once for a verified readiness pass, or go Plus for unlimited coaching and interview practice.", "/pricing");

export default function Pricing() {
  return <PricingPage />;
}
