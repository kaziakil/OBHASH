import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { PricingPage } from "@/components/landing/v4/pricing";

export const metadata: Metadata = pageMeta("Pricing", "Start free. See the planned prices for a readiness pass and for Plus. We do not take real payments yet.", "/pricing");

export default function Pricing() {
  return <PricingPage />;
}
