import type { Metadata, Viewport } from "next";
import { site } from "@/lib/seo";
import { Geist, Geist_Mono, IBM_Plex_Sans, Inter, Source_Sans_3 } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { SkipLink } from "@/components/app/skip-link";
import { VisitStatistics } from "@/components/app/visit-statistics";
import Providers from "./providers";

const sourceSans3Heading = Source_Sans_3({subsets:['latin'],variable:'--font-heading'});

const ibmPlexSans = IBM_Plex_Sans({subsets:['latin'],variable:'--font-sans'});

const inter = Inter({subsets:["latin"],variable:"--font-inter"});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name}: from CV to proven job-readiness`, template: `%s · ${site.name}` },
  description: site.description,
  applicationName: site.name,
  keywords: ["job readiness", "skill gap analysis", "AI career coach", "skill test", "AI-free assessment", "upskilling", "learning path", "ESCO", "O*NET"],
  authors: [{ name: "Team PastForward" }],
  creator: "Team PastForward",
  category: "education",
  alternates: { canonical: "/" },
  openGraph: { type: "website", locale: "en_US", url: "/", siteName: site.name, title: `${site.name}: from CV to proven job-readiness`, description: site.description, images: [site.image] },
  twitter: { card: "summary_large_image", title: `${site.name}: from CV to proven job-readiness`, description: site.description, images: [site.image.url] },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { themeColor: "#16a34a", width: "device-width", initialScale: 1 };

// Runs before first paint: marks a browser that was signed in last time, so the landing header starts on the right side.
const memberScript = `try{if(JSON.parse(localStorage.getItem("obhash-learner")).state.signedIn)document.documentElement.dataset.member=""}catch{}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning // memberScript adds data-member
      className={cn("h-full", "antialiased", geistSans.variable, inter.variable, geistMono.variable, "font-sans", ibmPlexSans.variable, sourceSans3Heading.variable)}
    >
      <body className="min-h-full flex flex-col">
        <script dangerouslySetInnerHTML={{ __html: memberScript }} />
        <SkipLink />
        <Providers>{children}</Providers>
        <VisitStatistics />
      </body>
    </html>
  );
}
