"use client";

import { useRef, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { claimTab } from "@/lib/assistant/tab-data";
import { authClient } from "@/lib/auth/client";
import { personFileName } from "@/lib/file-name";
import { deleteSavedProfile, setAccountClosed } from "@/lib/profile/sync";
import { dropThisDevice } from "@/lib/reminders/device";
import { cn } from "@/lib/utils";
import { useLearnerStore } from "@/store/client/learner-store";

// The controls over the learner's own data. Used in Settings and on the closed-account page.

/** Clears what this browser keeps outside the learner store, then does a full load, so the next person starts fresh. */
const goHome = () => {
  localStorage.removeItem("obhash-reminders"); // left by an older version
  claimTab(null); // assistant chat and onboarding answers
  sessionStorage.removeItem("obhash-cv-draft"); // CV builder edits
  window.location.assign("/");
};

/** What a plain sign-out keeps: the counts and flags of an open test, which the learner can come back to, and the sign-in package's message to other tabs.
 *  Call only after the server has deleted the data or closed the account. */
function clearLeftovers() {
  try {
    for (const key of Object.keys(sessionStorage)) if (/^obhash-test-(integrity|flags)-/.test(key)) sessionStorage.removeItem(key); // set in store/queries/test-session.ts
    localStorage.removeItem("better-auth.message");
  } catch { /* storage is blocked, so nothing was kept */ }
}

/** Ends the session, clears this browser's copy and goes to the home page. `closed`: the account has just been closed. */
export async function leaveAccount(closed = false) {
  await dropThisDevice(); // the next person here must not get these reminders
  await authClient.signOut().catch(() => {}); // a session left behind only leads back to the closed-account page
  if (closed) clearLeftovers(); // after signing out, which writes the message
  useLearnerStore.getState().signOut();
  goHome();
}

/** Downloads one file with the account's saved data and what only this browser holds, plus a link to the CV file. */
export function ExportData({ label }: { label: string }) {
  const cvFile = useLearnerStore((s) => s.cvFile);
  const [state, setState] = useState<"" | "busy" | "failed">("");

  const download = async () => {
    if (state === "busy") return;
    setState("busy");
    const res = await fetch("/api/account/export", { cache: "no-store" }).catch(() => null);
    const account = res?.ok ? await res.json().catch(() => null) : null;
    if (!account) return setState("failed");
    const browser = Object.fromEntries(Object.entries(useLearnerStore.getState()).filter(([, v]) => typeof v !== "function"));
    const url = URL.createObjectURL(new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), account, browser }, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    const now = new Date(); // the date where the person is, not in UTC
    const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
    a.download = personFileName(account.signIn?.name, `OBHASH-data-${day}`, "json");
    a.click();
    URL.revokeObjectURL(url);
    setState("");
  };

  return (
    <>
      <Button variant="outline" aria-disabled={state === "busy"} className="aria-disabled:opacity-50" onClick={download}>{state === "busy" ? "Collecting your data…" : label}</Button>
      {cvFile && <a href={`/api/cv/file?p=${encodeURIComponent(cvFile.pathname)}`} className={cn(buttonVariants({ variant: "outline" }))}>Download my CV file</a>}
      {state === "failed" && <p role="alert" className="order-last w-full text-sm text-destructive">We couldn&apos;t collect your data, so nothing was downloaded. Try again.</p>}
    </>
  );
}

/** A button that asks first, then runs the work. The dialog stays open with an error when the work fails. */
function AskFirst({ button, variant, title, text, action, busyText, error, work }: {
  button: string; variant: "outline" | "destructive"; title: string; text: string; action: string; busyText: string; error: string;
  /** Resolves to false when it failed. After success it leaves the page. */
  work: () => Promise<boolean>;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const sent = useRef(false); // state updates too late to stop a second click in the same tick

  const run = async () => {
    if (sent.current) return;
    sent.current = true;
    setBusy(true);
    setFailed(false);
    if (await work()) return;
    sent.current = false;
    setBusy(false);
    setFailed(true);
  };

  return (
    <>
      <Button variant={variant} onClick={() => { if (!busy) setFailed(false); setOpen(true); }}>{button}</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{text}</DialogDescription>
          </DialogHeader>
          {failed && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="destructive" aria-disabled={busy} className="aria-disabled:opacity-50" onClick={run}>{busy ? busyText : action}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function DeleteData() {
  return (
    <AskFirst
      button="Delete my CV and data" variant="destructive" title="Delete your CV and data?" action="Delete everything" busyText="Deleting…"
      text="This removes your profile, CV, skills, answers, scores, progress, work samples, reminders and settings from your account and this browser. It also erases your saved assistant chats, which can take a day or more. It cannot be undone. Your sign-in name, email and photo, and messages you sent us, are not removed."
      error="We couldn't delete everything. Some of your files may already be gone. Try again."
      // The account copy goes first: if only the browser were cleared, the data would come back at the next visit.
      work={async () => {
        if (!(await deleteSavedProfile())) return false;
        await dropThisDevice();
        useLearnerStore.getState().reset();
        clearLeftovers();
        goHome();
        return true;
      }}
    />
  );
}

export function CloseAccount() {
  return (
    <AskFirst
      button="Close my account" variant="outline" title="Close your account?" action="Close my account" busyText="Closing…"
      text="We sign you out and stop using your saved data, but we still store it. Sign in again to reopen your account. Settings are cleared from this browser and cannot be brought back. To erase your saved data, use “Delete my CV and data” instead."
      error="We couldn't close your account. Try again."
      work={async () => {
        if (!(await setAccountClosed(true))) return false;
        await leaveAccount(true);
        return true;
      }}
    />
  );
}
