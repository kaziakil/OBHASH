import type { MetadataRoute } from "next";
import { site } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/onboarding", "/dashboard", "/profile", "/settings", "/plans", "/assessment", "/reassess", "/coach", "/cv", "/cv-builder"] },
    sitemap: `${site.url}/sitemap.xml`,
    host: site.url,
  };
}
