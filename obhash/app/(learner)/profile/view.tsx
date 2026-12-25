"use client";

import Link from "next/link";
import { useState } from "react";
import { Briefcase, Check, Download, FileText, GraduationCap, Minus, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PAGE_TITLE_ID, PageHeader } from "@/components/app/ui-bits";
import { fmtDate } from "@/components/uplift/bits";
import { wholeWords } from "@/lib/cv/summary-check";
import { deleteCvData } from "@/lib/profile/sync";
import { focusSoon } from "@/lib/focus-soon";
import { cn, langOf } from "@/lib/utils";
import { radioKeys } from "@/lib/radio-keys";
import { ConfirmDialog } from "@/components/app/confirm-dialog";
import { useMySkills } from "@/components/next-v1/use-my-skills";
import { matchSkill, matchSkills } from "@/lib/skills/match";
import { applySkillOrder } from "@/lib/roles/order";
import { useRole, useRoleSkills, useSkillIndex, useSkills } from "@/store/queries";
import { useLearnerStore } from "@/store/client/learner-store";
import type { CvProfile, LearnerProfile, Skill } from "@/store/types";

const statuses: { id: LearnerProfile["status"]; label: string }[] = [
  { id: "student", label: "Student" },
  { id: "graduate", label: "Fresh graduate" },
  { id: "working", label: "Working" },
  { id: "switching", label: "Changing careers" },
];
const hours = [2, 5, 8, 12];
const educations = ["Secondary school", "Higher secondary", "Diploma", "Bachelor's degree", "Master's degree"];
const selectCls = "h-9 w-full border border-input bg-background px-2.5 text-sm";

