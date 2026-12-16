"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/app/ui-bits";
import { cn } from "@/lib/utils";
import { useLearnerStore } from "@/store/client/learner-store";
import { useRoles } from "@/store/queries";

export default function RolesPage() {
  const { targetRoleId } = useLearnerStore();
  const roles = useRoles();
  const [q, setQ] = useState("");
  // Set when the test page sent the learner here, so we can say why.
  const fromTest = useSyncExternalStore(() => () => {}, () => new URLSearchParams(window.location.search).get("from") === "test", () => false);
  const list = (roles.data ?? []).filter((r) => `${r.title} ${r.summary}`.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <div>
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-primary">Step 1 · Know your level</p>
      <PageHeader title="Choose your target role" intro="Pick the job you want. We rank its skills by how often employers ask for them." />
      {fromTest && <p role="status" className="mb-4 border border-primary/40 bg-primary/5 p-3 text-sm">Before the test, choose the job you are aiming for. The test is built for that role.</p>}
      <div className="relative mb-4 max-w-md">
        <Label htmlFor="role-search" className="sr-only">Search roles</Label>
        <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" aria-hidden />
        <Input id="role-search" className="pl-8" placeholder={`Search ${roles.data?.length ?? ""} roles`} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {roles.isLoading && <p className="text-sm text-muted-foreground">Loading roles…</p>}
      <ul className="grid gap-3 sm:grid-cols-2">
        {list.map((r) => {
          const selected = r.id === targetRoleId;
          return (
            <li key={r.id}>
              <Link href={`/roles/${r.id}`} className={cn("flex h-full flex-col gap-2 border bg-card p-4 outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50", selected && "border-primary bg-primary/5 ring-1 ring-primary")}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-heading text-lg font-semibold">{r.title}</span>
                  {selected && <span className="bg-primary px-1.5 py-0.5 text-xs font-medium text-primary-foreground">Your target</span>}
                </div>
                <p className="text-sm text-muted-foreground">{r.summary}</p>
                <div className="mt-auto flex flex-wrap gap-x-3 gap-y-1 pt-1 text-xs">
                  <span className={cn("px-1.5 py-0.5 font-semibold", r.demand === "high" ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground")}>{r.demand === "high" ? "High demand" : "Steady demand"}</span>
                  <span className="text-muted-foreground">{r.jobPostsAnalysed} job posts analysed</span>
                  <span className="text-muted-foreground">Ready in {r.typicalWeeksToReady[0]}–{r.typicalWeeksToReady[1]} weeks</span>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
      {!roles.isLoading && list.length === 0 && <p className="text-sm text-muted-foreground">No roles match &ldquo;{q}&rdquo;.</p>}
      <p className="mt-6 text-sm text-muted-foreground">Not sure? <Link href="/pivots" className="text-primary underline underline-offset-2">Explore roles near your skills</Link>.</p>
    </div>
  );
}
