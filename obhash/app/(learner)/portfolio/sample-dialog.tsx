"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { SkillSearch } from "@/components/app/skill-search";
import { useMySkills } from "@/components/next-v1/use-my-skills";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { focusSoon } from "@/lib/focus-soon";
import { itemSchema, MAX_SKILLS, MAX_SUMMARY, MAX_TITLE, MAX_URL } from "@/lib/portfolio/schema";
import { today } from "@/lib/portfolio/today";
import { usePortfolioActions, useSkills } from "@/store/queries";
import type { PortfolioItem } from "@/store/types";

type Field = "title" | "summary" | "skills" | "date" | "url";
const FIELD_ID: Record<Field, string> = { title: "pf-title", summary: "pf-summary", skills: "add-skill", date: "pf-date", url: "pf-url" };

/** Adds a work sample, or changes `item`. */
export function SampleDialog({ open, item, onClose, onSaved }: { open: boolean; item: PortfolioItem | null; onClose: () => void; onSaved: (title: string) => void }) {
  const [busy, setBusy] = useState(false);
  return (
    // Stays open while saving, so an error is never missed.
    <Dialog open={open} onOpenChange={(o) => { if (!o && !busy) onClose(); }}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <SampleForm item={item} busy={busy} setBusy={setBusy} onSaved={onSaved} />
      </DialogContent>
    </Dialog>
  );
}

function SampleForm({ item, busy, setBusy, onSaved }: { item: PortfolioItem | null; busy: boolean; setBusy: (b: boolean) => void; onSaved: (title: string) => void }) {
  const { add, change } = usePortfolioActions();
  const skillList = useSkills();
  const mine = useMySkills();
  const [title, setTitle] = useState(item?.title ?? "");
  const [summary, setSummary] = useState(item?.summary ?? "");
  const [ids, setIds] = useState(item?.skills ?? []);
  const [names, setNames] = useState(item?.otherSkills ?? []);
  const [date, setDate] = useState(item?.date ?? today);
  const [url, setUrl] = useState(item?.url ?? "");
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [failed, setFailed] = useState("");
  const [news, setNews] = useState("");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const input = { title, summary, skillIds: ids, skillNames: names, date, url };
    const checked = itemSchema.safeParse(input);
    const found: Partial<Record<Field, string>> = {};
    for (const i of checked.error?.issues ?? []) {
      const key = String(i.path[0]);
      found[(key.startsWith("skill") ? "skills" : key) as Field] ??= i.message;
    }
    setErrors(found);
    setFailed("");
    if (!checked.success) {
      const first = (Object.keys(FIELD_ID) as Field[]).find((f) => found[f]);
      if (first) focusSoon(FIELD_ID[first]);
      return;
    }
    setBusy(true);
    try {
      const saved = item ? await change(item.id, input) : await add(input);
      onSaved(saved.title);
    } catch (err) {
      setFailed((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  /** A field's message goes away as soon as the learner changes that field */
  function fixed(e: React.FormEvent) {
    const f = (Object.keys(FIELD_ID) as Field[]).find((k) => FIELD_ID[k] === (e.target as HTMLElement).id);
    if (f && errors[f]) setErrors({ ...errors, [f]: undefined });
  }

  const drop = (name: string, work: () => void) => { work(); setNews(`${name} removed.`); focusSoon("pf-skills"); };
  const chosen = [
    ...ids.map((id) => ({ key: id, name: mine.name(id), remove: () => setIds(ids.filter((x) => x !== id)) })),
    ...names.map((n) => ({ key: `other-${n}`, name: n, remove: () => setNames(names.filter((x) => x !== n)) })),
  ];
  const state = (f: Field, hint?: string) => ({
    id: FIELD_ID[f], "aria-invalid": errors[f] ? true : undefined,
    "aria-describedby": [errors[f] && `${FIELD_ID[f]}-error`, hint].filter(Boolean).join(" ") || undefined,
  });
  const problem = (f: Field) => errors[f] && <p id={`${FIELD_ID[f]}-error`} className="text-xs text-destructive">{errors[f]}</p>;

  return (
    <form onSubmit={save} onInput={fixed} noValidate className="grid min-w-0 gap-4">
      <DialogHeader>
        <DialogTitle>{item ? "Edit your work sample" : "Add a work sample"}</DialogTitle>
        <DialogDescription>Saved on your account. Only you can see it.</DialogDescription>
      </DialogHeader>
      <div className="grid gap-1.5">
        <Label htmlFor="pf-title">Title</Label>
        <Input {...state("title")} required maxLength={MAX_TITLE} value={title} onChange={(e) => setTitle(e.target.value)} />
        {problem("title")}
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="pf-summary">What you did (optional)</Label>
        <Textarea {...state("summary", "pf-summary-hint")} rows={4} value={summary} onChange={(e) => setSummary(e.target.value)} />
        <p id="pf-summary-hint" className="text-xs text-muted-foreground">Say what you made, how, and what came of it. {summary.trim().length} of {MAX_SUMMARY} characters.</p>
        {problem("summary")}
      </div>
      <div id="pf-skills" tabIndex={-1} role="group" aria-label="Skills you used" className="grid gap-2 outline-none">
        {chosen.length < MAX_SKILLS
          ? <SkillSearch label="Skills you used (optional)" skills={(skillList.data ?? []).filter((s) => !ids.includes(s.id))} loading={skillList.isLoading} onAdd={(s) => { setIds([...ids, s.id]); setNews(`${s.name} added.`); }} />
          : <p className="text-sm">Skills you used <span className="block text-xs text-muted-foreground">You can choose up to {MAX_SKILLS}. Remove one to choose another.</span></p>}
        {chosen.length > 0 && (
          <ul className="flex flex-wrap gap-1.5">
            {chosen.map((c) => (
              <li key={c.key} className="inline-flex max-w-full items-center border text-xs">
                <span className="min-w-0 break-words py-1 pl-2">{c.name}</span>
                <button type="button" aria-label={`Remove ${c.name}`} onClick={() => drop(c.name, c.remove)} className="grid size-7 shrink-0 place-items-center text-muted-foreground hover:text-destructive"><X className="size-3.5" aria-hidden /></button>
              </li>
            ))}
          </ul>
        )}
        {problem("skills")}
        <p role="status" className="sr-only">{news}</p>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="pf-date">When you did it</Label>
        <Input {...state("date")} type="date" required max={today()} value={date} onChange={(e) => setDate(e.target.value)} />
        {problem("date")}
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="pf-url">Link to the work (optional)</Label>
        <Input {...state("url", "pf-url-hint")} type="url" inputMode="url" maxLength={MAX_URL} placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} />
        <p id="pf-url-hint" className="text-xs text-muted-foreground">It must start with https://. We don&apos;t open or check it.</p>
        {problem("url")}
      </div>
      {failed && <p role="alert" className="text-sm text-destructive">{failed}</p>}
      <DialogFooter>
        <Button type="submit" aria-disabled={busy} className="aria-disabled:opacity-50">{busy ? "Saving…" : item ? "Save changes" : "Add work sample"}</Button>
      </DialogFooter>
    </form>
  );
}
