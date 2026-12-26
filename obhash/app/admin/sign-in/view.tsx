"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { PAGE_TITLE_ID } from "@/components/app/ui-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { adminSignIn } from "@/store/api/admin";

export default function SignInView() {
  const router = useRouter();
  const client = useQueryClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const emailId = useId(), passwordId = useId();

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setError("");
    try {
      await adminSignIn(email.trim(), password);
      client.removeQueries({ queryKey: ["admin"] }); // nothing from an earlier sign-in is shown
      router.replace("/admin");
    } catch (err) {
      setPassword(""); // the email stays, so only the password is typed again
      setError((err as Error).message || "Something went wrong. Try again.");
      setBusy(false);
    }
  }

  return (
    <main id="main" className="mx-auto flex min-h-screen w-full max-w-sm flex-col justify-center p-6">
      <h1 id={PAGE_TITLE_ID} tabIndex={-1} className="font-heading mb-6 text-2xl font-semibold outline-none">Sign in to the admin panel</h1>
      <form onSubmit={submit} className="grid gap-4">
        <div className="grid gap-1.5">
          <Label htmlFor={emailId}>Email</Label>
          <Input id={emailId} type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor={passwordId}>Password</Label>
          <Input id={passwordId} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</Button>
      </form>
    </main>
  );
}
