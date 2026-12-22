"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";
import { PAGE_TITLE_ID, PageHeader } from "@/components/app/ui-bits";
import { RoleSearch } from "@/components/app/role-search";
import { focusSoon } from "@/lib/focus-soon";
import { cn } from "@/lib/utils";
import { useLearnerStore } from "@/store/client/learner-store";
import { useRole, useRoleSearch } from "@/store/queries";

export default function RolesPage() {
  const router = useRouter();
  const { targetRoleId } = useLearnerStore();
  const current = useRole(targetRoleId ?? "");
  const main = useRoleSearch(""); // with no text, the 5 main roles
  // Set when the test page sent the learner here, so we can say why.
  const fromTest = useSyncExternalStore(() => () => {}, () => new URLSearchParams(window.location.search).get("from") === "test", () => false);
  const cards = [...(current.data ? [current.data] : []), ...(main.data ?? []).filter((r) => r.id !== targetRoleId)];

  return (
    <div>
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-primary">Step 1 · Know your level</p>
      <PageHeader title="Choose your target role" intro="Pick the job you want. We show the skills it needs, and which of them you already have." />
      <div aria-live="polite" aria-atomic="true">{fromTest && <p className="mb-4 border border-primary/40 bg-primary/5 p-3 text-sm">Before the test, choose the job you are aiming for. The test is built for that role.</p>}</div>
      {targetRoleId && current.data === null && <p role="alert" className="mb-4 border border-destructive/40 bg-destructive/5 p-3 text-sm">Choose your role again. The role you saved is no longer listed.</p>}
      <div className="mb-6 max-w-xl">
        <RoleSearch onSelect={(r) => router.push(`/roles/${r.id}`)} />
      </div>
      <h2 className="mb-3 font-heading text-lg font-semibold">{targetRoleId && current.data ? "Your target and popular roles" : "Popular roles"}</h2>
      {main.isError && <p role="alert" className="text-sm">We couldn&rsquo;t load roles. <button type="button" onClick={() => { main.refetch(); focusSoon(PAGE_TITLE_ID); }} className="text-primary underline underline-offset-2">Try again</button></p>}
      <div aria-live="polite" aria-atomic="true">{main.isLoading && <p className="text-sm text-muted-foreground">Loading roles…</p>}</div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {cards.map((r) => {
          const selected = r.id === targetRoleId;
          return (
            <li key={r.id}>
              <Link href={`/roles/${r.id}`} className={cn("flex h-full flex-col gap-2 border bg-card p-4 outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50", selected && "border-primary bg-primary/5 ring-1 ring-primary")}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-heading text-lg font-semibold">{r.title}</span>
                  {selected && <span className="bg-primary px-1.5 py-0.5 text-xs font-medium text-primary-foreground">Your target</span>}
                </div>
                <p className="line-clamp-3 text-sm text-muted-foreground">{r.description}</p>
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="mt-6 text-sm text-muted-foreground">Not sure? <Link href="/pivots" className="text-primary underline underline-offset-2">Explore roles near your skills</Link>.</p>
    </div>
  );
}
