"use client";

import { useRef, useState } from "react";
import { Check, FileText, Loader2, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CV_ACCEPT, CvReadError, extractCvText } from "@/lib/cv/extract-text";
import { SKILL_NAMES } from "@/lib/assistant/tools";
import type { CvResult } from "@/app/api/cv/route";

export type FoundSkill = CvResult["skills"][number] & { keep: boolean };

export type CvReadResult = { skills: FoundSkill[]; name: string; education: string | null; status: CvResult["status"] };

/**
 * Reads a CV: upload (PDF, Word, text) or paste. The file is read in the browser; only its text is sent,
 * after consent, to find skills. Used by onboarding and by the CV page.
 */
export function CvReader({
  onResult,
  footer,
  sample,
}: {
  onResult: (r: CvReadResult) => void;
  /** Extra controls next to "Read my CV", e.g. "I don't have a CV" */
  footer?: React.ReactNode;
  /** Offer "Use a sample CV" as a third option */
  sample?: () => void;
}) {
  const [mode, setMode] = useState<"file" | "paste">("file");
  const [file, setFile] = useState<File | null>(null);
  const [pasted, setPasted] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState<"" | "reading" | "finding">("");
  const [error, setError] = useState("");
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const ready = consent && (mode === "file" ? !!file : pasted.trim().length >= 40) && !busy;

  async function read() {
    setError("");
    try {
      setBusy("reading");
      const text = mode === "file" && file ? await extractCvText(file) : pasted.trim();
      setBusy("finding");
      const res = await fetch("/api/cv", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: text.slice(0, 20_000), consent: true }) });
      const data = await res.json();
      if (!res.ok) throw new CvReadError(data.error ?? "Something went wrong. Try again.");
      const r = data as CvResult;
      if (!r.skills.length) throw new CvReadError("We didn't find skills from our list in this CV. You can add skills yourself, or tell the assistant what you can do.");
      onResult({ ...r, skills: r.skills.map((s) => ({ ...s, keep: s.confidence !== "low" })) });
    } catch (e) {
      setError(e instanceof CvReadError ? e.message : "Something went wrong reading the file. Try pasting the text instead.");
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex gap-1 border-b text-sm" role="tablist">
        {(["file", "paste"] as const).map((m) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setError(""); }}
            className={cn("-mb-px border-b-2 px-3 py-2", mode === m ? "border-primary font-medium text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>
            {m === "file" ? "Upload a file" : "Paste the text"}
          </button>
        ))}
        {sample && (
          <button type="button" onClick={sample} className="-mb-px ml-auto border-b-2 border-transparent px-3 py-2 text-muted-foreground hover:text-foreground">
            Use a sample CV
          </button>
        )}
      </div>

      {mode === "file" ? (
        <div
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files[0]; if (f) { setFile(f); setError(""); } }}
          className={cn("flex flex-col items-center gap-2 border border-dashed p-6 text-center", drag && "border-primary bg-primary/5")}
        >
          {file ? (
            <div className="flex items-center gap-2 text-sm">
              <FileText className="size-4 text-primary" aria-hidden />
              <span className="max-w-[16rem] truncate font-medium">{file.name}</span>
              <button type="button" onClick={() => setFile(null)} aria-label="Remove file" className="p-1 text-muted-foreground hover:text-foreground"><X className="size-4" /></button>
            </div>
          ) : (
            <>
              <Upload className="size-5 text-muted-foreground" aria-hidden />
              <p className="text-sm font-medium">Drop your CV here</p>
              <p className="text-xs text-muted-foreground">PDF, Word (.docx) or text, up to 5 MB</p>
            </>
          )}
          <input ref={input} type="file" accept={CV_ACCEPT} className="sr-only" aria-label="CV file" onChange={(e) => { const f = e.target.files?.[0]; if (f) { setFile(f); setError(""); } e.target.value = ""; }} />
          <Button type="button" variant="outline" size="sm" onClick={() => input.current?.click()}>{file ? "Choose another file" : "Choose a file"}</Button>
        </div>
      ) : (
        <div className="space-y-1">
          <label htmlFor="cv-text" className="sr-only">CV text</label>
          <textarea
            id="cv-text" rows={8} value={pasted} onChange={(e) => setPasted(e.target.value)} maxLength={20_000}
            placeholder="Paste your CV here: education, work, projects and skills."
            className="w-full resize-y border bg-background p-3 text-sm outline-none focus-visible:border-ring"
          />
          <p className="text-xs text-muted-foreground">{pasted.trim().length < 40 ? "Paste a bit more to continue." : `${pasted.length.toLocaleString()} characters`}</p>
        </div>
      )}

      <label className="flex cursor-pointer items-start gap-3 text-sm">
        <input type="checkbox" className="mt-0.5 size-4 accent-[var(--color-primary)]" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>
          I agree that OBHASH may read my CV to find my skills.
          <span className="block text-xs text-muted-foreground">The file stays on your device. Only its text is sent to our AI to find skills, and we keep only the skills you confirm.</span>
        </span>
      </label>

      {error && <p role="alert" className="border border-destructive/40 p-3 text-sm text-destructive">{error}</p>}

      <div className="flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center">
        {footer}
        <Button type="button" size="lg" className="h-11 sm:ml-auto sm:px-8" disabled={!ready} onClick={read}>
          {busy ? <><Loader2 className="size-4 animate-spin" aria-hidden />{busy === "reading" ? "Reading your CV…" : "Finding your skills…"}</> : <><Check className="size-4" aria-hidden />Read my CV</>}
        </Button>
      </div>
    </div>
  );
}

