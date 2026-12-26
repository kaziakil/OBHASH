"use client";

import { useState } from "react";
import { PageHeader } from "@/components/app/ui-bits";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CALLS_A_MINUTE, KEEP_CALLS_DAYS, PERMISSIONS, UNUSED_DAYS, type CallResult, type Permission } from "@/lib/agent/shared";
import { useAgentConnections, useSwitchAgentApp } from "@/store/queries";

export function NotYet() {
  return (
    <div className="w-full">
      <PageHeader
        eyebrow="Settings"
        title="Agent access"
        intro="Connecting your own AI assistant to your OBHASH results is not available yet. Nothing is shared, and nothing can be switched on here."
      />
    </div>
  );
}

const STATE = { active: "Allowed", removed: "Removed", unused: `Paused: not used for ${UNUSED_DAYS} days` } as const;
const RESULT: Record<CallResult, string> = { allowed: "Allowed", no_permission: "Refused: you did not allow this", test_open: "Refused: you had a test open" };
const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const time = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export function Connections({ address }: { address: string }) {
  const { data, isError, refetch } = useAgentConnections();
  const change = useSwitchAgentApp();
  const [copied, setCopied] = useState(false);
  async function copy() {
    try { await navigator.clipboard.writeText(address); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* clipboard blocked: the address can be selected */ }
  }

  return (
    <div className="w-full">
      <PageHeader eyebrow="Settings" title="Agent access" intro="Let your own AI app, such as Claude or ChatGPT, read the OBHASH results you choose. It can't change anything, and it only ever sees your account." />
      <div className="grid gap-6 [&>*]:min-w-0">
        <section aria-labelledby="aa-connect" className="border bg-card p-4">
          <h2 id="aa-connect" className="font-heading font-semibold">Connect an app</h2>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
            <li>In your AI app, add a custom connector or MCP server. Not every plan or country has this.</li>
            <li>Paste this address, and choose OAuth if the app asks how to sign in.</li>
            <li>Sign in with Google, and tick what the app may read.</li>
          </ol>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <code className="border bg-muted/40 px-3 py-2 text-sm [overflow-wrap:anywhere]">{address}</code>
            <Button variant="outline" size="sm" onClick={copy}><span aria-live="polite">{copied ? "Copied" : "Copy address"}</span></Button>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">The company behind the app may keep what it reads. While you have a test open, no app can read anything. Limit: {CALLS_A_MINUTE} calls a minute.</p>
        </section>

        <section aria-labelledby="aa-apps">
          <h2 id="aa-apps" className="mb-2 font-heading font-semibold">Your apps</h2>
          {isError && !data ? <p role="alert" className="text-sm">We couldn&apos;t load your apps. <button type="button" className="underline underline-offset-2" onClick={() => refetch()}>Try again</button></p>
            : !data ? <p role="status" className="text-sm text-muted-foreground">Loading…</p>
            : !data.connections.length ? <p className="text-sm text-muted-foreground">No app can read your results.</p> : (
              <ul className="divide-y border bg-card">
                {data.connections.map((c) => (
                  <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 p-3">
                    <div className="min-w-0 text-sm [overflow-wrap:anywhere]">
                      <p className="font-medium">{c.appName} <span className="font-normal text-muted-foreground">· {STATE[c.state]}</span></p>
                      <p className="text-xs text-muted-foreground">May read: {c.permissions.map((p) => PERMISSIONS[p as Permission]?.label ?? p).join(", ") || "only the public role list"}</p>
                      <p className="text-xs text-muted-foreground">Allowed on {day(c.allowedAt)}. {c.lastUsedAt ? `Last used ${time(c.lastUsedAt)}` : "Not used yet"}</p>
                    </div>
                    <Button variant={c.state === "active" ? "destructive" : "outline"} size="sm" disabled={change.isPending} aria-label={`${c.state === "active" ? "Remove" : "Allow again"}: ${c.appName}`}
                      onClick={() => change.mutate({ id: c.id, allowed: c.state !== "active" })}>{c.state === "active" ? "Remove" : "Allow again"}</Button>
                  </li>
                ))}
              </ul>
            )}
          {change.isError && <p role="alert" className="mt-2 text-sm text-destructive">{change.error.message}</p>}
        </section>

        {!!data?.calls.length && (
          <section aria-labelledby="aa-calls">
            <h2 id="aa-calls" className="mb-2 font-heading font-semibold">Last calls</h2>
            <div className="overflow-x-auto border bg-card">
              <Table>
                <TableHeader><TableRow><TableHead>When</TableHead><TableHead>App</TableHead><TableHead>Tool</TableHead><TableHead>Result</TableHead></TableRow></TableHeader>
                <TableBody>{data.calls.map((c) => <TableRow key={c.id}><TableCell>{time(c.at)}</TableCell><TableCell>{c.appName}</TableCell><TableCell><code>{c.tool}</code></TableCell><TableCell>{RESULT[c.result]}</TableCell></TableRow>)}</TableBody>
              </Table>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">The last 20. We delete calls after {KEEP_CALLS_DAYS} days, and never save what was read.</p>
          </section>
        )}
      </div>
    </div>
  );
}
