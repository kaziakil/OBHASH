import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { ContactPage } from "@/components/landing/v4/contact";

export const metadata: Metadata = pageMeta("Contact", "Questions about OBHASH SkillBridge, partnerships or a shared result? Send us a message.", "/contact");

export default function Contact() {
  return <ContactPage />;
}
