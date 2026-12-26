"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { adminSignOut, AdminSignedOut } from "@/store/api/admin";
import { useAdminMe } from "@/store/queries/admin";
import { queryKeys } from "@/store/queries/keys";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/learners", label: "Learners" },
  { href: "/admin/messages", label: "Messages" },
  { href: "/admin/log", label: "Log" },
];

const SIGN_IN = "/admin/sign-in";

/**
 * The admin area's frame. It asks the server who is signed in before it shows anything, so a stranger sees only
 * "Loading…" and is sent to sign-in. The sign-in page itself shows only its form.
 */
export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const client = useQueryClient();
  const onSignIn = pathname === SIGN_IN;
  const me = useAdminMe(!onSignIn);
  const [open, setOpen] = useState(false);
  const [signOutFailed, setSignOutFailed] = useState(false);

  useEffect(() => {
    if (!onSignIn && me.error instanceof AdminSignedOut) router.replace(SIGN_IN);
  }, [me.error, onSignIn, router]);

  // A signed-out answer to any later admin request (a list, a block, a message) ends the session the same way:
  // the cached admin answers are dropped, and the sign-in page opens. On the sign-in page nothing happens, so no loop.
  // "Who is signed in" is left to the effect above: dropping it here while the shell uses it asks again, without end.
  useEffect(() => {
    if (onSignIn) return;
    const leave = () => { client.removeQueries({ queryKey: ["admin"] }); router.replace(SIGN_IN); };
    const offQueries = client.getQueryCache().subscribe((event) => {
      if (event.type === "updated" && event.action.type === "error" && event.action.error instanceof AdminSignedOut && event.query.queryKey[0] === "admin" && event.query.queryKey[1] !== queryKeys.adminMe[1]) leave();
    });
    const offMutations = client.getMutationCache().subscribe((event) => {
      if (event.type === "updated" && event.action.type === "error" && event.action.error instanceof AdminSignedOut) leave();
    });
    return () => { offQueries(); offMutations(); };
  }, [client, onSignIn, router]);

  if (onSignIn) return <>{children}</>;

  if (me.isPending || me.error instanceof AdminSignedOut) {
    return <div role="status" className="flex min-h-screen items-center justify-center p-6 text-sm text-muted-foreground"><p>Loading…</p></div>;
  }
  if (me.error || !me.data) {
    return (
      <div role="alert" className="mx-auto flex min-h-screen max-w-md flex-col items-start justify-center gap-3 p-6">
        <p>We couldn&apos;t check your sign-in. Try again.</p>
        <Button variant="outline" onClick={() => void me.refetch()}>Try again</Button>
      </div>
    );
  }

  const signOut = async () => {
    setSignOutFailed(false);
    try {
      await adminSignOut();
    } catch {
      setSignOutFailed(true);
      return;
    }
    // Every admin answer leaves the cache, then the sign-in page opens
    client.removeQueries({ queryKey: ["admin"] });
    router.replace(SIGN_IN);
  };

  const nav = (
    <nav aria-label="Admin" onClick={(e) => { if ((e.target as HTMLElement).closest("a")) setOpen(false); }} className="flex flex-1 flex-col gap-1 overflow-y-auto p-3">
      <ul>
        {LINKS.map((it) => {
          const active = it.href === "/admin" ? pathname === "/admin" : pathname === it.href || pathname.startsWith(it.href + "/");
          return (
            <li key={it.href}>
              <Link href={it.href} aria-current={active ? "page" : undefined} className={cn("flex items-center px-2 py-1.5 text-sm hover:bg-muted", active && "bg-primary/10 font-medium text-primary")}>
                {it.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );

  const footer = (
    <div className="border-t p-3 text-sm">
      <div className="break-all text-muted-foreground">{me.data.email}</div>
      <button onClick={() => void signOut()} className="mt-2 text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground">Sign out</button>
      {signOutFailed && <p role="alert" className="mt-2 text-xs text-destructive">Sign out failed. Try again.</p>}
    </div>
  );

  return (
    <div className="flex min-h-screen">
      <aside aria-label="Sidebar" className="sticky top-0 hidden h-screen w-52 shrink-0 flex-col border-r bg-sidebar md:flex">
        <div className="flex h-14 items-center border-b px-4 font-heading font-semibold">Admin</div>
        {nav}
        {footer}
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-background px-4 md:hidden">
          <span className="font-heading font-semibold">Admin</span>
          <button aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)} className="p-2"><Menu className="size-5" /></button>
        </header>
        <Dialog.Root open={open} onOpenChange={setOpen}>
          <Dialog.Portal>
            <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/40 md:hidden" />
            <Dialog.Popup className="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col bg-sidebar outline-none md:hidden">
              <div className="flex h-14 items-center justify-between border-b px-4">
                <Dialog.Title className="font-heading font-semibold">Menu</Dialog.Title>
                <button aria-label="Close menu" onClick={() => setOpen(false)} className="p-2"><X className="size-5" /></button>
              </div>
              {nav}
              {footer}
            </Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>
        <main id="main" className="mx-auto w-full max-w-5xl flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
