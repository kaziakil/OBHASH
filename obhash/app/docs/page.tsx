import type { Metadata } from "next";
import { DocsDeck } from "@/components/docs/docs-deck";

export const metadata: Metadata = { title: "Docs" };

export default function DocsPage() {
  return <DocsDeck />;
}
