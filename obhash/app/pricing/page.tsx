import type { Metadata } from "next";
import { PricingPage } from "@/components/landing/v4/pricing";

export const metadata: Metadata = { title: "Pricing" };

export default function Pricing() {
  return <PricingPage />;
}
