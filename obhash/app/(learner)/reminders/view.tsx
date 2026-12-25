"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { PAGE_TITLE_ID, PageHeader } from "@/components/app/ui-bits";
import { focusSoon } from "@/lib/focus-soon";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { addThisDevice, canPush, dropThisDevice, thisDevice } from "@/lib/reminders/device";
import { MAX_DAYS, nextReminder, TIMES, type Schedule } from "@/lib/reminders/schedule";
import type { ReminderState } from "@/lib/reminders/server";
import { useLearnerStore } from "@/store/client/learner-store";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
type Choice = Pick<Schedule, "days" | "time">;
const DEFAULTS: Choice = { days: [1, 3, 5], time: "08:00" };

async function call<T>(url: string, method: "GET" | "PUT" | "DELETE", body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method, cache: "no-store", signal: AbortSignal.timeout(30_000),
    ...(body !== undefined && { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
  });
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}

const load = async () => {
  const [state, sub] = await Promise.all([call<ReminderState>("/api/reminders", "GET"), thisDevice()]);
  return { ...state, endpoint: sub?.endpoint ?? null, supported: canPush(), now: Date.now() };
};

function nextDates(s: Schedule, from: number, count: number) {
  const out: Date[] = [];
  for (let at = new Date(from); out.length < count; out.push(at)) at = nextReminder(s, at);
  return out;
}

