"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PageHeader } from "@/components/app/ui-bits";
import { CloseAccount, DeleteData, ExportData, leaveAccount } from "@/components/auth/your-data";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useAiTextChoice } from "@/lib/profile/ai-text";
import { useLearnerStore, type Settings } from "@/store/client/learner-store";

type ToggleKey = "publicVerification" | "employerVisibility" | "reminders" | "agentAccess";
const TOGGLES: { key: ToggleKey; label: string; hint: string }[] = [
  { key: "publicVerification", label: "Public verification page", hint: "Let anyone with the link see your verified scores." },
  { key: "employerVisibility", label: "Employer visibility", hint: "Let employers who use OBHASH find your verified profile." },
  { key: "reminders", label: "Study reminders", hint: "Weekly nudges to stay on your path." },
  { key: "agentAccess", label: "Agent access", hint: "Let an AI assistant you choose read your readiness data." },
];
const LANGS = [{ v: "en", l: "English" }, { v: "bn", l: "Bangla (planned)" }];

/** Saved on the account, not in this browser: the switch shows what the server has. */
function AssistantChats() {
  const { choice, failed, loading, retry, change } = useAiTextChoice();
  const [news, setNews] = useState<"" | "busy" | "on" | "off" | "failed">("");
  const busy = news === "busy";
  const usable = !failed && (choice === "on" || choice === "off");
  const toggle = useRef<HTMLElement>(null);
  const retried = useRef(false);
  // The "Try again" button goes away once it worked: move the focus to the switch.
  useEffect(() => {
    if (!usable || !retried.current) return;
    retried.current = false;
    toggle.current?.focus();
  }, [usable]);

  const flip = async (on: boolean) => {
    if (busy) return;
    setNews("busy");
    const now = await change(on ? "on" : "off");
    setNews(now === "none" ? "" : now ?? "failed");
  };

  const status = busy ? "Saving your choice…"
    : failed ? (loading ? "Loading your choice…" : "")
    : news === "on" && choice === "on" ? "Saved. New chats are saved from now on."
    : news === "off" && choice === "off" ? "Saved. New chats are not saved. We are erasing the ones we saved. This can take a day or more."
    : choice === undefined ? "Loading your choice…"
    : choice === "none" ? "You have no saved profile yet, so your chats are not saved."
    : "";

  return (
    <section id="assistant-chats" className="scroll-mt-20 border bg-card p-4" aria-labelledby="chats-h">
      <h2 id="chats-h" className="font-heading text-lg font-semibold">Assistant chats</h2>
      <div className="mt-2 flex items-start justify-between gap-4">
        <div>
          <label htmlFor="ai-text" className="text-sm font-medium">Save my assistant chats to improve OBHASH</label>
          <div id="ai-text-hint" className="mt-1 space-y-1 text-xs text-muted-foreground">
            <p>When this is on, we save your newest message and the reply for up to 60 days. We remove your name, emails, phone numbers and links where we can find them, but we can miss some.</p>
            <p>When you turn it off, we stop saving chats and erase the ones we saved. The assistant works the same either way.</p>
            <p><Link href="/privacy" className="text-primary underline">Read more on the privacy page</Link></p>
          </div>
        </div>
        {/* Not `disabled` while saving: that would drop the keyboard focus. */}
        <Switch ref={toggle} id="ai-text" aria-describedby="ai-text-hint" checked={choice === "on"} disabled={!usable} readOnly={busy} onCheckedChange={(on) => void flip(on)} />
      </div>
      <p role="status" className={status ? "mt-2 text-sm" : "sr-only"}>{status}</p>
      {news === "failed" && <p role="alert" className="mt-2 text-sm text-destructive">We couldn&apos;t save your choice. Try again.</p>}
      {failed && !busy && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <p role="alert" className="text-sm text-destructive">We couldn&apos;t load your choice, so the switch may be wrong. Your chats may be saved.</p>
          <Button size="sm" variant="outline" aria-disabled={loading} className="aria-disabled:opacity-50" onClick={() => { retried.current = true; if (!loading) retry(); }}>Try again</Button>
        </div>
      )}
    </section>
  );
}

export default function SettingsPage() {
  const store = useLearnerStore();
  const { profile, settings, setSettings } = store;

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

      <AssistantChats />

      <section className="border bg-card p-4" aria-labelledby="data-h">
        <h2 id="data-h" className="font-heading text-lg font-semibold">Your data</h2>
        <p className="mt-1 text-sm text-muted-foreground">Your profile, CV details, skills, test results and your choice about assistant chats are saved to your account. Learning progress, portfolio samples and the other settings are stored in this browser.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <ExportData label="Export my data (JSON)" />
          <DeleteData />
          <CloseAccount />
          <Button variant="outline" onClick={() => void leaveAccount()}>Sign out</Button>
        </div>
      </section>
    </div>
  );
}