/** Onboarding step: read the CV, then review every skill before anything is saved. */
export function CvStep({ onDone, onSkip }: { onDone: (r: CvReadResult) => void; onSkip: () => void }) {
  const [result, setResult] = useState<CvReadResult | null>(null);

  if (result) {
    const kept = result.skills.filter((s) => s.keep).length;
    return (
      <div className="space-y-5">
        <div>
          <h1 className="font-heading text-2xl font-semibold sm:text-3xl">We found {result.skills.length} skill{result.skills.length === 1 ? "" : "s"}</h1>
          <p className="mt-1 text-sm text-muted-foreground">Untick anything that isn&apos;t right. You can add more later by telling the assistant.</p>
        </div>
        <ul className="space-y-2" aria-label="Skills found in your CV">
          {result.skills.map((s, i) => (
            <li key={s.id}>
              <label className={cn("flex cursor-pointer items-start gap-3 border p-3 text-sm", s.keep ? "border-primary/50 bg-primary/5" : "opacity-60")}>
                <input
                  type="checkbox" className="mt-0.5 size-4 accent-[var(--color-primary)]" checked={s.keep}
                  onChange={() => setResult({ ...result, skills: result.skills.map((x, j) => (j === i ? { ...x, keep: !x.keep } : x)) })}
                />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2 font-medium">
                    {SKILL_NAMES[s.id] ?? s.id}
                    <span className="text-[11px] font-normal text-muted-foreground">{confidenceLabel(s.confidence)}</span>
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-muted-foreground">“{s.evidence}”</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
        <div className="flex flex-col-reverse gap-3 sm:flex-row">
          <Button type="button" variant="outline" size="lg" className="h-11" onClick={() => setResult(null)}>Try another CV</Button>
          <Button type="button" size="lg" className="h-11 sm:px-8" disabled={!kept} onClick={() => onDone(result)}>
            Keep {kept} skill{kept === 1 ? "" : "s"} and continue
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-heading text-2xl font-semibold sm:text-3xl">Start with your CV</h1>
        <p className="mt-1 text-sm text-muted-foreground">We read it to find the skills you already have and fill in the next step for you. No CV? You can skip this.</p>
      </div>
      <CvReader onResult={setResult} footer={<Button type="button" variant="ghost" size="lg" className="h-11" onClick={onSkip}>I don&apos;t have a CV</Button>} />
    </div>
  );
}

export const confidenceLabel = (c: FoundSkill["confidence"]) => (c === "high" ? "Clear in your CV" : c === "medium" ? "Mentioned" : "Only hinted");
