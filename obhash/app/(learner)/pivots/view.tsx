"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/app/ui-bits";
import { Button } from "@/components/ui/button";
import { useLearnerStore } from "@/store/client/learner-store";
import { useRoleSkills, useRoles, useSkills } from "@/store/queries";

// TODO move to store/data: derive from useRoles() once a bulk role-skills query exists
const ROLE_IDS = ["junior-data-analyst", "digital-marketing-associate", "customer-support-specialist"];

interface Dist { roleId: string; shared: string[]; missing: string[] }

/** One hook call per role, reported up so the parent can rank */
function RoleDistance({ roleId, onResult }: { roleId: string; onResult: (d: Dist) => void }) {
  const roleSkills = useRoleSkills(roleId);
  const confirmed = useLearnerStore((s) => s.confirmedSkills);
  useEffect(() => {
    if (!roleSkills.data) return;
    const have = new Set(confirmed.map((s) => s.skillId));
    onResult({
      roleId,
      shared: roleSkills.data.filter((r) => have.has(r.skillId)).map((r) => r.skillId),
      missing: roleSkills.data.filter((r) => !have.has(r.skillId)).map((r) => r.skillId),
    });
  }, [roleSkills.data, confirmed, roleId, onResult]);
  return null;
}


export default function PivotsPage() {
  const router = useRouter();
  const roles = useRoles();
  const skills = useSkills();
  const { targetRoleId, setTargetRole } = useLearnerStore();
  const [dists, setDists] = useState<Record<string, Dist>>({});
  const onResult = useCallback((d: Dist) => setDists((prev) => ({ ...prev, [d.roleId]: d })), []);

  const names = useMemo(() => new Map((skills.data ?? []).map((s) => [s.id, s.name])), [skills.data]);
  const titles = useMemo(() => new Map((roles.data ?? []).map((r) => [r.id, r.title])), [roles.data]);
  const ranked = Object.values(dists).sort((a, b) => a.missing.length - b.missing.length).slice(0, 3);

  return (
    <div>
      {ROLE_IDS.map((id) => <RoleDistance key={id} roleId={id} onResult={onResult} />)}
      <PageHeader
        eyebrow="Explore roles"
        title="Roles closest to your skills"
        intro={`Ranked by how few skills you are missing. ${targetRoleId ? `Your current target is ${titles.get(targetRoleId) ?? targetRoleId}.` : "You have not picked a target yet."}`}
      />
      <ol className="grid gap-4 md:grid-cols-3">
        {ranked.map((d, i) => {
          const isTarget = d.roleId === targetRoleId;
          return (
            <li key={d.roleId} className="flex flex-col border bg-card p-4">
              <div className="text-xs uppercase tracking-wide text-muted-foreground">#{i + 1}{isTarget ? " · current target" : ""}</div>
              <h2 className="font-heading text-lg font-semibold">{titles.get(d.roleId) ?? d.roleId}</h2>
              <p className="text-sm text-muted-foreground">{d.missing.length} missing, {d.shared.length} shared</p>
              <h3 className="mt-3 text-xs font-medium uppercase tracking-wide">Shared</h3>
              <ul className="mt-1 flex flex-wrap gap-1.5">
                {d.shared.length ? d.shared.map((s) => <li key={s} className="bg-primary/10 px-2 py-0.5 text-xs text-primary">{names.get(s) ?? s}</li>) : <li className="text-xs text-muted-foreground">None yet</li>}
              </ul>
              <h3 className="mt-3 text-xs font-medium uppercase tracking-wide">Missing</h3>
              <ul className="mt-1 flex flex-wrap gap-1.5">
                {d.missing.length ? d.missing.map((s) => <li key={s} className="bg-muted px-2 py-0.5 text-xs">{names.get(s) ?? s}</li>) : <li className="text-xs text-muted-foreground">Nothing missing</li>}
              </ul>
              <Button
                className="mt-4 self-start"
                variant={isTarget ? "outline" : "default"}
                onClick={() => { setTargetRole(d.roleId); router.push("/assessment/check"); }}
              >
                {isTarget ? "Keep as target and take the assessment" : "Set as target"}
              </Button>
            </li>
          );
        })}
      </ol>
      {!ranked.length && <p className="text-sm text-muted-foreground">Calculating distances…</p>}
    </div>
  );
}
