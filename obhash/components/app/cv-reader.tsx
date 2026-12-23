"use client";

import { useEffect, useRef, useState } from "react";
import { Check, FileText, Loader2, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CV_ACCEPT, CvReadError, MAX_CV_BYTES, extractCvText, stripContacts } from "@/lib/cv/extract-text";
import { CV_CONSENT_LABEL, CV_CONSENT_NOTE, CV_KEEP_LABEL, CV_KEEP_NOTE, CV_SENSITIVE_NOTE } from "@/lib/cv/consent";
import { giveCvConsent } from "@/lib/profile/sync";
import { useLearnerStore } from "@/store/client/learner-store";
import type { CvResult } from "@/app/api/cv/route";
import type { CvFile } from "@/store/types";
import { useSkills } from "@/store/queries";

export type FoundSkill = CvResult["skills"][number] & { keep: boolean };

export type CvReadResult = { skills: FoundSkill[]; name: string; education: string | null; status: CvResult["status"]; profile: CvResult["profile"]; file: CvFile | null };

/**
 * Reads a CV: upload (PDF, Word, text) or paste. The file is read in the browser and its text is sent,
 * after consent, to find skills. Only if the learner also ticks "keep my file", an uploaded file is kept privately
 * (Vercel Blob) so they can download it from their profile; if keeping it fails, reading still works. Used by onboarding and the CV page.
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
  const [keep, setKeep] = useState(false);
  const [busy, setBusy] = useState<"" | "reading" | "finding">("");
  const [error, setError] = useState("");
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const choose = useRef<HTMLButtonElement>(null);
  const [tick, setTick] = useState(0);
  const abort = useRef<AbortController | null>(null);

  // While a CV is read, the status line moves on every 2 seconds so the wait never looks stuck.
  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setTick((n) => n + 1), 2_000);
    return () => clearInterval(t);
  }, [busy]);
  // Leaving the step (e.g. "I don't have a CV") cancels a read still running in the background.
  useEffect(() => () => abort.current?.abort(), []);

  /** Checks size as soon as a file is picked, so the learner doesn't wait for "Read" to learn it's too big. */
  function pick(f: File) {
    setFile(f);
    setError(f.size > MAX_CV_BYTES ? "That file is over 4.5 MB. Try a smaller file, or paste the text instead." : "");
  }

  const hasInput = mode === "file" ? !!file && file.size <= MAX_CV_BYTES : pasted.trim().length >= 40;
  const ready = consent && (mode === "file" ? !!file : pasted.trim().length >= 40) && !busy;

  const askConsent = !busy && !error && hasInput && !consent;

  async function read() {
    setError("");
    setTick(0);
    // Made first: leaving at any point from here on must stop the rest.
    const controller = new AbortController();
    abort.current = controller;
    try {
      setBusy("reading");
      const text = stripContacts(mode === "file" && file ? await extractCvText(file) : pasted.trim());
      setBusy("finding");
      const agreed = await giveCvConsent();
      if (agreed === "old-text") throw new CvReadError("Our text about your CV has changed. Reload this page to read it, then try again.");
      if (!agreed) throw new CvReadError("We couldn't save your consent, so we did not read your CV. Try again.");
      if (controller.signal.aborted) return;
      let res: Response;
      try {
        res = await fetch("/api/cv", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: text.slice(0, 20_000), consent: true, ageConfirmed: useLearnerStore.getState().ageConfirmed }), signal: AbortSignal.any([controller.signal, AbortSignal.timeout(40_000)]) });
      } catch {
        if (controller.signal.aborted) return;
        throw new CvReadError("Reading took too long or the connection dropped. Check your internet and try again, or add skills yourself.");
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new CvReadError(data.error ?? "Something went wrong. Try again.", res.status);
      const r = data as CvResult;
      const p = r.profile;
      if (!r.skills.length && !p?.experience.length && !p?.allSkills.length) throw new CvReadError("We couldn't find skills or work history in this CV. You can add skills yourself, or tell the assistant what you can do.");
      if (controller.signal.aborted) return;
      const kept = keep && mode === "file" && file ? await keepFile(file) : null; // only once it could be read
      if (controller.signal.aborted) return forgetFile(kept);
      onResult({ ...r, skills: r.skills.map((s) => ({ ...s, keep: s.confidence !== "low" })), file: kept });
    } catch (e) {
      setError(e instanceof CvReadError ? e.message : "Something went wrong reading the file. Try pasting the text instead.");
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex gap-1 border-b text-sm">
        <div className="flex gap-1" role="group" aria-label="How to add your CV">
        {(["file", "paste"] as const).map((m) => (
          <button key={m} type="button" aria-pressed={mode === m} onClick={() => { setMode(m); setError(""); }}
            className={cn("-mb-px border-b-2 px-3 py-2", mode === m ? "border-primary font-medium text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>
            {m === "file" ? "Upload a file" : "Paste the text"}
          </button>
        ))}
        </div>
        {sample && (
          <button type="button" onClick={sample} className="-mb-px ml-auto border-b-2 border-transparent px-3 py-2 text-muted-foreground hover:text-foreground">
            Use a sample CV
          </button>
        )}
      </div>

      {mode === "file" ? (
        <div
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files[0]; if (f) pick(f); }}
          className={cn("flex flex-col items-center gap-2 border border-dashed p-6 text-center", drag && "border-primary bg-primary/5")}
        >
          {file ? (
            <div className="flex items-center gap-2 text-sm">
              <FileText className="size-4 text-primary" aria-hidden />
              <span className="max-w-[16rem] truncate font-medium">{file.name}</span>
              <button type="button" onClick={() => { setFile(null); choose.current?.focus(); }} aria-label="Remove file" className="p-1 text-muted-foreground hover:text-foreground"><X className="size-4" /></button>
            </div>
          ) : (
            <>
              <Upload className="size-5 text-muted-foreground" aria-hidden />
              <p className="text-sm font-medium">Drop your CV here</p>
              <p className="text-xs text-muted-foreground">PDF, Word (.docx) or text, up to 4.5 MB</p>
            </>
          )}
          <input ref={input} type="file" accept={CV_ACCEPT} className="sr-only" tabIndex={-1} aria-label="CV file" onChange={(e) => { const f = e.target.files?.[0]; if (f) pick(f); e.target.value = ""; }} />
          <Button ref={choose} type="button" variant="outline" size="sm" onClick={() => input.current?.click()}>{file ? "Choose another file" : "Choose a file"}</Button>
        </div>
      ) : (
        <div className="space-y-1">
          <label htmlFor="cv-text" className="sr-only">CV text</label>
          <textarea
            id="cv-text" aria-describedby="cv-text-n" rows={8} value={pasted} onChange={(e) => setPasted(e.target.value)} maxLength={20_000}
            placeholder="Paste your CV here: education, work, projects and skills."
            className="w-full resize-y border border-input bg-background p-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          />
          <p id="cv-text-n" className="text-xs text-muted-foreground">{pasted.trim().length < 40 ? "Paste a bit more to continue." : `${pasted.length.toLocaleString()} characters`}</p>
        </div>
      )}

      <p className="text-sm">{CV_SENSITIVE_NOTE}</p>

      <label className="flex cursor-pointer items-start gap-3 text-sm">
        <input type="checkbox" aria-labelledby="cv-consent" aria-describedby="cv-consent-note" className="mt-0.5 size-4 shrink-0 accent-[var(--color-primary)]" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>
          <span id="cv-consent">{CV_CONSENT_LABEL}</span>
          <span id="cv-consent-note" className="block text-xs text-muted-foreground">{CV_CONSENT_NOTE}</span>
        </span>
      </label>
      {mode === "file" && (
        <label className="flex cursor-pointer items-start gap-3 text-sm">
          <input type="checkbox" aria-labelledby="cv-keep" aria-describedby="cv-keep-note" className="mt-0.5 size-4 shrink-0 accent-[var(--color-primary)]" checked={keep} onChange={(e) => setKeep(e.target.checked)} />
          <span>
            <span id="cv-keep">{CV_KEEP_LABEL}</span>
            <span id="cv-keep-note" className="block text-xs text-muted-foreground">{CV_KEEP_NOTE}</span>
          </span>
        </label>
      )}

      {/* Always on the page, so screen readers notice new lines. The same news on screen below is hidden from them. */}
      <div aria-live="polite" className="sr-only">
        {mode === "file" && file && hasInput && <p key={file.name}>{file.name} chosen.</p>}
        {askConsent && <p>Tick &ldquo;I agree&rdquo; above so we can read your CV.</p>}
        {busy && <p>Reading your CV. This can take up to 30 seconds.</p>}
      </div>
      {askConsent && <p aria-hidden className="text-xs text-muted-foreground">Tick &ldquo;I agree&rdquo; above so we can read your CV.</p>}
      {busy && <ReadProgress tick={tick} canSkip={!!footer} />}
      {error && <p role="alert" className="border border-destructive/40 p-3 text-sm text-destructive">{error}</p>}

      <div className="flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-end">
        {footer}
        {/* Can still be focused while busy, so a keyboard user keeps their place if reading fails. */}
        <Button type="button" size="lg" className="h-11 sm:px-8 data-disabled:opacity-50" disabled={!ready} focusableWhenDisabled={!!busy} onClick={read}>
          {busy ? <><Loader2 className="size-4 animate-spin" aria-hidden />{busy === "reading" ? "Reading your CV…" : "Finding your skills…"}</> : <><Check className="size-4" aria-hidden />Read my CV</>}
        </Button>
      </div>
    </div>
  );
}

