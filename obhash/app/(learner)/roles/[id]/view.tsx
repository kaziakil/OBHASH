"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Check, ChevronLeft, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Bar, PageHeader, Stat } from "@/components/app/ui-bits";
import { cn } from "@/lib/utils";
import { useLearnerStore } from "@/store/client/learner-store";
import { useRole, useRoleSkills, useSkills } from "@/store/queries";

const rank = { core: 0, important: 1, useful: 2 } as const;

export default function RolePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { confirmedSkills, targetRoleId, setTargetRole } = useLearnerStore();
  const role = useRole(id);
  const roleSkills = useRoleSkills(id);
  const skills = useSkills();

  if (role.isLoading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (!role.data) {
    return (
      <div>
        <p className="mb-3">We could not find that role.</p>
        <Link href="/roles" className="text-primary underline underline-offset-2">Back to all roles</Link>
      </div>
    );
  }
  const r = role.data;
  const name = (sid: string) => skills.data?.find((s) => s.id === sid)?.name ?? sid;
  const mine = new Map(confirmedSkills.map((s) => [s.skillId, s]));
  const rows = [...(roleSkills.data ?? [])].sort((a, b) => rank[a.importance] - rank[b.importance] || b.demandFreq - a.demandFreq);
  const matched = rows.filter((x) => mine.has(x.skillId)).length;
  const isTarget = targetRoleId === r.id;

  return (
    <div>
      <Link href="/roles" className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ChevronLeft className="size-4" aria-hidden />All roles</Link>
      <PageHeader
        eyebrow={r.demand === "high" ? "High demand" : "Steady demand"}
        title={r.title}
        intro={r.summary}
        actions={<Button size="lg" className="h-11 px-5" onClick={() => { setTargetRole(r.id); router.push("/assessment/check"); }}>{isTarget ? "Continue with this role" : "Set as my target role"}</Button>}
      />
      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat label="Job posts analysed" value={r.jobPostsAnalysed} />
        <Stat label="Skills you have" value={`${matched} / ${rows.length}`} />
        <Stat label="Typical start time" value={`${r.typicalWeeksToReady[0]}–${r.typicalWeeksToReady[1]} weeks`} />
      </div>

      <h2 className="mb-3 font-heading text-lg font-semibold">Top {rows.length} skills employers ask for</h2>
      {roleSkills.isLoading && <p className="text-sm text-muted-foreground">Loading skills…</p>}
      <ul className="divide-y border bg-card">
        {rows.map((x) => {
          const has = mine.get(x.skillId);
          const pct = Math.round(x.demandFreq * 100);
          return (
            <li key={x.skillId} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 p-3 sm:grid-cols-[1.2fr_90px_1.5fr_110px]">
              <span className="font-medium">{name(x.skillId)}</span>
              <span className={cn("justify-self-end text-xs font-semibold sm:justify-self-start", x.importance === "core" ? "text-primary" : "text-muted-foreground")}>{x.importance[0].toUpperCase() + x.importance.slice(1)}</span>
              <div className="col-span-2 flex items-center gap-2 sm:col-span-1">
                <Bar value={pct} className="flex-1" />
                <span className="w-24 shrink-0 text-xs text-muted-foreground">{pct}% of posts</span>
              </div>
              <span className={cn("col-span-2 flex items-center gap-1 text-sm sm:col-span-1 sm:justify-self-end", has ? "text-primary" : "text-muted-foreground")}>
                {has ? <Check className="size-4" aria-hidden /> : <Minus className="size-4" aria-hidden />}
                {has ? (has.confidence === "check" ? "On your CV, check" : "On your CV") : "Missing"}
              </span>
            </li>
          );
        })}
      </ul>
      {r.onetSkills && r.onetSkills.length > 0 && (
        <section className="mt-6 border p-4">
          <h2 className="font-heading text-base font-semibold">What O*NET says about this job</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">O*NET occupation: {r.onetTitle} ({r.onetCode}). Broad work skills, rated 0 to 100 for importance.</p>
          <ul className="mt-3 space-y-2">
            {r.onetSkills.map((k) => (
              <li key={k.name} className="flex items-center gap-3 text-sm">
                <span className="w-44 shrink-0">{k.name}</span>
                <Bar value={k.importance} className="flex-1" />
                <span className="w-8 text-right text-xs text-muted-foreground">{k.importance}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted-foreground">Fetched from the O*NET Web Services public demo. Sample use only.</p>
        </section>
      )}
      <p className="mt-3 text-xs text-muted-foreground">
        Sources: {r.escoUri ? <a href={r.escoUri} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">ESCO occupation{r.escoLabel ? ` (${r.escoLabel})` : ""}</a> : "ESCO role profile"}
        {r.onetCode ? `, O*NET code ${r.onetCode}` : ", O*NET role profile"}, and {r.jobPostsAnalysed} job posts analysed, updated Dec 2026. Sample data.
      </p>
    </div>
  );
}
