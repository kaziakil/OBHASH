"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Check, ChevronLeft, Minus, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { OnetCredit } from "@/components/app/onet-credit";
import { ChooseCloseRole } from "@/components/app/test-being-prepared";
import { focusMain } from "@/components/app/compose";
import { PageHeader, Stat } from "@/components/app/ui-bits";
import { useMySkills } from "@/components/next-v1/use-my-skills";
import { applySkillOrder, moveSkill } from "@/lib/roles/order";
import { OTHER_ROLE_ID } from "@/lib/roles/shared";
import { focusSoon } from "@/lib/focus-soon";
import { cn } from "@/lib/utils";
import { useLearnerStore } from "@/store/client/learner-store";
import { useRole, useSkills } from "@/store/queries";
import { RESULTS_STAY, useSwitchRole } from "../use-switch-role";

export default function RolePage() {
  const { id } = useParams<{ id: string }>();
  const { switchTo, dialog } = useSwitchRole();
  const { proven, resultRoles } = useMySkills();
  const { confirmedSkills, setConfirmedSkills, targetRoleId, skillOrder, setSkillOrder } = useLearnerStore();
  const role = useRole(id);
  const skills = useSkills();
  // After a move the list re-renders; this puts the keyboard focus back on the button that was used.
  const [focus, setFocus] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  useEffect(() => {
    if (focus) document.getElementById(focus)?.focus();
  }, [focus, skillOrder]);

  if (id === OTHER_ROLE_ID) return <ChooseCloseRole />;
  if (role.isLoading) return <div role="status"><p className="text-sm text-muted-foreground">Loading…</p></div>;
  if (role.isError) {
    return (
      <>
      <PageHeader title="Role" />
      <p role="alert" className="text-sm">
        We couldn&rsquo;t load this role. <button type="button" onClick={() => { void role.refetch(); focusMain(); }} className="text-primary underline underline-offset-2">Try again</button>
      </p>
      </>
    );
  }
  if (!role.data) {
    return (
      <div>
        <PageHeader title="Role not found" />
        <p className="mb-3">We could not find that role.</p>
        <Link href="/roles" className="text-primary underline underline-offset-2">Back to all roles</Link>
      </div>
    );
  }
  const r = role.data;
  const isTarget = targetRoleId === r.id;
  const own = isTarget ? skillOrder[r.id] : undefined;
  const rows = applySkillOrder(r.skills, own); // only the target role can be reordered
  const reordered = rows.some((x, i) => x.skillId !== r.skills[i]?.skillId);
  const name = (sid: string, label: string) => label || skills.data?.find((s) => s.id === sid)?.name || sid;
  const mine = new Map(confirmedSkills.map((s) => [s.skillId, s]));
  const matched = rows.filter((x) => mine.has(x.skillId) || proven[x.skillId] !== undefined).length;

  // Saves to the same skill list the CV page uses, so every role page and the test see it.
  function toggleHave(skillId: string, label: string) {
    if (mine.has(skillId)) {
      setConfirmedSkills(confirmedSkills.filter((s) => s.skillId !== skillId));
      setAnnounce(`${label} removed from your skills`);
    } else {
      setConfirmedSkills([...confirmedSkills, { skillId, confidence: "high", evidence: "Added by you" }]);
      setAnnounce(`${label} added to your skills`);
    }
    focusSoon(`have-${skillId}`); // the two buttons take each other's place
  }

  function move(skillId: string, label: string, by: -1 | 1) {
    const ids = rows.map((x) => x.skillId);
    const next = moveSkill(ids, skillId, by);
    // Back to the default order counts as "no own order", so the saved profile stays small.
    setSkillOrder(r.id, next.every((x, i) => x === r.skills[i]?.skillId) ? null : next);
    setFocus(`move-${skillId}-${by < 0 ? "up" : "down"}`);
    setAnnounce(`${label} moved to position ${next.indexOf(skillId) + 1} of ${next.length}`);
  }

  return (
    <div>
      <Link href="/roles" className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ChevronLeft className="size-4" aria-hidden />All roles</Link>
      <PageHeader
        eyebrow={r.hasTest ? "Test available" : "Your test is being prepared"}
        title={r.title}
        intro={r.description}
        actions={
          <Button size="lg" className="h-11 px-5" onClick={() => switchTo(r)} disabled={isTarget && !r.hasTest}>
            {isTarget ? (r.hasTest ? "Continue with this role" : "This is your target role") : "Set as my target role"}
          </Button>
        }
      />
      {dialog}
      {!isTarget && resultRoles.length > 0 && (
        <p className="mb-6 border border-primary/40 bg-primary/5 p-4 text-sm">{resultRoles.includes(r.id) && <><strong>You have results here.</strong> They come back when you set this as your target role. </>}{RESULTS_STAY}</p>
      )}
      {r.hasTest && !r.hasPath && (
        <p className="mb-6 border border-primary/40 bg-primary/5 p-4 text-sm"><strong>This role has a test and a mock interview, but no lessons.</strong> A wrong lesson on most of its skills could hurt someone, so AI does not write them. You would learn those from a qualified teacher or on a course.</p>
      )}
      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Stat label="Skills you have" value={`${matched} / ${rows.length}`} />
        <Stat label="Daily tasks" value={r.tasks?.length ?? 0} />
      </div>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id="skills-h" tabIndex={-1} className="font-heading text-lg font-semibold outline-none">The {rows.length} skills this role needs</h2>
        {isTarget && reordered && <Button variant="outline" size="sm" onClick={() => { setSkillOrder(r.id, null); setAnnounce("Skill order reset to the default"); setFocus(null); focusSoon("skills-h"); }}>Reset to default order</Button>}
      </div>
      <p className="mb-3 text-xs text-muted-foreground">
        Core, important and useful follow the order O*NET lists the skills for this job. It is our own grouping, not employer demand.
        {isTarget ? " Move skills to choose which gaps you work on first. This never changes your score." : " Set this as your target role to put the skills in your own order."}
      </p>
      <div aria-live="polite" aria-atomic="true" className="sr-only"><p>{announce}</p></div>
      <ul className="divide-y border bg-card">
        {rows.map((x, i) => {
          const has = mine.get(x.skillId);
          // Proven in a test for any role, but not on the skill list. Only that list counts for the readiness score, so it can still be added.
          const tested = has ? undefined : proven[x.skillId];
          const ok = !!has || tested !== undefined;
          const label = name(x.skillId, x.label);
          return (
            <li key={x.skillId} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 p-3 sm:grid-cols-[1.4fr_100px_220px_auto]">
              <span className="font-medium"><span className="mr-2 text-xs text-muted-foreground">{i + 1}</span>{label}</span>
              <span className={cn("justify-self-end text-xs font-semibold sm:justify-self-start", x.importance === "core" ? "text-primary" : "text-muted-foreground")}>{x.importance[0].toUpperCase() + x.importance.slice(1)}</span>
              <span className={cn("col-span-2 flex items-center gap-1 text-sm sm:col-span-1", ok ? "text-primary" : "text-muted-foreground")}>
                {ok ? <Check className="size-4 shrink-0" aria-hidden /> : <Minus className="size-4" aria-hidden />}
                {has ? (has.evidence === "Added by you" ? "Added by you" : has.confidence === "check" ? "On your CV, check" : "On your CV") : tested !== undefined ? `Scored ${tested}% in a test` : "Missing"}
                {!has && <Button id={`have-${x.skillId}`} variant="outline" size="sm" className="ml-2 h-7" aria-label={`I have this: ${label}`} onClick={() => toggleHave(x.skillId, label)}><Plus aria-hidden />I have this</Button>}
                {has?.evidence === "Added by you" && <Button id={`have-${x.skillId}`} variant="ghost" size="icon" className="ml-1 size-7" aria-label={`Remove ${label} from your skills`} onClick={() => toggleHave(x.skillId, label)}><X aria-hidden /></Button>}
              </span>
              {isTarget && (
                <span className="col-span-2 flex gap-1 sm:col-span-1 sm:justify-self-end">
                  <Button id={`move-${x.skillId}-up`} variant="outline" size="icon" aria-label={`Move ${label} up`} disabled={i === 0} focusableWhenDisabled onClick={() => move(x.skillId, label, -1)}><ArrowUp aria-hidden /></Button>
                  <Button id={`move-${x.skillId}-down`} variant="outline" size="icon" aria-label={`Move ${label} down`} disabled={i === rows.length - 1} focusableWhenDisabled onClick={() => move(x.skillId, label, 1)}><ArrowDown aria-hidden /></Button>
                </span>
              )}
            </li>
          );
        })}
      </ul>

      {r.tasks && r.tasks.length > 0 && (
        <section className="mt-6 border p-4">
          <h2 className="font-heading text-base font-semibold">What people in this job do</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm">
            {r.tasks.map((t) => <li key={t}>{t}</li>)}
          </ul>
        </section>
      )}
      <p className="mt-3 text-xs text-muted-foreground">{r.onetCode ? `O*NET code ${r.onetCode}. ` : ""}Updated Dec 2026.</p>
      <OnetCredit />
    </div>
  );
}
