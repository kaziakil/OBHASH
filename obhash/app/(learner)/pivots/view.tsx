"use client";

import Link from "next/link";
import { useMemo } from "react";
import { PAGE_TITLE_ID, PageHeader } from "@/components/app/ui-bits";
import { focusSoon } from "@/lib/focus-soon";
import { useMySkills } from "@/components/next-v1/use-my-skills";
import { Button, buttonVariants } from "@/components/ui/button";
import { useLearnerStore } from "@/store/client/learner-store";
import { useNearRoles, useRole, useRoleSkills } from "@/store/queries";
import type { Role } from "@/store/types";
import { RESULTS_STAY, useSwitchRole } from "../roles/use-switch-role";

const HasResults = () => <p className="text-sm font-medium text-primary">You have results here</p>;

/** The way back to a role the learner has results for, also when it is not one of the closest */
function ResultRole({ id, onSet }: { id: string; onSet: (role: Role) => void }) {
  const { data: role, isError, refetch } = useRole(id);
  if (role === null) return null; // no longer listed
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 border bg-card p-4">
      <div>
        {role ? <h3 className="font-heading text-lg font-semibold">{role.title}</h3> : isError ? (
          <p role="alert" className="text-sm">We couldn&rsquo;t load this role. <button type="button" onClick={() => { void refetch(); focusSoon(PAGE_TITLE_ID); }} className="text-primary underline underline-offset-2">Try again</button></p>
        ) : <p className="text-sm text-muted-foreground">Loading…</p>}
        <HasResults />
      </div>
      {role && (
        <div className="flex flex-wrap gap-2">
          <Button aria-label={`Switch back to ${role.title}`} onClick={() => onSet(role)}>Switch back</Button>
          <Link href={`/roles/${role.id}`} aria-label={`See this role: ${role.title}`} className={buttonVariants({ variant: "outline" })}>See this role</Link>
        </div>
      )}
    </li>
  );
}

function RoleCard({ role, rank, isTarget, onSet }: { role: Role; rank: number; isTarget: boolean; onSet: (role: Role) => void }) {
  const { haveAnyRole: have, resultRoles, name } = useMySkills();
  const roleSkills = useRoleSkills(role.id);
  const rows = roleSkills.data ?? [];
  const shared = rows.filter((r) => have.has(r.skillId));
  const missing = rows.filter((r) => !have.has(r.skillId));
  const label = (r: (typeof rows)[number]) => r.label || name(r.skillId);

  return (
    <li className="flex flex-col border bg-card p-4">
      <div className="text-xs uppercase tracking-wide text-muted-foreground">#{rank}{isTarget ? " · current target" : ""}</div>
      <h2 className="font-heading text-lg font-semibold">{role.title}</h2>
      {resultRoles.includes(role.id) && <HasResults />}
      {roleSkills.isPending ? <p className="text-sm text-muted-foreground">Loading skills…</p> : !roleSkills.data ? (
        <p role="alert" className="text-sm">We couldn&rsquo;t load the skills. <button type="button" onClick={() => { void roleSkills.refetch(); focusSoon(PAGE_TITLE_ID); }} className="text-primary underline underline-offset-2">Try again</button></p>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">{missing.length} missing, {shared.length} shared</p>
          <h3 className="mt-3 text-xs font-medium uppercase tracking-wide">Shared</h3>
          <ul className="mt-1 flex flex-wrap gap-1.5">
            {shared.length ? shared.map((r) => <li key={r.skillId} className="bg-primary/10 px-2 py-0.5 text-xs text-primary">{label(r)}</li>) : <li className="text-xs text-muted-foreground">None yet</li>}
          </ul>
          <h3 className="mt-3 text-xs font-medium uppercase tracking-wide">Missing</h3>
          <ul className="mt-1 flex flex-wrap gap-1.5">
            {missing.length ? missing.map((r) => <li key={r.skillId} className="bg-muted px-2 py-0.5 text-xs">{label(r)}</li>) : <li className="text-xs text-muted-foreground">Nothing missing</li>}
          </ul>
        </>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant={isTarget ? "outline" : "default"} onClick={() => onSet(role)}>
          {isTarget ? "Keep as target" : "Set as target"}
        </Button>
        <Link href={`/roles/${role.id}`} className={buttonVariants({ variant: "outline" })}>See this role</Link>
      </div>
    </li>
  );
}

export default function PivotsPage() {
  const targetRoleId = useLearnerStore((s) => s.targetRoleId);
  const { haveAnyRole: have, resultRoles } = useMySkills();
  const { switchTo, dialog } = useSwitchRole();
  const target = useRole(targetRoleId ?? "");
  const skillIds = useMemo(() => [...have], [have]);
  const near = useNearRoles(skillIds);
  // The list below already shows some of them, marked in the same way.
  const others = near.isLoading ? [] : resultRoles.filter((id) => id !== targetRoleId && !near.data?.some((r) => r.id === id));

  return (
    <div>
      <PageHeader
        eyebrow="Explore roles"
        title="Roles closest to your skills"
        intro={`Ranked by how much of each role's skills you already have. ${targetRoleId ? `Your current target is ${target.data?.title ?? "loading"}.` : "You have not picked a target yet."}${resultRoles.length ? ` ${RESULTS_STAY}` : ""}`}
      />
      {dialog}
      {others.length > 0 && (
        <section className="mb-6" aria-labelledby="back">
          <h2 id="back" className="mb-3 font-heading text-lg font-semibold">Go back to a role you were tested for</h2>
          <ul className="grid gap-3">{others.map((id) => <ResultRole key={id} id={id} onSet={switchTo} />)}</ul>
        </section>
      )}
      {!skillIds.length ? (
        <p className="text-sm">Add your skills first, and we will find the roles closest to them. <Link href="/cv" className="text-primary underline underline-offset-2">Add your CV</Link></p>
      ) : near.isError ? (
        <p role="alert" className="text-sm">We couldn&rsquo;t load roles. <button type="button" onClick={() => { void near.refetch(); focusSoon(PAGE_TITLE_ID); }} className="text-primary underline underline-offset-2">Try again</button></p>
      ) : near.isLoading ? (
        <div role="status"><p className="text-sm text-muted-foreground">Finding roles…</p></div>
      ) : near.data?.length ? (
        <ol className="grid gap-4 md:grid-cols-3">
          {near.data.map((r, i) => <RoleCard key={r.id} role={r} rank={i + 1} isTarget={r.id === targetRoleId} onSet={switchTo} />)}
        </ol>
      ) : (
        <p className="text-sm text-muted-foreground">None of your skills match a role yet. <Link href="/roles" className="text-primary underline underline-offset-2">Search all roles</Link></p>
      )}
    </div>
  );
}
