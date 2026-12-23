"use client";

import Link from "next/link";
import { useState } from "react";
import { DemoBadge, PageHeader } from "@/components/app/ui-bits";
import { useMySkills } from "@/components/next-v1/use-my-skills";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { useLearnerStore } from "@/store/client/learner-store";
import { usePathProgress, usePortfolio, useRole } from "@/store/queries";

export default function CvBuilderPage() {
  const { profile, targetRoleId, confirmedSkills } = useLearnerStore();
  const role = useRole(targetRoleId ?? "");
  const portfolio = usePortfolio();
  const lessons = usePathProgress(targetRoleId ?? "");
  const mine = useMySkills();

  const roleTitle = role.data?.title ?? "your target role";
  const skillIds = Array.from(new Set([...confirmedSkills.map((s) => s.skillId), ...Array.from(mine.have)]));
  const verifiedNames = skillIds.filter(mine.verified).map(mine.name);
  const defaultSummary = `Aspiring ${roleTitle}${verifiedNames.length ? ` with verified skills in ${verifiedNames.slice(0, 3).join(", ")}` : ""}. Learning with practice tasks and AI-free assessments.`;

  const [name, setName] = useState(profile?.name ?? "");
  const [summary, setSummary] = useState<string | null>(null);
  const [template, setTemplate] = useState("plain");
  const [picked, setPicked] = useState<string[] | null>(null);

  const text = summary ?? defaultSummary;
  const items = (portfolio.data ?? []).filter((p) => (picked ?? (portfolio.data ?? []).map((x) => x.id)).includes(p.id));
  const education = profile?.education;

  // Only what the data shows: verified skills and finished lessons.
  function rewrite() {
    const modulesDone = lessons.done.length;
    const parts = [`${roleTitle} candidate`];
    if (verifiedNames.length) parts.push(`with verified skills in ${verifiedNames.slice(0, 3).join(", ")}`);
    const claims: string[] = [];
    if (modulesDone) claims.push(`completed ${modulesDone} ${modulesDone === 1 ? "lesson" : "lessons"}`);
    setSummary(`${parts.join(" ")}.${claims.length ? ` Has ${claims.join(" and ")}.` : ""}`);
  }
  function toggle(id: string) {
    const cur = picked ?? (portfolio.data ?? []).map((p) => p.id);
    setPicked(cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]);
  }

  const skillsBlock = (
    <section>
      <h3 className="text-xs font-semibold uppercase tracking-wide">Skills</h3>
      <p className="mt-1 text-sm">
        {skillIds.length ? skillIds.map((id) => (mine.verified(id) ? `${mine.name(id)} (verified ${mine.scores[id]})` : mine.name(id))).join(" · ") : "Add skills on the CV page."}
      </p>
    </section>
  );
  const projectsBlock = (
    <section>
      <h3 className="text-xs font-semibold uppercase tracking-wide">Projects</h3>
      <ul className="mt-1 grid gap-1 text-sm">
        {items.map((p) => <li key={p.id}><span className="font-medium">{p.title}</span>{p.summary && `: ${p.summary}`}</li>)}
        {items.length === 0 && <li className="text-muted-foreground">No projects selected.</li>}
      </ul>
    </section>
  );

  return (
    <div className="w-full">
      {/* Print only the preview: hide everything else on the page */}
      <style>{`@media print{body *{visibility:hidden}#cv-preview,#cv-preview *{visibility:visible}#cv-preview{position:absolute;left:0;top:0;width:100%}}`}</style>
      <div className="print:hidden">
        <PageHeader
          eyebrow="Built from your verified skills"
          title="CV builder"
          intro="Only skills you confirmed or scored 60 or more on appear as verified."
          actions={<Button onClick={() => window.print()}>Download PDF</Button>}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <form className="grid content-start gap-5 print:hidden" onSubmit={(e) => e.preventDefault()}>
          <div className="grid gap-1.5">
            <Label htmlFor="cv-name">Name</Label>
            <Input id="cv-name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="grid gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="cv-sum">Summary</Label>
              <span className="flex items-center gap-2">
                <DemoBadge>Demo, scripted</DemoBadge>
                <Button type="button" variant="outline" size="sm" onClick={rewrite}>Rewrite summary</Button>
              </span>
            </div>
            <Textarea id="cv-sum" rows={4} value={text} onChange={(e) => setSummary(e.target.value)} />
            <p className="text-xs text-muted-foreground">Every rewrite is a suggestion. Nothing is claimed that your scores or portfolio do not show.</p>
          </div>
          <fieldset className="grid gap-2">
            <legend className="mb-1 text-sm font-medium">Skills</legend>
            {skillIds.length === 0 && <p className="text-sm text-muted-foreground">No skills yet. Add your CV first.</p>}
            <ul className="flex flex-wrap gap-1.5">
              {skillIds.map((id) => (
                <li key={id} className="border px-2 py-0.5 text-xs">{mine.name(id)}{mine.verified(id) && <span className="ml-1 font-medium text-primary">verified</span>}</li>
              ))}
            </ul>
          </fieldset>
          <fieldset className="grid gap-2">
            <legend className="mb-1 text-sm font-medium">Portfolio items to include</legend>
            {portfolio.data?.length === 0 && <p className="text-sm text-muted-foreground">No work samples yet. <Link href="/portfolio" className="text-primary underline">Add one to your portfolio</Link></p>}
            {(portfolio.data ?? []).map((p) => (
              <label key={p.id} className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="size-4 accent-primary" checked={items.some((i) => i.id === p.id)} onChange={() => toggle(p.id)} />
                {p.title}
              </label>
            ))}
          </fieldset>
          <fieldset>
            <legend className="mb-1 text-sm font-medium">Template</legend>
            <RadioGroup value={template} onValueChange={(v) => setTemplate(String(v))} className="grid-cols-2">
              {[["plain", "Plain, ATS-friendly"], ["two", "Two column"]].map(([v, l]) => (
                <label key={v} className="flex items-center gap-2 border p-2 text-sm">
                  <RadioGroupItem value={v} /> {l}
                </label>
              ))}
            </RadioGroup>
          </fieldset>
        </form>

        <div>
          <div id="cv-preview" role="region" aria-label="CV preview" className="border bg-white p-6 text-black print:border-0 print:p-0">
            <h2 className="font-heading text-2xl font-semibold">{name || "Your name"}</h2>
            <p className="text-sm">{roleTitle}</p>
            <hr className="my-3 border-black/30" />
            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wide">Summary</h3>
              <p className="mt-1 text-sm">{text}</p>
            </section>
            <div className={template === "two" ? "mt-4 grid gap-4 sm:grid-cols-[1fr_2fr]" : "mt-4 grid gap-4"}>
              {skillsBlock}
              <div className="grid gap-4">
                {projectsBlock}
                {education && (
                  <section>
                    <h3 className="text-xs font-semibold uppercase tracking-wide">Education</h3>
                    <p className="mt-1 text-sm">{education}</p>
                  </section>
                )}
              </div>
            </div>
          </div>
          <p className="mt-2 text-xs text-muted-foreground print:hidden">Live preview. Plain text, standard headings and no images, so applicant tracking systems can read it.</p>
        </div>
      </div>
    </div>
  );
}
