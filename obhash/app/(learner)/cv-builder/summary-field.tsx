"use client";

import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import type { Tone } from "@/lib/cv/summary-check";
import { focusSoon } from "@/lib/focus-soon";
import { rewriteSummary } from "@/store/api";

/** The summary, and a new one to compare it with. The text changes only when the learner types or presses "Use this". */
export function SummaryField({ value, onChange, projectIds, jobs, education, level, canRewrite }: {
  value: string; onChange: (text: string) => void; projectIds: string[];
  /** Places of the ticked entries in the saved CV */ jobs: number[]; education: number[]; /** The education level from the profile is ticked */ level: boolean; /** Something is saved to write about */ canRewrite: boolean;
}) {
  const [tone, setTone] = useState<Tone>("plain");
  const [news, setNews] = useState("");
  const { mutate, data, error, isPending, reset } = useMutation({
    mutationFn: (tone: Tone) => rewriteSummary(tone, projectIds, { jobs, education, level }),
  });

  function rewrite() {
    if (isPending || !canRewrite) return;
    setNews("");
    mutate(tone, { onSuccess: () => focusSoon("cv-new") });
  }
  function choose(text: string | null) {
    if (text !== null) onChange(text);
    setNews(text === null ? "Your summary stays as it was." : "New summary added to your CV.");
    reset();
    focusSoon("cv-sum");
  }

  return (
    <div className="grid gap-3">
      <div className="grid gap-1.5">
        <Label htmlFor="cv-sum">Summary</Label>
        <Textarea id="cv-sum" rows={4} maxLength={1200} value={value} onChange={(e) => onChange(e.target.value)} aria-describedby="cv-sum-tip" />
        <p id="cv-sum-tip" className="text-xs text-muted-foreground">2 or 3 sentences about what you can do. You can edit this text. Your changes stay in this browser tab until you close it, sign out or delete your data.</p>
      </div>

      <div role="group" aria-labelledby="cv-rewrite" className="grid gap-3 border bg-card p-3">
        <h3 id="cv-rewrite" className="text-sm font-medium">Get a suggestion from AI</h3>
        <RadioGroup value={tone} onValueChange={(v) => setTone(v as Tone)} aria-label="Tone" className="flex flex-wrap gap-x-5 gap-y-2">
          {([["plain", "Plain"], ["confident", "Confident"]] as const).map(([v, l]) => (
            <label key={v} className="flex items-center gap-2 text-sm"><RadioGroupItem value={v} /> {l}</label>
          ))}
        </RadioGroup>
        <p id="cv-ai-note" className="text-xs text-muted-foreground">
          We send these saved facts to an AI company: your target role, skills, test scores of 60 or more, and the job titles with dates, education and projects you ticked.
          We leave out your contact details, and your name, schools and employers where we can find them. <Link href="/privacy" className="text-primary underline underline-offset-2">Privacy</Link>
        </p>
        <Button type="button" variant="outline" className="justify-self-start" aria-disabled={isPending || !canRewrite} aria-describedby={canRewrite ? "cv-ai-note" : "cv-ai-need"} onClick={rewrite}>
          {isPending ? "Writing…" : data ? "Write another one" : "Rewrite my summary"}
        </Button>
        {!canRewrite && <p id="cv-ai-need" className="text-xs">Add your skills or your CV first, so there is something to write about.</p>}
        <p role="status" className="text-sm text-muted-foreground empty:hidden">{isPending ? "Writing a new summary. This can take up to a minute." : news}</p>
        {error && <p role="alert" className="text-sm text-destructive">{error.message}</p>}
      </div>

      {data && !isPending && (
        <section aria-labelledby="cv-new" className="grid gap-3 border border-primary p-3">
          <h3 id="cv-new" tabIndex={-1} className="text-sm font-medium outline-none">Choose a summary</h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 2xl:grid-cols-2">
            <div className="flex min-w-0 flex-col gap-2 border bg-card p-3">
              <h4 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Yours now</h4>
              <p className="whitespace-pre-line break-words text-sm">{value || "Empty"}</p>
              <Button type="button" size="sm" variant="outline" className="mt-auto self-start" onClick={() => choose(null)}>Keep mine</Button>
            </div>
            <div className="flex min-w-0 flex-col gap-2 border bg-card p-3">
              <h4 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">New · {data.byAi ? "Written by AI" : "Written without AI"}</h4>
              <p className="break-words text-sm">{data.summary}</p>
              <Button type="button" size="sm" className="mt-auto self-start" onClick={() => choose(data.summary)}>Use this</Button>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            {data.byAi ? "AI can get things wrong. Check that every word is true before you use it."
              : data.limitReached ? "You have used your 10 AI rewrites for 24 hours, so we put your saved facts into sentences."
              : "AI could not write a good summary right now, so we put your saved facts into sentences. You can try again later."}
          </p>
        </section>
      )}
    </div>
  );
}
