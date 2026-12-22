"use client";

import Link from "next/link";
import { PageHeader } from "@/components/app/ui-bits";
import { CloseAccount, DeleteData, ExportData, leaveAccount } from "@/components/auth/your-data";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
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

      <section className="border bg-card p-4" aria-labelledby="data-h">
        <h2 id="data-h" className="font-heading text-lg font-semibold">Your data</h2>
        <p className="mt-1 text-sm text-muted-foreground">Your profile, CV details, skills and test results are saved to your account. Learning progress, portfolio samples and settings are stored in this browser.</p>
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
