"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { resetLocalDemoSessionAction } from "@/apps/actions";

export function LocalDemoBanner({
  isLocalMode,
}: {
  isLocalMode: boolean;
}) {
  const [resetting, setResetting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const router = useRouter();

  if (!isLocalMode) {
    return null;
  }

  const handleReset = async () => {
    setResetting(true);
    setStatusMsg(null);
    try {
      const res = await resetLocalDemoSessionAction();
      if (res.success) {
        setStatusMsg("Local demo session reset.");
        router.refresh();
      } else {
        setStatusMsg(res.error);
      }
    } catch {
      setStatusMsg("Failed to reset local session.");
    } finally {
      setResetting(false);
    }
  };

  return (
    <div
      role="status"
      className="bg-[var(--ai-assisted-soft)] border-b border-[var(--ai-assisted)]/25 backdrop-blur-md px-4 py-1.5 text-[13px] text-[var(--ai-text)]"
    >
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
        <span className="text-[var(--ai-text)]">
          <strong className="text-[var(--ai-assisted)] font-bold">Local Demo Mode:</strong> Supabase &amp; live AI keys are disconnected. Data persists in server memory during this session and AI feedback uses deterministic simulation.
        </span>
        <div className="flex items-center gap-2">
          {statusMsg && <span className="font-semibold text-[var(--ai-assisted)]">{statusMsg}</span>}
          <button
            type="button"
            onClick={handleReset}
            disabled={resetting}
            className="motion-press px-3 py-0.5 rounded-full border border-[var(--ai-assisted)]/40 bg-[var(--ai-assisted)]/15 hover:bg-[var(--ai-assisted)]/25 text-[var(--ai-assisted)] font-bold transition-colors disabled:opacity-50"
          >
            {resetting ? "Resetting..." : "Reset Demo Session"}
          </button>
        </div>
      </div>
    </div>
  );
}
