"use client";

import { itemMotion, motion, Presence } from "@/components/app/motion";
import Link from "next/link";
import { useMemo, useState } from "react";
import { DemoBadge, PageHeader } from "@/components/app/ui-bits";
import { SkillChip } from "@/components/next-v1/skill-chip";
import { useMySkills } from "@/components/next-v1/use-my-skills";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useJobs } from "@/store/queries";

interface Msg { from: "you" | "bot"; text: string }

export default function JobsPage() {
  const jobs = useJobs();
  const mine = useMySkills();
  const [location, setLocation] = useState("all");
  const [sort, setSort] = useState("match");
  const [open, setOpen] = useState<string | null>(null);
  const [chatJob, setChatJob] = useState("");
  const [question, setQuestion] = useState("");
  const [chat, setChat] = useState<Msg[]>([]);

  const ranked = useMemo(() => {
    const rows = (jobs.data ?? []).map((j) => {
      const matched = j.skills.filter((s) => mine.have.has(s));
      const missing = j.skills.filter((s) => !mine.have.has(s));
      return { job: j, matched, missing, pct: j.skills.length ? Math.round((matched.length / j.skills.length) * 100) : 0 };
    });
    const filtered = rows.filter((r) => location === "all" || r.job.location === location);
    return filtered.sort((a, b) => (sort === "match" ? b.pct - a.pct : a.job.company.localeCompare(b.job.company)));
  }, [jobs.data, mine.have, location, sort]);

  const locations = Array.from(new Set((jobs.data ?? []).map((j) => j.location)));
  const askJobId = chatJob || ranked[0]?.job.id || "";

  function ask(e: React.FormEvent) {
    e.preventDefault();
    const q = question.trim();
    const row = ranked.find((r) => r.job.id === askJobId);
    if (!q || !row) return;
    const names = (ids: string[]) => ids.map(mine.name).join(", ");
    let text: string;
    if (/before|apply|prepare|do/i.test(q)) {
      text = row.missing.length
        ? `You match on ${row.matched.length ? names(row.matched) : "none of the listed skills yet"}. The post also lists ${names(row.missing)}. Work on those in your learning path first, then re-assess.`
        : `You cover every skill in this post. Update your CV and add a portfolio piece that shows ${names(row.matched.slice(0, 2))}.`;
    } else if (/match|why|fit/i.test(q)) {
      text = `${row.pct}% of this job's skills are skills you have or scored 60 or more on. Missing: ${row.missing.length ? names(row.missing) : "nothing"}.`;
    } else {
      text = `I can answer about the skills this job asks for (${names(row.job.skills)}) and how you compare. Try asking what to do before applying.`;
    }
    setChat((c) => [...c, { from: "you", text: q }, { from: "bot", text }]);
    setQuestion("");
  }

  return (
    <div className="w-full">
      <PageHeader eyebrow="Jobs" title="Jobs that fit you" intro="Ranked by how many of a job's skills you have or scored 60 or more on." />

      <p className="mb-4 border bg-muted/40 p-3 text-sm">
        Your matches improve after your verified uplift: every skill you prove in the re-assessment is counted.
        {!mine.hasAssessment && " Take the baseline assessment to add tested scores."}{" "}
        <Link href="/uplift" className="text-primary underline underline-offset-4">See uplift</Link>
      </p>

      <div className="mb-4 flex flex-wrap items-end gap-3">
        <div className="grid gap-1.5">
          <Label htmlFor="jb-loc">Location</Label>
          <select id="jb-loc" value={location} onChange={(e) => setLocation(e.target.value)} className="h-9 w-full min-w-0 border border-input bg-background px-2 text-sm">
            <option value="all">Any location</option>
            {locations.map((l) => <option key={l}>{l}</option>)}
          </select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="jb-sort">Sort by</Label>
          <select id="jb-sort" value={sort} onChange={(e) => setSort(e.target.value)} className="h-9 w-full min-w-0 border border-input bg-background px-2 text-sm">
            <option value="match">Best match</option>
            <option value="company">Company name</option>
          </select>
        </div>
        <DemoBadge>Sample listings</DemoBadge>
      </div>

      <div aria-live="polite" aria-atomic="true">{jobs.isLoading && <p className="text-sm text-muted-foreground">Loading jobs</p>}</div>
      <ul className="grid gap-3">
        <Presence>
        {ranked.map(({ job, matched, missing, pct }) => (
          <motion.li key={job.id} {...itemMotion} className="border bg-card p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-heading font-semibold">{job.title}</h2>
                <p className="text-sm text-muted-foreground">{job.company} · {job.location} · posted {job.posted}</p>
              </div>
              <div className="shrink-0 text-right">
                <div className="font-heading text-2xl font-semibold">{pct}%</div>
                <div className="text-xs text-muted-foreground">match</div>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Skills you have">
              {matched.map((s) => <SkillChip key={s} tone="have">{mine.name(s)}</SkillChip>)}
            </div>
            {missing.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1.5" role="group" aria-label="Skills to close">
                {missing.map((s) => <SkillChip key={s} tone="missing">{mine.name(s)}</SkillChip>)}
              </div>
            )}
            <Button variant="link" size="sm" className="mt-2 px-0" aria-expanded={open === job.id} onClick={() => setOpen(open === job.id ? null : job.id)}>
              Why this match
            </Button>
            {open === job.id && (
              <p className="border-l-2 border-primary pl-3 text-sm text-muted-foreground">
                This job lists {job.skills.length} skills. You have {matched.length}
                {matched.length ? ` (${matched.map(mine.name).join(", ")})` : ""}, which gives {pct}%.
                {missing.length ? ` To close the gap: ${missing.map(mine.name).join(", ")}.` : " Nothing is missing."}
              </p>
            )}
          </motion.li>
        ))}
        </Presence>
        {!jobs.isLoading && ranked.length === 0 && <li className="text-sm text-muted-foreground">No jobs for this filter.</li>}
      </ul>

      <section className="mt-6 border bg-card p-4" aria-label="Ask about a job">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-heading font-semibold">Ask about this job</h2>
          <DemoBadge>Demo, scripted answers</DemoBadge>
        </div>
        <div className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-1.5">
          <Label htmlFor="jb-ask-job">Job</Label>
          <select id="jb-ask-job" value={askJobId} onChange={(e) => setChatJob(e.target.value)} className="h-9 w-full min-w-0 border border-input bg-background px-2 text-sm">
            {ranked.map((r) => <option key={r.job.id} value={r.job.id}>{r.job.title}, {r.job.company}</option>)}
          </select>
        </div>
        <div className="mt-3 grid gap-2 text-sm" aria-live="polite">
          {chat.map((m, i) => (
            <p key={i} className={m.from === "you" ? "font-medium" : "text-muted-foreground"}>
              <span className="text-xs uppercase tracking-wide">{m.from === "you" ? "You: " : "OBHASH: "}</span>{m.text}
            </p>
          ))}
        </div>
        <form onSubmit={ask} className="mt-3 flex gap-2">
          <Input aria-label="Your question" value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="What should I do before applying?" />
          <Button type="submit" disabled={!question.trim()}>Ask</Button>
        </form>
      </section>
    </div>
  );
}
