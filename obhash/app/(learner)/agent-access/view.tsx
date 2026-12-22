"use client";

import { useState } from "react";
import { DemoBadge, PageHeader } from "@/components/app/ui-bits";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useLearnerStore } from "@/store/client/learner-store";

// TODO move to store/data
const TOOLS = [
  { id: "read_readiness", returns: "Score 0 to 100 and the top 3 gaps for the target role" },
  { id: "read_skills", returns: "Confirmed skill names and assessment scores per skill" },
  { id: "read_path", returns: "Learning path modules and which are done" },
  { id: "read_uplift", returns: "Before and after scores, dates, AI-free flag" },
  { id: "list_roles", returns: "Public role catalog: jobs and the skills they need" },
];
const LOG = [
  { time: "Today, 9:14", agent: "Career Assistant (partner)", tool: "read_readiness", result: "Allowed" },
  { time: "10 Dec, 16:02", agent: "University job portal", tool: "read_uplift", result: "Allowed" },
  { time: "10 Dec, 16:02", agent: "University job portal", tool: "read_skills", result: "Denied, no consent" },
];
const CONFIG = JSON.stringify({ mcpServers: { obhash: { url: "https://example.invalid/mcp", headers: { Authorization: "Bearer YOUR_TOKEN_HERE" } } } }, null, 2);

export default function AgentAccessPage() {
  const { settings, setSettings } = useLearnerStore();
  const [enabled, setEnabled] = useState<Record<string, boolean>>(() => Object.fromEntries(TOOLS.map((t) => [t.id, true])));
  const [copied, setCopied] = useState(false);
  const [revoked, setRevoked] = useState(false);

  async function copy() {
    try { await navigator.clipboard.writeText(CONFIG); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* clipboard blocked */ }
  }
  function revokeAll() {
    setSettings({ agentAccess: false });
    setEnabled(Object.fromEntries(TOOLS.map((t) => [t.id, false])));
    setRevoked(true);
  }

  return (
    <div className="w-full">
      <PageHeader
        eyebrow="Settings"
        title="Agent access"
        intro="Other AI assistants can read your OBHASH results through our MCP server, only with your consent. Access is read-only and you can remove it any time."
        actions={<DemoBadge>Demo, planned for Stage 2</DemoBadge>}
      />

      <div className="grid gap-6 [&>*]:min-w-0">
        <div className="flex items-center justify-between gap-4 border bg-card p-4">
          <div>
            <Label htmlFor="aa-on" className="text-sm font-medium">Allow agents to read my results</Label>
            <p className="text-xs text-muted-foreground">Agents never see your CV, coach chats or answers. Every call is logged.</p>
          </div>
          <Switch id="aa-on" checked={settings.agentAccess} onCheckedChange={(v) => { setSettings({ agentAccess: v }); if (v) setRevoked(false); }} />
        </div>

        <section aria-labelledby="aa-tools">
          <h2 id="aa-tools" className="mb-2 font-heading font-semibold">Tools agents can call (read-only)</h2>
          <ul className="divide-y border bg-card">
            {TOOLS.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-4 p-3">
                <div className="min-w-0">
                  <code className="text-sm font-medium">{t.id}</code>
                  <p className="text-xs text-muted-foreground">{t.returns}</p>
                </div>
                <Switch aria-label={`Allow ${t.id}`} checked={enabled[t.id]} disabled={!settings.agentAccess} onCheckedChange={(v) => setEnabled((e) => ({ ...e, [t.id]: v }))} />
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="aa-conn">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 id="aa-conn" className="font-heading font-semibold">Connect an agent</h2>
            <Button variant="outline" size="sm" onClick={copy}>{copied ? "Copied" : "Copy config"}</Button>
          </div>
          <pre className="overflow-x-auto border bg-muted/40 p-3 text-xs" tabIndex={0}>{CONFIG}</pre>
          <p className="mt-1 text-xs text-muted-foreground">Placeholder URL and token. The real server arrives in Stage 2.</p>
        </section>

        <section aria-labelledby="aa-log">
          <h2 id="aa-log" className="mb-2 font-heading font-semibold">Access log <DemoBadge>Sample rows</DemoBadge></h2>
          <div className="overflow-x-auto border bg-card">
            <Table>
              <TableHeader><TableRow><TableHead>When</TableHead><TableHead>Agent</TableHead><TableHead>Tool</TableHead><TableHead>Result</TableHead></TableRow></TableHeader>
              <TableBody>
                {LOG.map((r, i) => (
                  <TableRow key={i}><TableCell>{r.time}</TableCell><TableCell>{r.agent}</TableCell><TableCell><code>{r.tool}</code></TableCell><TableCell>{r.result}</TableCell></TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </section>

        <div className="flex flex-wrap items-center gap-3">
          <Button variant="destructive" onClick={revokeAll}>Revoke all access</Button>
          <div aria-live="polite" aria-atomic="true">{revoked && <p className="text-sm">All agent access removed. Switch the setting on to allow it again.</p>}</div>
        </div>
      </div>
    </div>
  );
}
