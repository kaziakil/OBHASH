import React from "react";
import { Header } from "@/components/shared/Header";
import { Footer } from "@/components/shared/Footer";
import { MobileBottomTabBar } from "@/components/shared/MobileBottomTabBar";
import { AuroraBackground } from "@/components/ui/AuroraBackground";

export default function MarketingGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <AuroraBackground />
      <Header />
      <main className="flex-1 flex flex-col">{children}</main>
      <Footer />
      <MobileBottomTabBar />
    </>
  );
}
