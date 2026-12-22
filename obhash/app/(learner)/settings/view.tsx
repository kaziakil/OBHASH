"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { PageHeader } from "@/components/app/ui-bits";
import { authClient } from "@/lib/auth/client";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { deleteSavedProfile } from "@/lib/profile/sync";
import { useLearnerStore, type Settings } from "@/store/client/learner-store";

type ToggleKey = "publicVerification" | "employerVisibility" | "reminders" | "agentAccess";
const TOGGLES: { key: ToggleKey; label: string; hint: string }[] = [
  { key: "publicVerification", label: "Public verification page", hint: "Let anyone with the link see your verified scores." },
  { key: "employerVisibility", label: "Employer visibility", hint: "Let employers who use OBHASH find your verified profile." },
  { key: "reminders", label: "Study reminders", hint: "Weekly nudges to stay on your path." },
  { key: "agentAccess", label: "Agent access", hint: "Let an AI assistant you choose read your readiness data." },
];
const LANGS = [{ v: "en", l: "English" }, { v: "bn", l: "Bangla (planned)" }];

export default function SettingsPage() {
  const store = useLearnerStore();
  const { profile, settings, setSettings, reset, signOut } = store;
  const [confirm, setConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);
  const deleteSent = useRef(false); // state updates too late to stop a second click in the same tick

  // The account copy goes first: if only the browser were cleared, the data would come back at the next visit.
  const deleteAll = async () => {
    if (deleteSent.current) return;
    deleteSent.current = true;
    setDeleting(true);
    setDeleteFailed(false);
    const ok = await deleteSavedProfile();
    setDeleting(false);
    if (!ok) { deleteSent.current = false; setDeleteFailed(true); return; }
    reset();
    window.location.assign("/"); // a full load, so saving starts fresh for the next profile
  };

  const exportData = () => {
    const state = Object.fromEntries(Object.entries(useLearnerStore.getState()).filter(([, v]) => typeof v !== "function"));
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "obhash-data.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Account" title="Settings" />

      <section className="border bg-card p-4" aria-labelledby="prof-h">
        <h2 id="prof-h" className="font-heading text-lg font-semibold">Profile</h2>
        <p className="mt-1 text-sm">{profile?.name ?? "Signed in"}{profile ? ` · ${profile.education} · ${profile.weeklyHours} h per week` : ""}</p>
        <Link href="/profile" className="mt-1 inline-block text-sm text-primary underline">Edit profile</Link>
        <div className="mt-4">
          <label htmlFor="lang" className="text-sm font-medium">Language</label>
          <Select items={LANGS.map((l) => ({ value: l.v, label: l.l }))} value={settings.language} onValueChange={(v) => v && setSettings({ language: v } as Partial<Settings>)}>
            <SelectTrigger id="lang" className="mt-1 w-full sm:w-64"><SelectValue /></SelectTrigger>
            <SelectContent>
              {LANGS.map((l) => <SelectItem key={l.v} value={l.v}>{l.l}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </section>

      <section className="border bg-card p-4" aria-labelledby="cons-h">
        <h2 id="cons-h" className="font-heading text-lg font-semibold">Consent and sharing</h2>
        <ul className="mt-2 divide-y">
          {TOGGLES.map((t) => (
            <li key={t.key} className="flex items-start justify-between gap-4 py-3">
              <div>
                <label htmlFor={t.key} className="text-sm font-medium">{t.label}</label>
                <p id={`${t.key}-hint`} className="text-xs text-muted-foreground">{t.hint}</p>
              </div>
              <Switch id={t.key} aria-describedby={`${t.key}-hint`} checked={settings[t.key]} onCheckedChange={(v) => setSettings({ [t.key]: v })} />
            </li>
          ))}
        </ul>
      </section>

      <section className="border bg-card p-4" aria-labelledby="data-h">
        <h2 id="data-h" className="font-heading text-lg font-semibold">Your data</h2>
        <p className="mt-1 text-sm text-muted-foreground">Your profile, CV details, skills and test results are saved to your account. Learning progress, portfolio samples and settings are stored in this browser.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="outline" onClick={exportData}>Export my data (JSON)</Button>
          <Button variant="destructive" onClick={() => setConfirm(true)}>Delete my CV and data</Button>
          <Button variant="outline" onClick={async () => { await authClient.signOut(); signOut(); window.location.assign("/"); }}>Sign out</Button>
        </div>
      </section>

      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete your CV and data?</DialogTitle>
            <DialogDescription>This removes your skills, scores, progress and settings from your account and this browser. It cannot be undone.</DialogDescription>
          </DialogHeader>
          {deleteFailed && <p role="alert" className="text-sm text-destructive">We couldn&apos;t delete your data. Nothing was removed. Try again.</p>}
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirm(false)}>Cancel</Button>
            <Button variant="destructive" aria-disabled={deleting} className="aria-disabled:opacity-50" onClick={deleteAll}>{deleting ? "Deleting…" : "Delete everything"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
