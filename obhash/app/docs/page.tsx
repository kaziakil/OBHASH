import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { DocsDeck } from "@/components/docs/docs-deck";

export const metadata: Metadata = pageMeta("Docs and pitch", "How OBHASH SkillBridge works: pitch deck, architecture, data sources, AI use, scoring method and roadmap.", "/docs");

export default function DocsPage() {
  return <DocsDeck />;
}
