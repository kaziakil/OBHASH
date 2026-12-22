"use client";

import { itemMotion, motion, Presence } from "@/components/app/motion";
import { useState } from "react";
import { BadgeCheckIcon } from "lucide-react";
import { DemoBadge, PAGE_TITLE_ID, PageHeader } from "@/components/app/ui-bits";
import { SkillChip } from "@/components/next-v1/skill-chip";
import { useMySkills } from "@/components/next-v1/use-my-skills";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/app/confirm-dialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { focusSoon } from "@/lib/focus-soon";
import { useLearnerStore } from "@/store/client/learner-store";
import { usePortfolio } from "@/store/queries";

export default function PortfolioPage() {
  const portfolio = usePortfolio();
  const mine = useMySkills();
  const { settings, setSettings, addedPortfolio: added, addPortfolioItem, removePortfolioItem } = useLearnerStore();
  const [open, setOpen] = useState(false);
  const [removing, setRemoving] = useState<{ id: string; title: string } | null>(null);
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [skills, setSkills] = useState("");

  const all = [...(portfolio.data ?? []), ...added];

  function add(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    addPortfolioItem({
      id: `local-${Date.now()}`, title: title.trim(), summary: summary.trim(), verified: false,
      skills: skills.split(",").map((s) => s.trim()).filter(Boolean), date: new Date().toISOString().slice(0, 10),
    });
    setTitle(""); setSummary(""); setSkills(""); setOpen(false);
  }

  return (
    <div className="w-full">
      <PageHeader
        eyebrow="Work samples"
        title="Portfolio"
        intro="Pieces you made in practice tasks. Verified means a practice task backs it."
        actions={<Button onClick={() => setOpen(true)}>Add a work sample</Button>}
      />

      <div className="mb-5 flex items-center justify-between gap-4 border bg-card p-4">
        <div>
          <Label htmlFor="pf-share" className="text-sm font-medium">Share with employers I approve</Label>
          <p id="pf-share-hint" className="text-xs text-muted-foreground">Approved employers see these pieces next to your verified scores.</p>
        </div>
        <Switch id="pf-share" aria-describedby="pf-share-hint" checked={settings.employerVisibility} onCheckedChange={(v) => setSettings({ employerVisibility: v })} />
      </div>

      <div aria-live="polite" aria-atomic="true">{portfolio.isLoading && <p className="text-sm text-muted-foreground">Loading</p>}</div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Presence>
        {all.map((p) => (
          <motion.li key={p.id} {...itemMotion} className="flex flex-col gap-2 border bg-card p-4">
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-heading font-semibold">{p.title}</h2>
              {p.verified
                ? <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-primary"><BadgeCheckIcon className="size-4" /> Verified</span>
                : <span className="shrink-0 text-xs text-muted-foreground">{p.id.startsWith("local-") ? "Added by you" : "Draft"}</span>}
            </div>
            <p className="text-sm text-muted-foreground">{p.summary}</p>
            <div className="flex flex-wrap gap-1.5">{p.skills.map((s) => <SkillChip key={s}>{mine.name(s)}</SkillChip>)}</div>
            <div className="mt-auto flex items-center justify-between">
              <p className="text-xs text-muted-foreground">{p.date}</p>
              {p.id.startsWith("local-") && (
                <button type="button" onClick={() => setRemoving({ id: p.id, title: p.title })} aria-label={`Remove ${p.title}`} className="text-xs text-muted-foreground underline underline-offset-2 hover:text-destructive">Remove</button>
              )}
            </div>
          </motion.li>
        ))}
        </Presence>
      </ul>

      <ConfirmDialog
        open={!!removing} onOpenChange={(o) => { if (!o) setRemoving(null); }} title="Remove this work sample?" action="Remove"
        text={`"${removing?.title ?? ""}" will be deleted from this browser. It cannot be undone.`}
        onConfirm={() => { if (!removing) return; removePortfolioItem(removing.id); focusSoon(PAGE_TITLE_ID); }}
      />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <form onSubmit={add} className="grid gap-4">
            <DialogHeader>
              <DialogTitle>Add a work sample</DialogTitle>
              <DialogDescription>Kept in this browser only. <DemoBadge /></DialogDescription>
            </DialogHeader>
            <div className="grid gap-1.5"><Label htmlFor="pf-t">Title</Label><Input id="pf-t" value={title} onChange={(e) => setTitle(e.target.value)} required /></div>
            <div className="grid gap-1.5"><Label htmlFor="pf-s">What you did</Label><Textarea id="pf-s" rows={3} value={summary} onChange={(e) => setSummary(e.target.value)} /></div>
            <div className="grid gap-1.5"><Label htmlFor="pf-k">Skills, comma separated</Label><Input id="pf-k" value={skills} onChange={(e) => setSkills(e.target.value)} /></div>
            <DialogFooter><Button type="submit">Add sample</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