export default function RemindersPage() {
  const client = useQueryClient();
  const userId = useLearnerStore((s) => s.ownerUserId);
  const key = ["reminders", userId];
  const { data, isError, refetch } = useQuery({ queryKey: key, queryFn: load, enabled: !!userId, staleTime: 0 });
  const [draft, setDraft] = useState<Choice | null>(null);
  const [busy, setBusy] = useState(false);
  const [news, setNews] = useState("");
  const [problem, setProblem] = useState("");

  const on = !!data?.schedule;
  const here = !!data?.endpoint && data.endpoints.includes(data.endpoint);
  const choice = draft ?? data?.schedule ?? DEFAULTS;
  const changed = on && !!draft;
  const canTurnOn = !!data?.supported && !!data.publicKey;

  /** One action at a time. `work` returns what to tell the learner. */
  async function act(work: () => Promise<string>, failed: string) {
    if (busy) return;
    setBusy(true); setNews(""); setProblem("");
    try { setNews(await work()); } catch { setProblem(failed); }
    await client.invalidateQueries({ queryKey: key });
    setBusy(false);
  }

  const save = async (device?: PushSubscription) => {
    await call("/api/reminders", "PUT", { ...choice, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone, device: device?.toJSON() });
    setDraft(null);
  };
  const turnOn = () => act(async () => {
    const device = await addThisDevice(data!.publicKey!);
    if (device === "blocked") { setProblem("Your browser is blocking notifications. Allow them for this site in your browser settings, then try again."); return ""; }
    await save(device);
    focusSoon("rm-on"); // "Add this browser" goes away
    return "Reminders are on in this browser.";
  }, "We couldn't turn on reminders in this browser. Try again.");
  const turnOff = () => act(async () => {
    await call("/api/reminders", "DELETE");
    await dropThisDevice();
    return "Reminders are off on all your devices.";
  }, "We couldn't turn off your reminders. Try again.");
  const sendTest = () => act(async () => {
    await call("/api/reminders/test", "PUT", { endpoint: data!.endpoint });
    return "Sent. It should appear in a few seconds. If it doesn't, check that your device allows notifications from this browser.";
  }, "We couldn't send the test. Try again.");

  const toggleDay = (d: number) => {
    setNews("");
    setDraft({ ...choice, days: choice.days.includes(d) ? choice.days.filter((x) => x !== d) : [...choice.days, d].sort() });
  };

  return (
    <div className="w-full">
      <Link href="/settings" className="mb-3 inline-block text-sm text-muted-foreground hover:text-foreground"><span aria-hidden>← </span>Settings</Link>
      <PageHeader eyebrow="Settings" title="Study reminders" intro={`A browser notification to keep you learning, up to ${MAX_DAYS} days a week.`} />

      {!data ? (
        isError ? (
          <div className="border bg-card p-4">
            <p role="alert" className="text-sm text-destructive">We couldn&apos;t load your reminders.</p>
            <Button className="mt-3" variant="outline" onClick={() => { void refetch(); focusSoon(PAGE_TITLE_ID); }}>Try again</Button>
          </div>
        ) : <p role="status" className="text-sm text-muted-foreground">Loading your reminders…</p>
      ) : (
        <div className="grid gap-5">
          <div className="border bg-card p-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <Label htmlFor="rm-on" className="text-sm font-medium">Send me reminders</Label>
                <p id="rm-hint" className="text-xs text-muted-foreground">Your browser asks for permission first. Turning this off stops reminders on all your devices.</p>
              </div>
              <Switch id="rm-on" aria-describedby="rm-hint" checked={on} readOnly={busy} disabled={!on && (!canTurnOn || !choice.days.length)} onCheckedChange={(v) => void (v ? turnOn() : turnOff())} />
            </div>
            {!data.supported ? (
              <p className="mt-3 text-sm">This browser can&apos;t show reminders. On an iPhone or iPad, add OBHASH to your Home Screen and open it from there.</p>
            ) : !data.publicKey ? (
              <p className="mt-3 text-sm">Reminders are not available yet.</p>
            ) : on && !here && (
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <p className="text-sm">This browser does not get your reminders.</p>
                <Button size="sm" variant="outline" aria-disabled={busy} disabled={!choice.days.length} onClick={() => void turnOn()}>Add this browser</Button>
              </div>
            )}
          </div>

          {/* Without a way to turn reminders on, there is nothing to choose */}
          {(on || canTurnOn) && <fieldset className="border bg-card p-4">
            <legend className="px-1 text-sm font-medium">Days and time</legend>
            <div className="flex flex-wrap gap-2">
              {DAYS.map((d, i) => {
                const picked = choice.days.includes(i);
                return (
                  <Button key={d} type="button" size="sm" variant={picked ? "default" : "outline"} aria-label={`${d}, ${DAY_NAMES[i]}`} aria-pressed={picked} disabled={!picked && choice.days.length >= MAX_DAYS} onClick={() => toggleDay(i)}>
                    {d}
                  </Button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Pick 1 to {MAX_DAYS} days.</p>
            <div className="mt-4 grid gap-1.5">
              <Label htmlFor="rm-time">Time</Label>
              <select id="rm-time" value={choice.time} aria-describedby="rm-time-hint" onChange={(e) => { setNews(""); setDraft({ ...choice, time: e.target.value as Choice["time"] }); }} className="h-9 w-32 border border-input bg-background px-2 text-sm">
                {TIMES.map((t) => <option key={t}>{t}</option>)}
              </select>
              <p id="rm-time-hint" className="text-xs text-muted-foreground">In your local time. It can arrive up to an hour and a half later.</p>
            </div>
            {changed && <Button className="mt-4" aria-disabled={busy} disabled={!choice.days.length} onClick={() => void act(async () => { await save(); focusSoon("rm-time"); return "Saved."; }, "We couldn't save your changes. Try again.")}>Save changes</Button>}
          </fieldset>}

          {data.schedule && (
            <section className="border bg-card p-4" aria-labelledby="rm-next">
              <h2 id="rm-next" className="font-heading font-semibold">Next three reminders</h2>
              <ol className="mt-2 divide-y">
                {nextDates(data.schedule, data.now, 3).map((d) => (
                  <li key={d.toISOString()} className="py-2 text-sm">
                    {d.toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                  </li>
                ))}
              </ol>
            </section>
          )}

          {on && here && <div><Button variant="outline" aria-disabled={busy} onClick={() => void sendTest()}>Send me a test reminder</Button></div>}
          <p role="status" className="text-sm text-primary">{busy ? "Working…" : news}</p>
          {problem && <p role="alert" className="text-sm text-destructive">{problem}</p>}
        </div>
      )}
    </div>
  );
}
