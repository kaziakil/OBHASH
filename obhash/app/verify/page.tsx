import type { Metadata } from "next";
import { VerifyLookup } from "@/components/landing/v4/verify-lookup";

export const metadata: Metadata = { title: "Verify a result" };

export default function Verify() {
  return <VerifyLookup />;
}
