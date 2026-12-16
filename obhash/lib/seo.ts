import type { Metadata } from "next";

export const site = {
  name: "OBHASH SkillBridge",
  url: (process.env.NEXT_PUBLIC_SITE_URL
    ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")).replace(/\/$/, ""),
  image: { url: "/opengraph-image", width: 1200, height: 630, alt: "OBHASH SkillBridge: from CV to proven job-readiness" },
  description: "From CV to proven job-readiness. Find your skill gaps, learn with an AI coach, and prove readiness with an AI-free verified score.",
};

/** Title, description, canonical URL and Open Graph / Twitter tags for one public page. */
export function pageMeta(title: string, description: string, path: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title: `${title} · ${site.name}`, description, url: path, siteName: site.name, type: "website", locale: "en_US", images: [site.image] },
    twitter: { card: "summary_large_image", title: `${title} · ${site.name}`, description, images: [site.image.url] },
  };
}
