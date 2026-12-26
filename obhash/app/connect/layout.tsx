import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { agentAccessOpen } from "@/lib/agent/access";

// Where Neon Auth sends a learner who connects their own AI app to /api/mcp. Not the normal /sign-in: that one sends
// signed-in learners to the chat, and the app would never get its answer.
export const metadata: Metadata = { title: "Connect an AI app", robots: { index: false }, referrer: "no-referrer" };

export default function ConnectLayout({ children }: { children: React.ReactNode }) {
  if (!agentAccessOpen()) notFound();
  return (
    <main id="main" className="flex min-h-screen flex-col items-center justify-center gap-6 p-6">
      <Image src="/brand/obhash-logo-primary.svg" alt="OBHASH SkillBridge" width={140} height={28} priority />
      <div className="w-full max-w-md border bg-card p-6">{children}</div>
    </main>
  );
}
