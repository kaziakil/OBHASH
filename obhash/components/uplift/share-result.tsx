"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { VerifyView } from "@/components/verify/verify-view";
import { publicResult, type NameChoice } from "@/lib/uplift/shared";
import { useShareUplift } from "@/store/queries";
import type { UpliftReport } from "@/store/types";

/** Shares the learner's own report by a private link. Off until they turn it on. */
export function ShareResult({ report, roleTitle, skills }: { report: UpliftReport; roleTitle: string; skills: { id: string; name: string }[] }) {
  const { publicId, displayName, nameWithInitial, problem } = report.sharing;
  const share = useShareUplift(report.roleId);
  const [picked, setPicked] = useState<NameChoice>("initial");
  const [copied, setCopied] = useState<"" | "yes" | "failed">("");
  const on = !!publicId;
  const choice: NameChoice = !nameWithInitial ? "none" : on ? (displayName ? "initial" : "none") : picked;
  // While it is shared, the preview shows the name that is on the page now.
  const shownName = on ? displayName : choice === "initial" ? nameWithInitial : null;
  const link = on ? `${window.location.origin}/verify/${publicId}` : "";

  const change = (name: NameChoice | null) => {
    if (share.isPending) return;
    setCopied("");
    share.mutate(name);
  };
  const pick = (name: NameChoice) => {
    setPicked(name);
    if (on) change(name);
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); setCopied("yes"); } catch { setCopied("failed"); }
  };

  const status = share.isPending ? "Saving…"
    : copied === "yes" ? "Link copied."
    : share.isSuccess ? (on ? "Saved. Anyone with the link can see your result." : "Sharing is off. The old link no longer works.")
    : "";

  return (
    <section aria-labelledby="share-h" className="border bg-card p-5 print:hidden">
      <h2 id="share-h" className="font-heading text-lg font-semibold">Share your result</h2>
      {problem && !on ? <p className="mt-1 text-sm text-muted-foreground">{problem}</p> : (
        <>
          <p className="mt-1 text-sm text-muted-foreground">Send an employer a private link to your test scores. They do not need to sign in.</p>

          {nameWithInitial && (
            <fieldset className="mt-4">
              <legend className="mb-1 text-sm font-medium">Name on the page</legend>
              <RadioGroup value={choice} onValueChange={(v) => pick(v as NameChoice)} className="sm:grid-cols-2">
                <label className="flex items-center gap-2 border p-2 text-sm"><RadioGroupItem value="initial" /> {nameWithInitial}</label>
                <label className="flex items-center gap-2 border p-2 text-sm"><RadioGroupItem value="none" /> No name</label>
              </RadioGroup>
            </fieldset>
          )}

          <details open={!on} className="mt-4 border p-3">
            <summary className="cursor-pointer text-sm font-medium">What people with the link see</summary>
            <div className="mt-3"><VerifyView preview result={publicResult(report, shownName, roleTitle, skills)} /></div>
          </details>

          <div className="mt-4 flex items-start justify-between gap-4">
            <div>
              <label htmlFor="share" className="text-sm font-medium">Share this result</label>
              <p id="share-hint" className="text-xs text-muted-foreground">Anyone who has the link can open it. When you turn this off, the link stops working for good, and turning it on again makes a new one. We cannot take back a screenshot or a PDF that someone saved.</p>
            </div>
            <Switch id="share" aria-describedby="share-hint" checked={on} readOnly={share.isPending} onCheckedChange={(v) => change(v ? choice : null)} />
          </div>

          {on && (
            <div className="mt-3 flex flex-wrap items-end gap-2">
              <div className="min-w-0 flex-1 basis-64">
                <label htmlFor="share-link" className="text-sm font-medium">Your link</label>
                <Input id="share-link" readOnly value={link} onFocus={(e) => e.target.select()} />
              </div>
              <Button onClick={() => void copy()}>Copy link</Button>
              <a href={link} target="_blank" rel="noreferrer" className="p-2 text-sm text-primary underline">Open the page (new tab)</a>
            </div>
          )}
        </>
      )}
      <p role="status" className={status ? "mt-3 text-sm" : "sr-only"}>{status}</p>
      {share.isError && <p role="alert" className="mt-3 text-sm text-destructive">{share.error.message}</p>}
      {copied === "failed" && <p role="alert" className="mt-3 text-sm text-destructive">Your browser blocked copying. Select the link and copy it yourself.</p>}
    </section>
  );
}
