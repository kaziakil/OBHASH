import type { MetadataRoute } from "next";
import { site } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: [string, number][] = [["", 1], ["/docs", 0.9], ["/pricing", 0.8], ["/verify", 0.6], ["/contact", 0.5], ["/accessibility", 0.3], ["/accessibility/report", 0.3], ["/responsible-ai", 0.3], ["/security", 0.3], ["/privacy", 0.3], ["/terms", 0.3]];
  return pages.map(([p, priority]) => ({ url: `${site.url}${p}`, lastModified: new Date(), changeFrequency: "weekly", priority }));
}
