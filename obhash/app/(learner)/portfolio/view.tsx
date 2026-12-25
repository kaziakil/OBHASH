"use client";

import Link from "next/link";
import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { ConfirmDialog } from "@/components/app/confirm-dialog";
import { itemMotion, motion, Presence } from "@/components/app/motion";
import { PAGE_TITLE_ID, PageHeader } from "@/components/app/ui-bits";
import { SkillChip } from "@/components/next-v1/skill-chip";
import { useMySkills } from "@/components/next-v1/use-my-skills";
import { Button, buttonVariants } from "@/components/ui/button";
import { focusSoon } from "@/lib/focus-soon";
import { langOf } from "@/lib/utils";
import { NewerVersionError } from "@/store/api";
import { useLearnerStore } from "@/store/client/learner-store";
import { usePortfolio, usePortfolioActions } from "@/store/queries";
import type { PortfolioItem } from "@/store/types";
import { SampleDialog } from "./sample-dialog";

const dayText = (date: string) => new Date(`${date}T00:00`).toLocaleDateString("en", { day: "numeric", month: "short", year: "numeric" });

export default function PortfolioPage() {
  const { data, isPending, isError, isFetching, error, refetch } = usePortfolio();
  const { remove } = usePortfolioActions();
  const mine = useMySkills();
  const waiting = useLearnerStore((s) => s.addedPortfolio.length);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<PortfolioItem | null>(null);
  const [asking, setAsking] = useState(false);
  const [removing, setRemoving] = useState<PortfolioItem | null>(null);
  /** `removing` is a newer version than the one the learner first chose to remove */
  const [newer, setNewer] = useState(false);
  const [news, setNews] = useState("");
  const [failed, setFailed] = useState("");

  const empty = data?.length === 0;

  function edit(item: PortfolioItem | null) {
    setNews(""); setFailed("");
    setEditing(item);
    setOpen(true);
  }

  function close() {
    setOpen(false);
    // Its Edit button is gone when the sample was removed on another device, so focus needs another place.
    if (editing && !data?.some((p) => p.id === editing.id)) focusSoon(PAGE_TITLE_ID);
  }

  function ask(item: PortfolioItem, isNewer = false) {
    setRemoving(item); setNewer(isNewer); setAsking(true);
  }

  async function removeNow(item: PortfolioItem) {
    setNews(`Removing “${item.title}”…`); setFailed("");
    focusSoon(PAGE_TITLE_ID);
    try {
      await remove(item.id, item.updatedAt);
      setNews(`“${item.title}” removed.`);
    } catch (e) {
      setNews("");
      setFailed((e as Error).message);
      // Asks again about the version that is there now. Not over a dialog the learner opened meanwhile: the message is enough then.
      if (e instanceof NewerVersionError && !document.querySelector("[role=dialog][data-open]")) ask(e.item, true);
    }
  }

  return (
    <div className="w-full">
      <PageHeader
        eyebrow="Work samples"
        title="Portfolio"
        intro="Work you have done, in your own words. You can use it in your CV. Only you can see this page."
        actions={data && !empty ? <><Link href="/cv-builder" className={buttonVariants({ variant: "outline" })}>Use in my CV</Link><Button onClick={() => edit(null)}>Add a work sample</Button></> : undefined}
      />

      <p role="status" className="text-sm wrap-anywhere text-muted-foreground not-empty:mb-4">{isPending ? "Loading your portfolio…" : news}</p>
      {failed && <p role="alert" className="mb-4 text-sm text-destructive">{failed}</p>}
      {waiting > 0 && (
        <p className="mb-4 border bg-card p-3 text-sm">
          {waiting === 1 ? "1 older work sample is" : `${waiting} older work samples are`} still only in this browser. We are moving {waiting === 1 ? "it" : "them"} to your account. If this message stays, reload the page.
        </p>
      )}

      {isError && !data && (
        <div role="alert" className="border bg-card p-6">
          <p className="text-sm">{error.message}</p>
          <Button className="mt-3" variant="outline" aria-disabled={isFetching} onClick={() => { void refetch(); focusSoon(PAGE_TITLE_ID); }}>{isFetching ? "Trying again…" : "Try again"}</Button>
        </div>
      )}

      {empty && !waiting && (
        <section aria-labelledby="pf-empty" className="border border-dashed bg-card p-6 sm:p-8">
          <h2 id="pf-empty" className="font-heading text-lg font-semibold">Add your first work sample</h2>
          <p className="mt-1 max-w-prose text-sm text-muted-foreground">
            It can be a class project, something you did at work, or a task you practised with. For example: “I cleaned a sales sheet in Excel and made a chart of monthly totals.”
          </p>
          <Button className="mt-4" onClick={() => edit(null)}>Add a work sample</Button>
        </section>
      )}

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Presence>
          {(data ?? []).map((p) => (
            <motion.li key={p.id} {...itemMotion} className="flex min-w-0 flex-col gap-2 border bg-card p-4">
              <h2 lang={langOf(p.title)} className="wrap-anywhere font-heading font-semibold">{p.title}</h2>
              <p className="text-xs text-muted-foreground">{dayText(p.date)} · Added by you</p>
              {p.summary && <p lang={langOf(p.summary)} className="whitespace-pre-line break-words text-sm text-muted-foreground">{p.summary}</p>}
              {p.skills.length + p.otherSkills.length > 0 && (
                <ul aria-label="Skills" className="flex flex-wrap gap-1.5">
                  {p.skills.map((id) => <li key={id} className="min-w-0 max-w-full"><SkillChip>{mine.name(id)}</SkillChip></li>)}
                  {p.otherSkills.map((name) => <li key={`other-${name}`} className="min-w-0 max-w-full"><SkillChip>{name}</SkillChip></li>)}
                </ul>
              )}
              {p.url && (
                <a href={p.url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex min-h-6 items-center gap-1 self-start text-sm text-primary underline underline-offset-2">
                  <span className="break-all">{new URL(p.url).hostname}</span><ExternalLink className="size-3.5 shrink-0" aria-hidden />
                  <span className="sr-only">: open “{p.title}” in a new tab</span>
                </a>
              )}
              <div className="mt-auto flex gap-2 pt-2">
                <Button size="sm" variant="outline" aria-label={`Edit ${p.title}`} onClick={() => edit(p)}>Edit</Button>
                <Button size="sm" variant="ghost" aria-label={`Remove ${p.title}`} onClick={() => ask(p)}>Remove</Button>
              </div>
            </motion.li>
          ))}
        </Presence>
      </ul>

      <ConfirmDialog
        open={asking} onOpenChange={setAsking} title={newer ? "Remove the newer version?" : "Remove this work sample?"} action="Remove"
        text={`${newer ? "This work sample was changed in another tab or on another device. To read the newer version first, press Cancel. " : ""}“${removing?.title ?? ""}” will be deleted from your account. It cannot be undone.`}
        onConfirm={() => { if (removing) void removeNow(removing); }}
      />
      <SampleDialog
        open={open} item={editing} onClose={close}
        onSaved={(title) => { setOpen(false); setNews(editing ? `“${title}” saved.` : `“${title}” added.`); if (!editing) focusSoon(PAGE_TITLE_ID); }}
      />
    </div>
  );
}
