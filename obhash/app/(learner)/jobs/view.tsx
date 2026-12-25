"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ExternalLink } from "lucide-react";
import { itemMotion, motion, Presence } from "@/components/app/motion";
import { PAGE_TITLE_ID, PageHeader } from "@/components/app/ui-bits";
import { focusSoon } from "@/lib/focus-soon";
import { SkillChip } from "@/components/next-v1/skill-chip";
import { useMySkills } from "@/components/next-v1/use-my-skills";
import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useLearnerStore } from "@/store/client/learner-store";
import { useJobs, useRole } from "@/store/queries";

const PAGE = 20;
/** Skills an advert must share with the target role to count as close to it */
const CLOSE = 2;
const WORLDWIDE = "Worldwide";
/** "LATAM, Canada, USA" names three places */
const placesOf = (location: string) => location.split(",").map((p) => p.trim()).filter(Boolean);
const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export default function JobsPage() {
  const jobs = useJobs();
  const mine = useMySkills();
  const role = useRole(useLearnerStore((s) => s.targetRoleId) ?? "").data;
  const [location, setLocation] = useState("all");
  const [onlyRole, setOnlyRole] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [shown, setShown] = useState(PAGE);

  // Jobs close to the target role first, then the best match, then more skills shared with the role, then the newest
  const ranked = useMemo(() => {
    const roleSkills = new Set(role?.skills.map((s) => s.skillId));
    return (jobs.data ?? []).map((job) => {
      const matched = job.skills.filter((s) => mine.have.has(s));
      const shared = job.skills.filter((s) => roleSkills.has(s)).length;
      return {
        job, matched, shared, close: shared >= CLOSE, missing: job.skills.filter((s) => !mine.have.has(s)),
        pct: job.skills.length ? Math.round((matched.length / job.skills.length) * 100) : 0,
      };
    }).sort((a, b) => Number(b.close) - Number(a.close) || b.pct - a.pct || b.shared - a.shared || b.job.postedAt.localeCompare(a.job.postedAt));
  }, [jobs.data, mine.have, role]);

  const locations = useMemo(() => [...new Set((jobs.data ?? []).flatMap((j) => placesOf(j.location)))].filter((l) => l !== WORLDWIDE).sort((a, b) => a.localeCompare(b)), [jobs.data]);
  // A place also shows the jobs that are open to people everywhere
  const inPlace = (l: string) => location === "all" || placesOf(l).some((p) => p === location || p === WORLDWIDE);
  const list = ranked.filter((r) => inPlace(r.job.location) && (!onlyRole || !role || r.close));
  const names = (ids: string[]) => ids.map(mine.name).join(", ");

  return (
    <div className="w-full">
      <PageHeader eyebrow="Jobs" title="Jobs that fit you" intro={`Real adverts from other sites. ${role ? "Jobs close to your target role come first, then the best match." : "The best match comes first."} The match compares your skills with the skills we found in each advert.`} />

      {jobs.isSuccess && ranked.length > 0 && (
        <>
          <p className="mb-4 border bg-muted/40 p-3 text-sm">
            A skill counts when it is on your saved list or you scored 60 or more on it in a test. We do not check employers, so read the advert with care.{" "}
            {mine.have.size === 0
              ? <Link href="/cv" className="text-primary underline underline-offset-4">Add your skills to see matches</Link>
              : !mine.hasAssessment && <Link href="/assessment/check" className="text-primary underline underline-offset-4">Take the first test to add tested skills</Link>}
          </p>
          <div className="mb-4 flex flex-wrap items-end gap-x-5 gap-y-3">
            <div className="grid min-w-0 gap-1.5">
              <Label htmlFor="jb-loc">Location</Label>
              <select id="jb-loc" value={location} onChange={(e) => { setLocation(e.target.value); setShown(PAGE); }} className="h-9 w-full min-w-0 max-w-72 border border-input bg-background px-2 text-sm">
                <option value="all">Any location</option>
                <option value={WORLDWIDE}>Worldwide only</option>
                {locations.map((l) => <option key={l}>{l}</option>)}
              </select>
              {location !== "all" && location !== WORLDWIDE && <p className="text-xs text-muted-foreground">Includes worldwide jobs</p>}
            </div>
            {role && (
              <label className="flex min-h-9 items-center gap-2 text-sm">
                <input type="checkbox" checked={onlyRole} onChange={(e) => { setOnlyRole(e.target.checked); setShown(PAGE); }} className="size-4 shrink-0 accent-primary" />
                Only jobs that share {CLOSE} or more skills with {role.title}
              </label>
            )}
          </div>
        </>
      )}

      <p role="status" className="mb-3 text-sm text-muted-foreground">
        {jobs.isLoading ? "Loading jobs…" : jobs.isSuccess ? `${list.length || "No"} ${list.length === 1 ? "job" : "jobs"}` : ""}
      </p>
      {jobs.isError && (
        <p role="alert" className="text-sm">We couldn&rsquo;t load jobs. <button type="button" onClick={() => { void jobs.refetch(); focusSoon(PAGE_TITLE_ID); }} className="text-primary underline underline-offset-2">Try again</button></p>
      )}
      {jobs.isSuccess && list.length === 0 && (
        <div className="border bg-card p-4 text-sm">
          <h2 className="font-heading font-semibold">No matching jobs right now</h2>
          {ranked.length > 0 ? (
            <>
              <p className="mt-1 text-muted-foreground">No advert fits these filters. There are few adverts for some roles.</p>
              <Button variant="outline" size="sm" className="mt-3" onClick={() => { setLocation("all"); setOnlyRole(false); focusSoon("jb-loc"); }}>Show all jobs</Button>
            </>
          ) : (
            <p className="mt-1 text-muted-foreground">We look for new adverts once a day. Until then, <Link href="/path" className="text-primary underline underline-offset-4">continue your learning path</Link>.</p>
          )}
        </div>
      )}

      <ul className="grid grid-cols-[minmax(0,1fr)] gap-3">
        <Presence>
        {list.slice(0, shown).map(({ job, matched, missing, pct, shared, close }, i) => (
          <motion.li key={job.id} {...itemMotion} className="border bg-card p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 id={`job-${i}`} tabIndex={-1} className="font-heading font-semibold wrap-anywhere outline-none">{job.title}</h2>
                <p className="text-sm text-muted-foreground wrap-anywhere">{job.company} · {job.location} · posted <time dateTime={job.postedAt}>{day(job.postedAt)}</time></p>
              </div>
              <div className="shrink-0 text-right">
                <div className="font-heading text-2xl font-semibold">{pct}%</div>
                <div className="text-xs text-muted-foreground">match</div>
              </div>
            </div>
            <p className="mt-2 text-sm">You have {matched.length} of {job.skills.length} skills we found in the advert.{role && close && ` It shares ${shared} skills with ${role.title}.`}</p>
            {matched.length > 0 && <Skills label="You have" ids={matched} tone="have" name={mine.name} />}
            {missing.length > 0 && <Skills label="Missing" ids={missing} tone="missing" name={mine.name} />}
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
              <a href={job.url} target="_blank" rel="noopener" className={buttonVariants({ size: "sm" })}>
                View the advert<span className="sr-only">: {job.title}, on {job.source}, opens in a new tab</span><ExternalLink aria-hidden />
              </a>
              <span className="text-sm text-muted-foreground">Source: {job.source}</span>
              <Button variant="link" size="sm" className="px-0" aria-expanded={open === job.id} onClick={() => setOpen(open === job.id ? null : job.id)}>
                Why this match<span className="sr-only">: {job.title}</span>
              </Button>
            </div>
            {open === job.id && (
              <p className="mt-2 border-l-2 border-primary pl-3 text-sm text-muted-foreground">
                We found {job.skills.length} skills in this advert. You have {matched.length}{matched.length ? ` (${names(matched)})` : ""}, which gives {pct}%.
                {missing.length ? ` To close the gap: ${names(missing)}.` : " You have all of them."} The advert may ask for more, so read it before you apply.
              </p>
            )}
          </motion.li>
        ))}
        </Presence>
      </ul>
      {list.length > shown && <Button variant="outline" className="mt-4" onClick={() => { setShown(shown + PAGE); focusSoon(`job-${shown}`); }}>Show more jobs</Button>}
    </div>
  );
}

function Skills({ label, ids, tone, name }: { label: string; ids: string[]; tone: "have" | "missing"; name: (id: string) => string }) {
  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5" role="group" aria-label={label}>
      <span className="text-xs text-muted-foreground" aria-hidden>{label}</span>
      {ids.map((s) => <SkillChip key={s} tone={tone}>{name(s)}</SkillChip>)}
    </div>
  );
}
