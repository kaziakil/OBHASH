"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { PERMISSION_IDS, PERMISSIONS, type Permission } from "@/lib/agent/shared";
import { authClient } from "@/lib/auth/client";
import { allowAgentApp } from "@/store/api";

type Asking = { clientId: string; name: string; returnsTo: string; onThisComputer: boolean; email: string };
const ENDED = "This request has ended. Go back to your AI app and connect again.";

/** Second step: the learner sees who is asking and as whom they are signed in, and chooses what the app may read. */
export default function ConsentPage() {
  const [app, setApp] = useState<Asking | null>(null);
  const [chosen, setChosen] = useState<Permission[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let left = false;
    void (async () => {
      const params = new URLSearchParams(window.location.search);
      const clientId = params.get("client_id"), back = params.get("redirect_uri");
      try {
        const [session, client] = await Promise.all([authClient.getSession(), authClient.oauth2.publicClient({ query: { client_id: clientId ?? "" } })]);
        if (left) return;
        if (!clientId || !back || !URL.canParse(back) || !session.data?.user || !client.data) { setError(ENDED); return; }
        const { host, hostname } = new URL(back);
        setApp({ clientId, name: client.data.client_name || "Unnamed app", returnsTo: host, onThisComputer: /^(localhost|127\.0\.0\.1|\[::1\])$/.test(hostname), email: session.data.user.email });
      } catch {
        if (!left) setError(ENDED);
      }
    })();
    return () => { left = true; };
  }, []);

  async function answer(accept: boolean) {
    if (!app || busy) return;
    setBusy(true);
    setError(null);
    try {
      // Ours first: without a saved connection the app can sign in but read nothing.
      if (accept) await allowAgentApp({ clientId: app.clientId, appName: app.name, permissions: chosen });
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
      return;
    }
    try {
      const { error: ended } = await authClient.oauth2.consent({ accept });
      if (!ended) return; // the browser is on its way back to the app
    } catch { /* shown below */ }
    setError(ENDED);
    setBusy(false);
  }

  if (!app) return error
    ? <><h1 className="font-heading text-xl font-semibold">We can&apos;t connect this app</h1><p role="alert" className="mt-2 text-sm">{error}</p></>
    : <p role="status" className="text-sm text-muted-foreground">Loading…</p>;

  return (
    <>
      <h1 className="font-heading text-xl font-semibold [overflow-wrap:anywhere]">Let “{app.name}” read your OBHASH results?</h1>
      <dl className="mt-3 space-y-1 text-sm [overflow-wrap:anywhere]">
        <div><dt className="inline text-muted-foreground">Goes back to: </dt><dd className="inline font-medium">{app.returnsTo}</dd></div>
        <div><dt className="inline text-muted-foreground">Your account: </dt><dd className="inline font-medium">{app.email}</dd></div>
      </dl>
      <p className="mt-3 border-l-2 border-primary pl-3 text-sm">
        The app chose its own name, and we have not checked it. Go on only if you just started this yourself{app.onThisComputer ? " in a program on this computer" : ` and know ${app.returnsTo}`}.
      </p>
      <fieldset className="mt-4 space-y-3">
        <legend className="mb-2 text-sm font-medium">What may it read?</legend>
        {PERMISSION_IDS.map((id) => (
          <div key={id} className="flex items-start gap-3">
            <Checkbox id={`may-${id}`} className="mt-0.5" checked={chosen.includes(id)} onCheckedChange={(on) => setChosen((c) => (on ? [...c, id] : c.filter((x) => x !== id)))} aria-describedby={`about-${id}`} />
            <div><label htmlFor={`may-${id}`} className="text-sm font-medium">{PERMISSIONS[id].label}</label><p id={`about-${id}`} className="text-xs text-muted-foreground">{PERMISSIONS[id].detail}</p></div>
          </div>
        ))}
      </fieldset>
      <p className="mt-4 text-xs text-muted-foreground">
        It can&apos;t change anything, and it never gets your CV, answers or chats from us. The company behind the app may keep what it reads, and we can&apos;t delete it there. You can remove the app at any time on the <Link href="/agent-access" target="_blank" className="underline underline-offset-2">Agent access</Link> page.
      </p>
      <div className="mt-5 flex gap-3">
        <Button className="aria-disabled:opacity-50" onClick={() => chosen.length && answer(true)} aria-disabled={busy || !chosen.length}>Allow</Button>
        <Button variant="outline" className="aria-disabled:opacity-50" onClick={() => answer(false)} aria-disabled={busy}>Don&apos;t allow</Button>
      </div>
      {!chosen.length && <p className="mt-2 text-xs text-muted-foreground">Tick at least one thing to allow the app.</p>}
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error} New to OBHASH? <Link href="/onboarding" className="underline underline-offset-2">Set up your account</Link> first, then connect the app again.</p>}
    </>
  );
}
