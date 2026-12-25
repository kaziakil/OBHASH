"use client";

import Link from "next/link";
import { type ReactNode, useState } from "react";
import { PAGE_TITLE_ID, PageHeader } from "@/components/app/ui-bits";
import { focusSoon } from "@/lib/focus-soon";
import { useMySkills } from "@/components/next-v1/use-my-skills";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { type CvFacts, hasFacts, MAX_PROJECTS, openingLine, SHOWN_SCORE, tickedOf, wholeWords } from "@/lib/cv/summary-check";
import { useLearnerStore } from "@/store/client/learner-store";
import { usePortfolio, useRole, useSkills } from "@/store/queries";
import { type Contact, type CvContent, CvPreview } from "./cv-preview";
import { changeCvDraft, cvKeys, useCvDraft } from "./draft";
import { SummaryField } from "./summary-field";

const link = "text-primary underline underline-offset-2";
const contactFields: { key: keyof Contact; label: string; type: string; autoComplete: string }[] = [
  { key: "email", label: "Email", type: "email", autoComplete: "email" },
  { key: "phone", label: "Phone", type: "tel", autoComplete: "tel" },
  { key: "place", label: "City or area", type: "text", autoComplete: "address-level2" },
  { key: "link", label: "Link, such as LinkedIn", type: "url", autoComplete: "url" },
];

const looksLikeEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@.]+$/.test(s.trim());

/** A group of entries to tick. The ids of unticked ones are in `off`. `more` comes below a ticked entry. */
function Ticks({ title, items, off, toggle, more, children }: {
  title: string; items: { id: string; label: string }[]; off: Set<string>; toggle: (id: string) => void; more?: (index: number, label: string) => ReactNode; children?: ReactNode;
}) {
  if (!items.length && !children) return null;
  return (
    <fieldset className="grid min-w-0 gap-1">
      <legend className="mb-1 text-sm font-medium">{title}</legend>
      {items.map((i, n) => (
        <div key={i.id} className="min-w-0">
          <label className="flex min-w-0 items-start gap-2 py-0.5 text-sm">
            <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-primary" checked={!off.has(i.id)} onChange={() => toggle(i.id)} />
            <span className="min-w-0 break-words">{i.label}</span>
          </label>
          {!off.has(i.id) && more?.(n, i.label)}
        </div>
      ))}
      {children}
    </fieldset>
  );
}

