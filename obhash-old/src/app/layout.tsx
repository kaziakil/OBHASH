import type { Metadata, Viewport } from "next";
import {
  Sora,
  Inter,
  Hind_Siliguri,
} from "next/font/google";
import { LocalDemoBanner } from "@/components/shared/LocalDemoBanner";
import { CommandPalette } from "@/components/shared/CommandPalette";
import { ToastProvider } from "@/components/ui/Toast";
import { LanguageProvider } from "@/lib/i18n/context";
import { APP_METADATA } from "@/config/constants";
import "./globals.css";

const sora = Sora({
  variable: "--font-sora",
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const hindSiliguri = Hind_Siliguri({
  variable: "--font-hind-siliguri",
  subsets: ["bengali"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: `${APP_METADATA.name} — ${APP_METADATA.tagline}`,
  description: APP_METADATA.description,
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: APP_METADATA.name,
  },
};

export const viewport: Viewport = {
  themeColor: "#080B1A",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const isLocalMode =
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  return (
    <html
      lang="en"
      className={`${sora.variable} ${inter.variable} ${hindSiliguri.variable} h-full antialiased overflow-x-hidden`}
    >
      <body className="min-h-full flex flex-col overflow-x-hidden bg-[var(--ai-bg)] text-[var(--ai-text)] font-sans selection:bg-[var(--ai-accent)]/25 pb-20 min-[860px]:pb-0">
        <LanguageProvider>
          <ToastProvider>
            <LocalDemoBanner isLocalMode={isLocalMode} />
            {children}
            <CommandPalette />
          </ToastProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