/** Uploads the original file to private storage. Never throws: null when it can't be kept. */
async function keepFile(file: File): Promise<CvFile | null> {
  try {
    const res = await fetch("/api/cv/file", { method: "POST", headers: { "x-cv-consent": "yes", "x-age-confirmed": useLearnerStore.getState().ageConfirmed ? "yes" : "no" }, body: file });
    if (!res.ok) return null;
    const d = await res.json();
    return { pathname: d.pathname, name: file.name.slice(0, 120), size: d.size, type: d.type, uploadedAt: d.uploadedAt };
  } catch {
    return null;
  }
}

/** Removes a file that was replaced or never saved. Fire and forget: "Delete CV data" removes any that are left. */
export function forgetFile(f: CvFile | null) {
  if (f) fetch(`/api/cv/file?p=${encodeURIComponent(f.pathname)}`, { method: "DELETE" }).catch(() => {});
}

/** Onboarding step: read the CV, then review every skill before anything is saved. */
export function CvStep({ onDone, onSkip, result, setResult }: { onDone: (r: CvReadResult) => void; onSkip: () => void; result: CvReadResult | null; setResult: (r: CvReadResult | null) => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const reviewing = !!result;
  const was = useRef(reviewing);
  // The form and the review replace each other: move focus to the new heading, which also reads out the result.
  useEffect(() => {
    if (was.current === reviewing) return;
    was.current = reviewing;
    heading.current?.focus();
  }, [reviewing]);

  const skills = useSkills();
  const name = (id: string) => skills.data?.find((s) => s.id === id)?.name ?? id;

  if (result) {
    const kept = result.skills.filter((s) => s.keep).length;
    return (
      <div className="space-y-5">
        <div>
          <h1 ref={heading} tabIndex={-1} className="font-heading outline-none text-2xl font-semibold sm:text-3xl">
            {result.skills.length ? <>We found {result.skills.length} skill{result.skills.length === 1 ? "" : "s"}</> : "We read your CV"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {result.skills.length
              ? "Untick anything that isn't right. You can add more later by telling the assistant."
              : "None of your skills match the roles we cover yet. Your work history and skills are saved to your profile."}
          </p>
          {result.profile && (result.profile.experience.length > 0 || result.profile.allSkills.length > 0) && (
            <p className="mt-2 text-xs text-muted-foreground">
              Also saved to your profile: {result.profile.experience.length} job{result.profile.experience.length === 1 ? "" : "s"}, {result.profile.education.length} education entr{result.profile.education.length === 1 ? "y" : "ies"} and {result.profile.allSkills.length} skill{result.profile.allSkills.length === 1 ? "" : "s"} from your CV.
            </p>
          )}
        </div>
        <ul className="space-y-2" aria-label="Skills found in your CV">
          {result.skills.map((s, i) => (
            <li key={s.id}>
              <label className={cn("flex cursor-pointer items-start gap-3 border p-3 text-sm", s.keep ? "border-primary/50 bg-primary/5" : "border-dashed")}>
                <input
                  type="checkbox" className="mt-0.5 size-4 accent-[var(--color-primary)]" checked={s.keep}
                  onChange={() => setResult({ ...result, skills: result.skills.map((x, j) => (j === i ? { ...x, keep: !x.keep } : x)) })}
                />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2 font-medium">
                    {name(s.id)}
                    <span className="text-[11px] font-normal text-muted-foreground">{confidenceLabel(s.confidence)}</span>
                  </span>
                  <span className="mt-0.5 block break-words text-xs text-muted-foreground">“{s.evidence}”</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
        <div className="flex flex-col-reverse gap-3 sm:flex-row">
          <Button type="button" variant="outline" size="lg" className="h-11" onClick={() => setResult(null)}>Try another CV</Button>
          <Button type="button" size="lg" className="h-11 sm:px-8" disabled={!kept && result.skills.length > 0} onClick={() => onDone(result)}>
            {result.skills.length ? <>Keep {kept} skill{kept === 1 ? "" : "s"} and continue</> : "Continue"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 ref={heading} tabIndex={-1} className="font-heading outline-none text-2xl font-semibold sm:text-3xl">Start with your CV</h1>
        <p className="mt-1 text-sm text-muted-foreground">We read it to find the skills you already have and fill in the next step for you. No CV? You can skip this.</p>
      </div>
      <CvReader onResult={setResult} footer={<Button type="button" variant="ghost" size="lg" className="h-11" onClick={onSkip}>I don&apos;t have a CV</Button>} />
    </div>
  );
}

export const confidenceLabel = (c: FoundSkill["confidence"]) => (c === "high" ? "Clear in your CV" : c === "medium" ? "Mentioned" : "Only hinted");

const PROGRESS = [
  "Opening your CV…",
  "Reading your education…",
  "Reading your work and projects…",
  "Matching your skills to job skill lists…",
  "Checking how clear each skill is…",
  "Almost there, putting your list together…",
  "Still working. Long CVs can take up to 30 seconds…",
];

/** A status line and bar that move every 2 seconds while the CV is read. Only for show: read out, they would interrupt every 2 seconds. */
function ReadProgress({ tick, canSkip }: { tick: number; canSkip: boolean }) {
  const msg = PROGRESS[Math.min(tick, PROGRESS.length - 1)];
  const pct = Math.min(95, 10 + tick * 7);
  return (
    <div aria-hidden className="space-y-1.5">
      <div className="h-1.5 overflow-hidden bg-muted"><div className="h-full bg-primary transition-[width] duration-700" style={{ width: `${pct}%` }} /></div>
      <p className="text-xs text-muted-foreground">{msg} <span className="tabular-nums">({tick * 2}s)</span> You can keep reading this page{canSkip && <> or skip with &ldquo;I don&apos;t have a CV&rdquo;</>}.</p>
    </div>
  );
}