export default function CvBuilderPage() {
  const { profile, targetRoleId, cvProfile } = useLearnerStore();
  const role = useRole(targetRoleId ?? "");
  const portfolio = usePortfolio();
  const skillList = useSkills();
  const mine = useMySkills();

  const [name, setName] = useState(profile?.name ?? "");
  const [contact, setContact] = useState<Contact>({ email: "", phone: "", place: "", link: "" });
  // Checked when they leave the field, so nothing complains while they type. It never stops the print.
  const [leftEmail, setLeftEmail] = useState(false);
  // Kept for this tab, unlike the name and contact details above.
  const { summary: typed, jobTexts, template, off: offIds } = useCvDraft();
  // Everything is the learner's own, so it is in until they untick it.
  const off = new Set(offIds);
  const toggle = (id: string) => changeCvDraft((was) => ({ off: was.off.includes(id) ? was.off.filter((x) => x !== id) : [...was.off, id] }));

  const loading = skillList.isPending || portfolio.isPending || (!!targetRoleId && role.isPending);
  const skills = Array.from(mine.have, (id) => ({ id, name: mine.name(id), ...((mine.scores[id] ?? 0) >= SHOWN_SCORE && { score: mine.scores[id] }) }));
  const savedJobs = cvProfile?.experience ?? [];
  // From the saved job, so correcting its text here does not change its key.
  const keys = cvKeys(cvProfile);
  const jobKeys = keys.job;
  const jobs = savedJobs.map((j, i) => ({ ...j, summary: jobTexts[jobKeys[i]] ?? wholeWords(j.summary) }));
  const degrees = cvProfile?.education ?? [];
  const certifications = cvProfile?.certifications ?? [];
  const languages = cvProfile?.languages ?? [];
  const items = portfolio.data ?? [];
  const projects = items.filter((p) => !off.has(p.id));
  type Kind = keyof typeof keys;
  /** Places of the ticked entries in the saved list */
  const tickedAt = (kind: Kind) => keys[kind].flatMap((k, i) => (off.has(k) ? [] : [i]));
  const ticked = <T,>(kind: Kind, list: T[]) => tickedOf(list, tickedAt(kind));
  const ticks = <T,>(kind: Kind, list: T[], label: (item: T) => string) => list.map((x, i) => ({ id: keys[kind][i], label: label(x) }));

  // Stands in when the CV has no degrees. Ticked like everything else.
  const level = degrees.length ? "" : profile?.education ?? "";
  const levelOn = !off.has("level");

  const facts: CvFacts = {
    role: role.data?.title ?? null, skills,
    jobs: ticked("job", jobs).map((j) => ({ title: j.title, years: "" })),
    education: degrees.length ? ticked("edu", degrees).map((d) => d.degree).filter(Boolean) : level && levelOn ? [level] : [],
    projects,
  };
  const summary = typed ?? (loading ? "" : openingLine(facts));
  const cv: CvContent = {
    name, contact, summary, projects, skills,
    role: facts.role,
    jobs: ticked("job", jobs),
    education: degrees.length ? ticked("edu", degrees) : level && levelOn ? [{ degree: level, school: "", year: "" }] : [],
    certifications: ticked("cert", certifications),
    languages: ticked("lang", languages),
  };

  function print() {
    if (loading) return;
    // Browsers name the PDF after the page title, and an employer sees that name.
    const title = document.title;
    window.addEventListener("afterprint", () => { document.title = title; }, { once: true });
    document.title = `${name.trim()} CV`.trim();
    window.print();
  }

  return (
    <div className="w-full">
      {/* Print only the preview: hide everything else on the page */}
      <style>{`@media print{@page{margin:16mm}aside,header{display:none!important}body *{visibility:hidden}#cv-preview,#cv-preview *{visibility:visible}#cv-preview{position:absolute;left:0;top:0;width:100%}}`}</style>
      <div className="print:hidden">
        <PageHeader
          eyebrow="From your profile"
          title="CV builder"
          intro="A CV from your own jobs, education, skills and projects. Untick what you want to leave out, then print it or save it as a PDF."
          actions={<Button aria-disabled={loading} onClick={print}>Print or save as PDF</Button>}
        />
        <p role="status" className="text-sm text-muted-foreground not-empty:mb-4">{loading ? "Loading your details…" : ""}</p>
        {!cvProfile && (
          <section aria-labelledby="cv-start" className="mb-6 border border-dashed bg-card p-4">
            <h2 id="cv-start" className="font-heading font-semibold">Have a CV already?</h2>
            <p className="mt-1 max-w-prose text-sm text-muted-foreground">Add it, and we fill in your jobs, education, certifications and languages here. No CV yet? You can still use your skills and projects.</p>
            <Link href="/cv" className={buttonVariants({ variant: "outline", className: "mt-3" })}>Add my CV</Link>
          </section>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <form className="grid min-w-0 content-start gap-6 print:hidden" onSubmit={(e) => e.preventDefault()}>
          <fieldset className="grid gap-3">
            <legend className="mb-2 text-sm font-medium">Name and contact details</legend>
            <div className="grid gap-1.5">
              <Label htmlFor="cv-name">Name</Label>
              <Input id="cv-name" autoComplete="name" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {contactFields.map((f) => (
                <div key={f.key} className="grid gap-1.5">
                  <Label htmlFor={`cv-${f.key}`}>{f.label}</Label>
                  <Input id={`cv-${f.key}`} type={f.type} autoComplete={f.autoComplete} maxLength={200} aria-describedby={f.key === "email" ? "cv-email-tip cv-contact-note" : "cv-contact-note"} value={contact[f.key]}
                    onChange={(e) => setContact({ ...contact, [f.key]: e.target.value })} onBlur={f.key === "email" ? () => setLeftEmail(true) : undefined} />
                  {f.key === "email" && <p id="cv-email-tip" role="status" className="text-xs empty:hidden">{leftEmail && contact.email.trim() && !looksLikeEmail(contact.email) ? "This does not look like a full email address. Check it before you print." : ""}</p>}
                </div>
              ))}
            </div>
            <p id="cv-contact-note" className="text-xs text-muted-foreground">Contact details are optional. We do not save what you type in these boxes or send it to AI. It is gone when you reload or close this page.</p>
          </fieldset>

          <SummaryField value={summary} onChange={(text) => changeCvDraft(() => ({ summary: text }))} projectIds={projects.slice(0, MAX_PROJECTS).map((p) => p.id)} jobs={tickedAt("job")} education={tickedAt("edu")} level={levelOn} canRewrite={!loading && hasFacts(facts)} />

          <fieldset className="grid min-w-0 gap-2">
            <legend className="mb-1 text-sm font-medium">Skills</legend>
            {skills.length > 0 && !skillList.isPending && (
              <ul className="flex flex-wrap gap-1.5">
                {skills.map((s) => <li key={s.id} className="border px-2 py-0.5 text-xs">{s.name}{s.score !== undefined && <span className="ml-1 font-medium text-primary">OBHASH test: {s.score}</span>}</li>)}
              </ul>
            )}
            <p className="text-xs text-muted-foreground">
              {skills.length ? `Skills you confirmed, or scored ${SHOWN_SCORE} or more on in an OBHASH test. Lower scores are not shown. ` : "No skills yet. "}
              <Link href="/cv" className={link}>{skills.length ? "Change my skills" : "Add your skills"}</Link>
            </p>
          </fieldset>

          <Ticks title="Experience" items={ticks("job", jobs, (j) => [j.title, j.company].filter(Boolean).join(", "))} off={off} toggle={toggle}
            more={(i, label) => (
              <div className="mb-2 ml-6 grid min-w-0 gap-1">
                <Label htmlFor={`cv-job-${i}`} className="text-xs text-muted-foreground">What you did<span className="sr-only"> as {label}</span></Label>
                <Textarea id={`cv-job-${i}`} rows={2} maxLength={2000} value={jobs[i].summary} onChange={(e) => { const text = e.target.value; changeCvDraft((was) => ({ jobTexts: { ...was.jobTexts, [jobKeys[i]]: text } })); }} aria-describedby="cv-jobs-tip" />
              </div>
            )}>
            {jobs.length > 0 && <p id="cv-jobs-tip" className="text-xs text-muted-foreground">You can correct these texts for this CV. We do not save your changes to your account or send them to AI. They stay in this browser tab until you close it, sign out or delete your data.</p>}
          </Ticks>
          <Ticks title="Projects" items={items.map((p) => ({ id: p.id, label: p.title }))} off={off} toggle={toggle}>
            {portfolio.data?.length === 0 && <p className="text-sm text-muted-foreground">No work samples yet. <Link href="/portfolio" className={link}>Add one to your portfolio</Link></p>}
            {portfolio.isError && !portfolio.data && (
              <div role="alert" className="grid justify-items-start gap-2 text-sm">
                <p>{portfolio.error.message}</p>
                <Button type="button" size="sm" variant="outline" aria-disabled={portfolio.isFetching} onClick={() => { void portfolio.refetch(); focusSoon(PAGE_TITLE_ID); }}>{portfolio.isFetching ? "Trying again…" : "Try again"}</Button>
              </div>
            )}
          </Ticks>
          <Ticks title="Education" items={level ? [{ id: "level", label: level }] : ticks("edu", degrees, (e) => [e.degree, e.school].filter(Boolean).join(", "))} off={off} toggle={toggle}>
            {level && <p className="text-xs text-muted-foreground">From your profile. <Link href="/profile" className={link}>Change my education level</Link></p>}
          </Ticks>
          <Ticks title="Certifications" items={ticks("cert", certifications, (c) => c)} off={off} toggle={toggle} />
          <Ticks title="Languages" items={ticks("lang", languages, (l) => l)} off={off} toggle={toggle} />
          {cvProfile && <p className="text-xs text-muted-foreground">Jobs, education, certifications and languages come from the CV we read. Is an entry wrong? <Link href="/profile" className={link}>Remove it on your profile</Link> or <Link href="/cv" className={link}>add a newer CV</Link>.</p>}

          <fieldset>
            <legend className="mb-1 text-sm font-medium">Template</legend>
            <RadioGroup value={template} onValueChange={(v) => changeCvDraft(() => ({ template: String(v) }))} aria-label="Template" className="grid-cols-2">
              {[["plain", "One column"], ["two", "Two columns"]].map(([v, l]) => (
                <label key={v} className="flex items-center gap-2 border p-2 text-sm">
                  <RadioGroupItem value={v} /> {l}
                </label>
              ))}
            </RadioGroup>
            <p className="mt-1.5 text-xs text-muted-foreground">Many employers read CVs with software first. One column is the safer choice for that.</p>
          </fieldset>
        </form>

        <div className="min-w-0">
          <CvPreview cv={cv} columns={template === "two"} />
          <p className="mt-2 text-xs text-muted-foreground print:hidden">This is how your CV will print: plain text, standard headings and no images.</p>
        </div>
      </div>
    </div>
  );
}
