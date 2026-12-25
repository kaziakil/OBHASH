import type { ReactNode } from "react";
import { yearsText } from "@/lib/cv/summary-check";
import { langOf } from "@/lib/utils";
import type { CvProfile, PortfolioItem } from "@/store/types";

export type Contact = { email: string; phone: string; place: string; link: string };
export type CvContent = {
  name: string;
  role: string | null;
  contact: Contact;
  summary: string;
  skills: { id: string; name: string; score?: number }[];
  jobs: CvProfile["experience"];
  education: CvProfile["education"];
  certifications: string[];
  languages: string[];
  projects: PortfolioItem[];
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="break-after-avoid text-xs font-semibold uppercase tracking-wide">{title}</h3>
      <div className="mt-1 grid gap-2 text-sm">{children}</div>
    </section>
  );
}

/** The CV itself: the only part of the page that is printed. Always black on white. A section with nothing in it is left out. */
export function CvPreview({ cv, columns }: { cv: CvContent; columns: boolean }) {
  const contact = [cv.contact.email, cv.contact.phone, cv.contact.place, cv.contact.link].map((c) => c.trim()).filter(Boolean);
  const side = (
    <>
      {cv.skills.length > 0 && (
        <Section title="Skills">
          <ul className={columns ? "grid gap-0.5" : "flex flex-wrap gap-x-4 gap-y-0.5"}>
            {cv.skills.map((s) => <li key={s.id}>{s.name}{s.score !== undefined && ` (OBHASH test: ${s.score})`}</li>)}
          </ul>
        </Section>
      )}
      {cv.certifications.length > 0 && <Section title="Certifications"><ul className="grid gap-0.5">{cv.certifications.map((c, i) => <li key={i} lang={langOf(c)}>{c}</li>)}</ul></Section>}
      {cv.languages.length > 0 && <Section title="Languages"><p lang={langOf(cv.languages.join())}>{cv.languages.join(", ")}</p></Section>}
    </>
  );
  const main = (
    <>
      {cv.jobs.length > 0 && (
        <Section title="Experience">
          {cv.jobs.map((j, i) => (
            <div key={i} className="break-inside-avoid">
              <p><span lang={langOf(j.title)} className="font-medium">{j.title}</span>{j.company && <span lang={langOf(j.company)}>, {j.company}</span>}</p>
              {(j.start || j.end) && <p className="text-xs">{yearsText(j.start, j.end)}</p>}
              {j.summary.trim() && <p lang={langOf(j.summary)} className="mt-0.5 whitespace-pre-line">{j.summary}</p>}
            </div>
          ))}
        </Section>
      )}
      {cv.projects.length > 0 && (
        <Section title="Projects">
          {cv.projects.map((p) => (
            <div key={p.id} className="break-inside-avoid">
              <p lang={langOf(p.title)} className="font-medium">{p.title}</p>
              {p.summary && <p lang={langOf(p.summary)} className="whitespace-pre-line">{p.summary}</p>}
              {p.url && <p className="break-all text-xs">{p.url}</p>}
            </div>
          ))}
        </Section>
      )}
      {cv.education.length > 0 && (
        <Section title="Education">
          {cv.education.map((e, i) => (
            <p key={i} className="break-inside-avoid"><span lang={langOf(e.degree || e.school)} className="font-medium">{e.degree || e.school}</span>{e.degree && e.school && <span lang={langOf(e.school)}>, {e.school}</span>}{e.year && ` (${e.year})`}</p>
          ))}
        </Section>
      )}
    </>
  );
  return (
    <div id="cv-preview" role="region" aria-label="CV preview" className="min-w-0 wrap-anywhere border bg-white p-6 text-black print:border-0 print:p-0">
      <h2 lang={langOf(cv.name)} className="font-heading text-2xl font-semibold">{cv.name.trim() || "Your name"}</h2>
      {cv.role && <p className="text-sm">Target role: {cv.role}</p>}
      {contact.length > 0 && <p lang={langOf(contact.join())} className="mt-1 text-sm">{contact.join(" | ")}</p>}
      <hr className="my-3 border-black/30" />
      <div className="grid gap-4">
        {cv.summary.trim() && <Section title="Summary"><p lang={langOf(cv.summary)} className="whitespace-pre-line">{cv.summary}</p></Section>}
        {columns
          ? <div className="grid gap-6 sm:grid-cols-[1fr_2fr] print:grid-cols-[1fr_2fr]"><div className="grid min-w-0 content-start gap-4">{side}</div><div className="grid min-w-0 content-start gap-4">{main}</div></div>
          : <>{side}{main}</>}
      </div>
    </div>
  );
}
