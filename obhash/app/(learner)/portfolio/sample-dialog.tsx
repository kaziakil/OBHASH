"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { ConfirmDialog } from "@/components/app/confirm-dialog";
import { SkillSearch } from "@/components/app/skill-search";
import { useMySkills } from "@/components/next-v1/use-my-skills";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { focusSoon } from "@/lib/focus-soon";
import { FIRST_DAY, itemSchema, MAX_SKILLS, MAX_SUMMARY, MAX_TITLE, MAX_URL } from "@/lib/portfolio/schema";
import { today } from "@/lib/portfolio/today";
import { matchSkill } from "@/lib/skills/match";
import { NewerVersionError } from "@/store/api";
import { usePortfolioActions, useSkillIndex, useSkills } from "@/store/queries";
import type { PortfolioItem } from "@/store/types";

type Field = "title" | "summary" | "skills" | "date" | "url";
const FIELD_ID: Record<Field, string> = { title: "pf-title", summary: "pf-summary", skills: "add-skill", date: "pf-date", url: "pf-url" };

/** Adds a work sample, or changes `item`. */
export function SampleDialog({ open, item, onClose, onSaved }: { open: boolean; item: PortfolioItem | null; onClose: () => void; onSaved: (title: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [changed, setChanged] = useState(false);
  const [asking, setAsking] = useState(false);
  return (
    // Stays open while saving, so an error is never missed. Changed text is not thrown away without a question.
    <Dialog open={open} onOpenChange={(o) => { if (o || busy) return; if (changed) setAsking(true); else onClose(); }}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <SampleForm item={item} busy={busy} setBusy={setBusy} setChanged={setChanged} onSaved={onSaved} />
      </DialogContent>
      <ConfirmDialog
        open={asking} onOpenChange={setAsking} title="Close without saving?" action="Close without saving" cancel="Keep editing"
        text="What you changed in this form will be lost." onConfirm={onClose}
      />
    </Dialog>
  );
}

function SampleForm({ item, busy, setBusy, setChanged, onSaved }: {
  item: PortfolioItem | null; busy: boolean; setBusy: (b: boolean) => void; setChanged: (c: boolean) => void; onSaved: (title: string) => void;
}) {
  const { add, change } = usePortfolioActions();
  const skillList = useSkills();
  const index = useSkillIndex();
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
  const [typed, setTyped] = useState(""); // a skill that is written but not added yet
  const [startedFrom, setStartedFrom] = useState(item?.updatedAt);
  const [newer, setNewer] = useState(false);

  const now = JSON.stringify([title, summary, ids, names, date, url]);
  const [first] = useState(now);
  const changed = now !== first || !!typed;
  useEffect(() => setChanged(changed), [changed, setChanged]);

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
    if (typed && !chosen.some((c) => c.name.toLowerCase() === typed.toLowerCase())) found.skills ??= `“${typed}” is not added yet. Choose it in the list, or clear the field.`;
    setErrors(found);
    setFailed("");
    const wrong = (Object.keys(FIELD_ID) as Field[]).find((f) => found[f]);
    if (wrong) return focusSoon(FIELD_ID[wrong]);
    setBusy(true);
    try {
      const saved = item ? await change(item.id, { ...input, updatedAt: startedFrom }) : await add(input);
      onSaved(saved.title);
    } catch (err) {
      setFailed((err as Error).message);
      // The next save is the learner's own choice to replace this version. A version after it asks again.
      if (err instanceof NewerVersionError) { setStartedFrom(err.item.updatedAt); setNewer(true); }
    } finally {
      setBusy(false);
    }
  }

  /** A field's message goes away as soon as the learner changes that field */
  function fixed(e: React.FormEvent) {
    const f = (Object.keys(FIELD_ID) as Field[]).find((k) => FIELD_ID[k] === (e.target as HTMLElement).id);
    if (f && errors[f]) setErrors({ ...errors, [f]: undefined });
  }

  function added(name: string) {
    setNews(`${name} added.`);
    setErrors({ ...errors, skills: undefined });
    if (chosen.length + 1 >= MAX_SKILLS) focusSoon("pf-skills"); // the search field goes away
  }
  /** Words that mean a skill in our list add that skill */
  function addOwn(text: string) {
    const skill = matchSkill(index, text);
    if (skill && ids.includes(skill.id)) return setNews(`You already have ${skill.name}.`);
    if (skill) setIds([...ids, skill.id]); else setNames([...names, text]);
    added(skill?.name ?? text);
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
    <form onSubmit={save} onInput={fixed} noValidate className="grid min-w-0 grid-cols-1 gap-4">
      <DialogHeader>
        <DialogTitle>{item ? "Edit your work sample" : "Add a work sample"}</DialogTitle>
        <DialogDescription>Saved on your account. Only you can see it.</DialogDescription>
      </DialogHeader>
      <div className="grid gap-1.5">
        <Label htmlFor="pf-title">Title</Label>
        <Input {...state("title", "pf-title-hint")} required maxLength={MAX_TITLE} value={title} onChange={(e) => setTitle(e.target.value)} />
        <p id="pf-title-hint" role="status" className="sr-only not-empty:not-sr-only not-empty:text-xs not-empty:text-muted-foreground">{title.length >= MAX_TITLE && `A title can have up to ${MAX_TITLE} characters. You have used them all.`}</p>
        {problem("title")}
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="pf-summary">What you did (optional)</Label>
        <Textarea {...state("summary", "pf-summary-hint")} rows={4} value={summary} onChange={(e) => setSummary(e.target.value)} />
        <p id="pf-summary-hint" className="text-xs text-muted-foreground">Say what you made, how, and what came of it. {summary.trim().length} of {MAX_SUMMARY} characters.</p>
        {problem("summary")}
      </div>
      <div id="pf-skills" tabIndex={-1} role="group" aria-label="Skills you used" className="grid grid-cols-1 gap-2 outline-none">
        {chosen.length < MAX_SKILLS
          ? <SkillSearch
              label="Skills you used (optional)" skills={(skillList.data ?? []).filter((s) => !ids.includes(s.id))} loading={skillList.isLoading}
              onAdd={(s) => { setIds([...ids, s.id]); added(s.name); }}
              own={{ chosen: chosen.map((c) => c.name), onAdd: addOwn, onText: setTyped }} errorId={errors.skills && "add-skill-error"}
            />
          : <p className="text-sm">Skills you used <span className="block text-xs text-muted-foreground">You can choose up to {MAX_SKILLS}. Remove one to choose another.</span></p>}
        {chosen.length > 0 && (
          <ul className="flex flex-wrap gap-1.5">
            {chosen.map((c) => (
              <li key={c.key} className="inline-flex max-w-full items-center border text-xs">
                <span className="min-w-0 wrap-anywhere py-1 pl-2">{c.name}</span>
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
        <Input {...state("date")} type="date" required min={FIRST_DAY} max={today()} value={date} onChange={(e) => setDate(e.target.value)} />
        {problem("date")}
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="pf-url">Link to the work (optional)</Label>
        <Input {...state("url", "pf-url-hint")} type="url" inputMode="url" maxLength={MAX_URL} placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} />
        <p id="pf-url-hint" className="text-xs text-muted-foreground">It must start with https://. We don&apos;t open or check it.</p>
        {problem("url")}
      </div>
      {failed && <p role="alert" className="text-sm text-destructive">{failed}{newer && " Press “Save over it” to replace the newer version, or close this form to keep it."}</p>}
      <DialogFooter>
        <Button type="submit" aria-disabled={busy} className="aria-disabled:opacity-50">{busy ? "Saving…" : newer ? "Save over it" : item ? "Save changes" : "Add work sample"}</Button>
      </DialogFooter>
    </form>
  );
}
