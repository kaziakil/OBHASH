"use client";

import { useEffect, useMemo, useState } from "react";
import { DemoBadge, PageHeader } from "@/components/app/ui-bits";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { useHydrated, useLearnerStore } from "@/store/client/learner-store";

const KEY = "obhash-reminders";
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const TIMES = ["08:00", "12:00", "18:00", "20:00"];
interface Prefs { days: number[]; time: string; channel: "email" | "push" }
const DEFAULTS: Prefs = { days: [1, 3, 5], time: "08:00", channel: "email" };

function nextDates(prefs: Prefs, count: number) {
  const out: Date[] = [];
  if (!prefs.days.length) return out;
  const [h, m] = prefs.time.split(":").map(Number);
  const now = new Date();
  for (let i = 0; i < 60 && out.length < count; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, h, m);
    if (prefs.days.includes(d.getDay()) && d > now) out.push(d);
  }
  return out;
}

const MESSAGES = [
  "This week: your next learning path modules. Open the path to see the hours.",
  "A short study session today keeps your re-assessment on schedule.",
  "You are close to your re-assessment. Finish the remaining modules first.",
];

export default function RemindersPage() {
  const hydrated = useHydrated();
  const { settings, setSettings } = useLearnerStore();
  const [prefs, setPrefs] = useState<Prefs>(DEFAULTS);
  const [loaded, setLoaded] = useState(false);
  const [tested, setTested] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (raw) setPrefs({ ...DEFAULTS, ...JSON.parse(raw) });
    } catch { /* ignore bad data */ }
    setLoaded(true);
  }, []);
  useEffect(() => { if (loaded) localStorage.setItem(KEY, JSON.stringify(prefs)); }, [prefs, loaded]);

  const upcoming = useMemo(() => (hydrated ? nextDates(prefs, 3) : []), [prefs, hydrated]);
  const toggleDay = (d: number) =>
    setPrefs((p) => ({ ...p, days: p.days.includes(d) ? p.days.filter((x) => x !== d) : [...p.days, d].sort() }));
  const channelLabel = prefs.channel === "email" ? "email" : "browser push";

  return (
    <div className="w-full">
      <PageHeader eyebrow="Settings" title="Reminders and nudges" intro="A few gentle prompts to keep you on your learning path. At most 3 a week." />

      <div className="grid gap-5">
        <div className="flex items-center justify-between gap-4 border bg-card p-4">
          <div>
            <Label htmlFor="rm-on" className="text-sm font-medium">Send me reminders</Label>
            <p className="text-xs text-muted-foreground">Turn off to stop every nudge.</p>
          </div>
          <Switch id="rm-on" checked={settings.reminders} onCheckedChange={(v) => setSettings({ reminders: v })} />
        </div>

        <fieldset className="border bg-card p-4" disabled={!settings.reminders}>
          <legend className="px-1 text-sm font-medium">Days</legend>
          <div className="flex flex-wrap gap-2">
            {DAYS.map((d, i) => (
              <Button key={d} type="button" size="sm" variant={prefs.days.includes(i) ? "default" : "outline"} aria-pressed={prefs.days.includes(i)} onClick={() => toggleDay(i)}>
                {d}
              </Button>
            ))}
          </div>
          <div className="mt-4 grid gap-1.5">
            <Label htmlFor="rm-time">Time</Label>
            <select id="rm-time" value={prefs.time} onChange={(e) => setPrefs((p) => ({ ...p, time: e.target.value }))} className="h-9 w-32 border border-input bg-background px-2 text-sm">
              {TIMES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div className="mt-4">
            <p className="mb-1.5 text-sm font-medium">Send by</p>
            <RadioGroup value={prefs.channel} onValueChange={(v) => setPrefs((p) => ({ ...p, channel: v as Prefs["channel"] }))} className="grid-cols-2">
              {([["email", "Email"], ["push", "Browser push"]] as const).map(([v, l]) => (
                <label key={v} className="flex items-center gap-2 border p-2 text-sm"><RadioGroupItem value={v} /> {l}</label>
              ))}
            </RadioGroup>
          </div>
        </fieldset>

        <section className="border bg-card p-4" aria-label="Next reminders">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-heading font-semibold">Next three reminders</h2>
            <DemoBadge>Preview</DemoBadge>
          </div>
          {!settings.reminders ? (
            <p className="mt-2 text-sm text-muted-foreground">Reminders are off.</p>
          ) : upcoming.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">Pick at least one day.</p>
          ) : (
            <ol className="mt-2 divide-y">
              {upcoming.map((d, i) => (
                <li key={d.toISOString()} className="py-2 text-sm">
                  <p className="font-medium">{d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}, {prefs.time} by {channelLabel}</p>
                  <p className="text-muted-foreground">{MESSAGES[i % MESSAGES.length]}</p>
                </li>
              ))}
            </ol>
          )}
          <p className="mt-2 text-xs text-muted-foreground">Quiet hours 22:00 to 07:00.</p>
        </section>

        <div className="flex flex-wrap items-center gap-3">
          <Button variant="outline" disabled={!settings.reminders} onClick={() => setTested(true)}>Send me a test reminder</Button>
          <DemoBadge>Demo</DemoBadge>
          <div aria-live="polite" aria-atomic="true">{tested && <p className="text-sm text-primary">Test reminder queued by {channelLabel}. Nothing was actually sent in this demo.</p>}</div>
        </div>
      </div>
    </div>
  );
}