function Choice({ checked, onClick, children }: { checked: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" role="radio" aria-checked={checked} onClick={onClick}
      className={cn("min-h-11 rounded-[8px] border px-3 text-left text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50", checked ? "border-primary bg-primary/10 font-medium" : "hover:bg-muted")}>
      {children}
    </button>
  );
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9+#]/g, "");
/** True when a skill named in the CV is the same as one of ours ("MySQL" → SQL, "Excel" → Microsoft Excel). */
function sameSkill(cvName: string, s: Skill) {
  const a = norm(cvName);
  if (a.length < 2) return false;
  return [s.name, s.escoLabel ?? ""].map(norm).some((b) => b.length >= 2 && (a === b || (Math.min(a.length, b.length) >= 3 && (a.includes(b) || b.includes(a)))));
}

function Section({ title, titleId, intro, children, action }: { title: string; titleId?: string; intro?: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="rounded-[12px] border p-5">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 id={titleId} tabIndex={titleId ? -1 : undefined} className="font-heading text-lg font-semibold">{title}</h2>
          {intro && <p className="mt-0.5 text-sm text-muted-foreground">{intro}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

const Chip = ({ children, tone = "muted" }: { children: React.ReactNode; tone?: "ok" | "muted" | "miss" }) => (
  <span className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs",
    tone === "ok" && "border-primary/40 bg-primary/10 text-foreground",
    tone === "miss" && "border-dashed text-muted-foreground",
    tone === "muted" && "bg-muted/50")}>
    {children}
  </span>
);

/** Removes one wrong detail that was read from the CV */
const Remove = ({ what, onClick }: { what: string; onClick: () => void }) => (
  <button type="button" aria-label={`Remove ${what}`} onClick={onClick} className="grid size-6 shrink-0 place-items-center text-muted-foreground hover:text-destructive"><X className="size-4" aria-hidden /></button>
);
const CV_TITLE_ID = "from-cv";

export default function ProfilePage() {
  const { profile, profileUnsaved, updateProfile, cvProfile, cvFile, cvConsent, confirmedSkills, targetRoleId, skillOrder } = useLearnerStore();
  const [confirmCv, setConfirmCv] = useState(false);
  const [cvDelete, setCvDelete] = useState<"" | "busy" | "failed">("");
  const deleteCv = async () => {
    setCvDelete("busy");
    if (!(await deleteCvData())) return setCvDelete("failed");
    setCvDelete("");
    focusSoon(PAGE_TITLE_ID);
  };
  const [removed, setRemoved] = useState("");
  const [fileDelete, setFileDelete] = useState<"" | "ask" | "busy" | "failed">("");
  /** Only the kept file: what we read from the CV stays, and so does the consent to read it. */
  const deleteFile = async () => {
    if (!cvFile) return;
    setFileDelete("busy");
    const res = await fetch(`/api/cv/file?p=${encodeURIComponent(cvFile.pathname)}`, { method: "DELETE" }).catch(() => null);
    if (!res?.ok) return setFileDelete("failed");
    useLearnerStore.setState({ cvFile: null });
    setFileDelete("");
    setRemoved("CV file deleted.");
    focusSoon(CV_TITLE_ID); // the button just pressed is gone
  };
  /** Takes one wrong detail out of what we read from the CV. The next save sends it to the account. */
  const drop = (change: (p: CvProfile) => Partial<CvProfile>, what: string) => {
    if (cvProfile) useLearnerStore.setState({ cvProfile: { ...cvProfile, ...change(cvProfile) } });
    setRemoved(`${what} removed.`);
    focusSoon(CV_TITLE_ID); // the button just pressed is gone
  };
  const dropSkill = (c: string) => drop((p) => ({ allSkills: p.allSkills.filter((x) => x !== c) }), c);
  const without = <T,>(list: T[], i: number) => list.filter((_, j) => j !== i);
  const skills = useSkills();
  const index = useSkillIndex();
  const mine = useMySkills();
  const role = useRole(targetRoleId ?? "");
  const roleSkills = useRoleSkills(targetRoleId ?? "");
  const [name, setName] = useState(profile?.name ?? "");
  const [changed, setChanged] = useState(false);

  /** Every change is kept at once, so leaving the page never loses one. The profile sync sends it to the account. */
  function change(p: Parameters<typeof updateProfile>[0]) {
    updateProfile(p);
    setChanged(true);
  }
  function saveName() {
    const next = name.trim();
    if (!next) setName(profile?.name ?? "");
    else if (next !== profile?.name) change({ name: next });
  }

  const all = skills.data ?? [];
  const skillName = (id: string) => all.find((s) => s.id === id)?.name ?? id;
  const cvSkills = cvProfile?.allSkills ?? [];
  const inCv = (s: Skill) => cvSkills.some((c) => sameSkill(c, s));
  const confirmed = new Set(confirmedSkills.map((s) => s.skillId));
  // CV skills on our list, and the ones that are not. The looser check is only for tested skills ("MySQL" shows SQL).
  const known = (c: string) => matchSkill(index, c) !== null || all.some((s) => s.kind === "tested" && sameSkill(c, s));
  const extra = cvSkills.filter((c) => !known(c));
  const toAdd = matchSkills(index, cvSkills).filter((m) => !confirmed.has(m.skill.id)).length;
  const needed = applySkillOrder(roleSkills.data ?? [], targetRoleId ? skillOrder[targetRoleId] : undefined);

  const deleteControls = (
    <>
      <button type="button" aria-disabled={cvDelete === "busy"} onClick={() => { if (cvDelete !== "busy") setConfirmCv(true); }} className="underline underline-offset-2 hover:text-destructive aria-disabled:opacity-50">{cvDelete === "busy" ? "Deleting…" : "Delete CV data"}</button>
      {cvDelete === "failed" && <p role="alert" className="w-full text-sm text-destructive">We couldn&apos;t delete all of your CV data. Some of it may already be gone. Try again.</p>}
      <ConfirmDialog
        open={confirmCv} onOpenChange={setConfirmCv} title="Delete your CV data?" action="Delete CV data"
        text="This removes your CV file and the work history, education and skills list we read from it. It also withdraws your consent for us to read your CV. It cannot be undone. Your confirmed skills stay, but the lines quoted from your CV are removed and the skills show as added by you."
        onConfirm={() => void deleteCv()}
      />
    </>
  );

  return (
    <div className="w-full space-y-6">
      <PageHeader title="Your profile" intro="What you've told us and what your CV says. We use it to plan your path and to personalise the assistant's advice." />

      {/* What the role needs, compared with the learner's skills and CV */}
      {targetRoleId && needed.length > 0 && (
        <Section title={`Skills for ${role.data?.title ?? "your target role"}`} intro="Each skill the role needs, in your order, checked against your skills and your CV.">
          <ul className="divide-y text-sm">
            {needed.map((r) => {
              const s = all.find((x) => x.id === r.skillId);
              const have = mine.have.has(r.skillId);
              const cv = s ? inCv(s) : false;
              return (
                <li key={r.skillId} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="flex items-center gap-2">
                    <span className={cn("grid size-5 place-items-center rounded-full", have ? "bg-primary text-primary-foreground" : cv ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground")}>
                      {have || cv ? <Check className="size-3" /> : <Minus className="size-3" />}
                    </span>
                    {r.label || skillName(r.skillId)}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {confirmed.has(r.skillId) ? "In your skills" : have ? `Scored ${mine.scores[r.skillId]}% in your test` : cv ? "In your CV, not added yet" : "Not yet"} · {r.importance[0].toUpperCase() + r.importance.slice(1)}
                  </span>
                </li>
              );
            })}
          </ul>
          {needed.some((r) => !confirmed.has(r.skillId)) && (
            <p className="mt-3 text-xs text-muted-foreground">
              Your learning path follows your test scores, not this list. <Link href="/cv" className="text-primary underline underline-offset-2">Edit your skills</Link>
            </p>
          )}
        </Section>
      )}

      {/* Everything read from the CV */}
      {cvProfile ? (
        <Section
          title="From your CV" titleId={CV_TITLE_ID}
          intro={`Read from your CV on ${fmtDate(cvProfile.readAt, true)}.`}
          action={<Link href="/cv" className="shrink-0 text-sm text-primary underline underline-offset-2">Update CV</Link>}
        >
          <div className="space-y-6">
            <p className="text-xs text-muted-foreground">AI read these details, so some may be wrong. Remove anything that is.</p>
            <div aria-live="polite" className="sr-only">{removed && <p>{removed}</p>}</div>
            {cvProfile.headline && (
              <p className="flex items-center gap-1 text-sm"><span lang={langOf(cvProfile.headline)}>{cvProfile.headline}</span><Remove what="headline" onClick={() => drop(() => ({ headline: "" }), "Headline")} /></p>
            )}
            {cvProfile.location && (
              <p className="flex items-center gap-1 text-sm">Location: <span lang={langOf(cvProfile.location)}>{cvProfile.location}</span><Remove what="location" onClick={() => drop(() => ({ location: undefined }), "Location")} /></p>
            )}
            {cvFile && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[8px] border bg-muted/30 p-3 text-sm">
                <FileText className="size-5 shrink-0 text-muted-foreground" />
                {/* In a narrow window the links go below, so the name keeps its room. */}
                <div className="min-w-0 flex-1 basis-32">
                  <div lang={langOf(cvFile.name)} className="truncate font-medium">{cvFile.name}</div>
                  <div className="text-xs text-muted-foreground">{(cvFile.size / 1_000_000).toFixed(1)} MB · uploaded {fmtDate(cvFile.uploadedAt, true)}</div>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <a href={`/api/cv/file?p=${encodeURIComponent(cvFile.pathname)}`} className="inline-flex items-center gap-1.5 text-primary underline underline-offset-2"><Download className="size-4" />Download</a>
                  <button type="button" aria-disabled={fileDelete === "busy"} onClick={() => { if (fileDelete !== "busy") setFileDelete("ask"); }} className="underline underline-offset-2 hover:text-destructive aria-disabled:opacity-50">{fileDelete === "busy" ? "Deleting…" : "Delete file"}</button>
                </div>
              </div>
            )}
            {fileDelete === "failed" && <p role="alert" className="text-sm text-destructive">We couldn&apos;t delete your file. Try again.</p>}
            <ConfirmDialog
              open={fileDelete === "ask"} onOpenChange={(open) => setFileDelete((s) => (open ? "ask" : s === "ask" ? "" : s))} title="Delete your CV file?" action="Delete file"
              text="This deletes only the file you uploaded. It cannot be undone. The details we read from it stay on your profile."
              onConfirm={() => void deleteFile()}
            />
            {cvProfile.experience.length > 0 && (
              <div>
                <h3 className="mb-2 flex items-center gap-2 text-sm font-medium"><Briefcase className="size-4 text-muted-foreground" />Work experience</h3>
                <ol className="space-y-3 border-l pl-4">
                  {cvProfile.experience.map((j, i) => (
                    <li key={i} className="text-sm">
                      <div className="flex items-start justify-between gap-2 font-medium"><span lang={langOf(j.title)}>{j.title}{j.company && <span lang={langOf(j.company) ?? "en"} className="font-normal text-muted-foreground"> · {j.company}</span>}</span><Remove what={j.title || j.company} onClick={() => drop((p) => ({ experience: without(p.experience, i) }), j.title || j.company)} /></div>
                      {(j.start || j.end) && <div className="text-xs text-muted-foreground">{[j.start, j.end].filter(Boolean).join(" – ")}</div>}
                      {j.summary && <p lang={langOf(j.summary)} className="mt-1 text-muted-foreground">{wholeWords(j.summary)}</p>}
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {cvProfile.education.length > 0 && (
              <div>
                <h3 className="mb-2 flex items-center gap-2 text-sm font-medium"><GraduationCap className="size-4 text-muted-foreground" />Education</h3>
                <ul className="space-y-1.5 text-sm">
                  {cvProfile.education.map((e, i) => (
                    <li key={i} className="flex items-start justify-between gap-2"><span><span lang={langOf(e.degree)} className="font-medium">{e.degree}</span>{e.school && <span lang={langOf(e.school)} className="text-muted-foreground"> · {e.school}</span>}{e.year && <span className="text-muted-foreground"> · {e.year}</span>}</span><Remove what={e.degree || e.school} onClick={() => drop((p) => ({ education: without(p.education, i) }), e.degree || e.school)} /></li>
                  ))}
                </ul>
              </div>
            )}

            {cvSkills.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-medium">Skills in your CV</h3>
                <div className="flex flex-wrap gap-1.5">
                  {cvSkills.filter(known).map((c) => <Chip key={c} tone="ok"><Check className="size-3" /><span lang={langOf(c)}>{c}</span><Remove what={c} onClick={() => dropSkill(c)} /></Chip>)}
                </div>
                {toAdd > 0 && (
                  <p className="text-xs text-muted-foreground">
                    {toAdd} of these {toAdd === 1 ? "is" : "are"} not in your skills yet. <Link href="/cv" className="text-primary underline underline-offset-2">Add {toAdd === 1 ? "it" : "them"}</Link>
                  </p>
                )}
                {extra.length > 0 && (
                  <>
                    <p className="text-xs text-muted-foreground">Not on our skill list yet. The assistant still takes them into account.</p>
                    <div className="flex flex-wrap gap-1.5">{extra.map((c) => <Chip key={c}><span lang={langOf(c)}>{c}</span><Remove what={c} onClick={() => dropSkill(c)} /></Chip>)}</div>
                  </>
                )}
              </div>
            )}

            {(cvProfile.certifications.length > 0 || cvProfile.languages.length > 0) && (
              <div className="grid gap-4 sm:grid-cols-2">
                {cvProfile.certifications.length > 0 && (
                  <div><h3 className="mb-2 text-sm font-medium">Certifications</h3><ul className="space-y-1 text-sm">{cvProfile.certifications.map((c, i) => <li key={c} className="flex items-start justify-between gap-2"><span lang={langOf(c)}>{c}</span><Remove what={c} onClick={() => drop((p) => ({ certifications: without(p.certifications, i) }), c)} /></li>)}</ul></div>
                )}
                {cvProfile.languages.length > 0 && (
                  <div><h3 className="mb-2 text-sm font-medium">Languages</h3><div className="flex flex-wrap gap-1.5">{cvProfile.languages.map((l) => <Chip key={l}><span lang={langOf(l)}>{l}</span><Remove what={l} onClick={() => drop((p) => ({ languages: p.languages.filter((x) => x !== l) }), l)} /></Chip>)}</div></div>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-xs text-muted-foreground">
              <span>{cvFile ? "Your file is stored privately." : "Saved to your account."}</span>
              {deleteControls}
            </div>
          </div>
        </Section>
      ) : (
        <Section title="From your CV" intro="Add your CV and we'll fill in your work history, education and skills, so advice fits what you've already done.">
          <Button nativeButton={false} render={<Link href="/cv" />} className="h-10"><Plus className="size-4" />Add your CV</Button>
          {(cvConsent || cvFile) && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-xs text-muted-foreground">
              <span>{cvFile ? "We still store a CV file for you." : "You agreed that we may read your CV and save what it finds."}</span>
              {deleteControls}
            </div>
          )}
        </Section>
      )}

      <Section title="About you" intro="This shapes your learning path and how much it plans for each week.">
        <form onSubmit={(e) => { e.preventDefault(); saveName(); }} className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" value={name} maxLength={120} onChange={(e) => setName(e.target.value)} onBlur={saveName} autoComplete="name" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edu">Highest education</Label>
              <select id="edu" className={selectCls} value={profile?.education} onChange={(e) => change({ education: e.target.value })}>
                {educations.map((x) => <option key={x}>{x}</option>)}
              </select>
            </div>
          </div>
          <div className="space-y-2" role="radiogroup" onKeyDown={radioKeys} aria-labelledby="status-l">
            <div id="status-l" className="text-sm font-medium">Where are you now?</div>
            <div className="grid gap-2 sm:grid-cols-4">
              {statuses.map((s) => <Choice key={s.id} checked={profile?.status === s.id} onClick={() => change({ status: s.id })}>{s.label}</Choice>)}
            </div>
          </div>
          <div className="space-y-2" role="radiogroup" onKeyDown={radioKeys} aria-labelledby="hours-l">
            <div id="hours-l" className="text-sm font-medium">Time you can give each week</div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {hours.map((h) => <Choice key={h} checked={profile?.weeklyHours === h} onClick={() => change({ weeklyHours: h })}>{h} hours</Choice>)}
            </div>
          </div>
          {/* Always on the page, so screen readers notice when the text changes. */}
          <p aria-live="polite" aria-atomic="true" className="text-sm text-muted-foreground">{!changed ? "Changes are saved as you make them." : profileUnsaved ? "Saving…" : "Saved"}</p>
        </form>
      </Section>
    </div>
  );
}
