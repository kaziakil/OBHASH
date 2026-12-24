"use client";

import { itemMotion, motion, Presence } from "@/components/app/motion";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CvReader, confidenceLabel, forgetFile, type CvReadResult } from "@/components/app/cv-reader";
import { SkillSearch } from "@/components/app/skill-search";
import { PAGE_TITLE_ID, PageHeader } from "@/components/app/ui-bits";
import { fmtDate } from "@/components/uplift/bits";
import { focusSoon } from "@/lib/focus-soon";
import { withoutCvQuotes } from "@/lib/cv/consent";
import { matchSkills } from "@/lib/skills/match";
import { mergeSkills } from "@/lib/skills/merge";
import { cn } from "@/lib/utils";
import { useLearnerStore } from "@/store/client/learner-store";
import { useSkillIndex, useSkills } from "@/store/queries";
import type { LearnerSkill } from "@/store/types";

/** Skills read from a CV are kept as "high" when clear, otherwise "check" (less sure). */
const toLearnerSkill = (s: CvReadResult["skills"][number]): LearnerSkill => ({
  skillId: s.id, confidence: s.confidence === "high" ? "high" : "check", evidence: s.evidence,
});

export default function CvPage() {
  const router = useRouter();
  const { confirmedSkills, targetRoleId, setCvConsent, setConfirmedSkills, cvProfile, setCvProfile, cvFile: oldFile, setCvFile } = useLearnerStore();
  const skills = useSkills();
  const index = useSkillIndex();
  const [list, setList] = useState<LearnerSkill[]>(confirmedSkills);
  const [maybe, setMaybe] = useState<CvReadResult["skills"]>([]);
  const [source, setSource] = useState<string | null>(confirmedSkills.length ? (oldFile ? `your last CV (${oldFile.name}), saved on ${fmtDate(oldFile.uploadedAt, true)}. A new CV replaces them.` : "your saved profile.") : null);
  const [fromCv, setFromCv] = useState(false);
  const [cvData, setCvData] = useState<CvReadResult["profile"] | null>(null);
  const [newFile, setNewFile] = useState<CvReadResult["file"]>(null);
  const [saved, setSaved] = useState(false);
  // Next keeps this page alive in the background. What was saved or deleted elsewhere meanwhile has to show up here,
  // or the next save would bring a deleted CV back, or remove a skill that was added on another page.
  const [seen, setSeen] = useState({ skills: confirmedSkills, cv: cvProfile });
  if (seen.skills !== confirmedSkills || seen.cv !== cvProfile) {
    setSeen({ skills: confirmedSkills, cv: cvProfile });
    if (seen.skills !== confirmedSkills) setList(mergeSkills(list, seen.skills, confirmedSkills));
    if (seen.cv && !cvProfile) {
      setFromCv(false); setCvData(null); setMaybe([]); setNewFile(null);
      setSource("your saved profile.");
      if (seen.skills === confirmedSkills) setList(withoutCvQuotes(list));
    }
  }
  // Set when the test page sent the learner here, so we can say why.
  const fromTest = useSyncExternalStore(() => () => {}, () => new URLSearchParams(window.location.search).get("from") === "test", () => false);

  const name = (id: string) => skills.data?.find((s) => s.id === id)?.name ?? id;
  const [said, setSaid] = useState("");
  const edit = (next: LearnerSkill[], say = "") => { setList(next); setSaved(false); setSaid(say); };
  /** For buttons that disappear once used: also moves focus to the list, or to the page heading when the list is empty. */
  const editAndFocus = (next: LearnerSkill[], say: string) => { edit(next, say); focusSoon(next.length ? "found-h" : PAGE_TITLE_ID); };

  /** A new CV replaces the skills found in the last one; skills the learner added by hand stay. */
  function onResult(r: CvReadResult) {
    const found = r.skills.filter((s) => s.keep).map(toLearnerSkill);
    const manual = list.filter((s) => s.evidence === "Added by you" && !found.some((f) => f.skillId === s.skillId));
    edit([...found, ...manual], found.length ? `We found ${found.length} skill${found.length === 1 ? "" : "s"} in your CV.` : "We read your CV.");
    setMaybe(r.skills.filter((s) => !s.keep));
    setSource("the CV you just added.");
    setFromCv(true);
    setCvData(r.profile ?? null);
    if (newFile && newFile.pathname !== r.file?.pathname) forgetFile(newFile); // replaced before saving
    setNewFile(r.file);
  }

  const available = (skills.data ?? []).filter((s) => !list.some((l) => l.skillId === s.id));
  // Skills the CV names that are on our list but not among the learner's skills yet.
  const named = matchSkills(index, (cvData ?? cvProfile)?.allSkills ?? []).filter((m) => !list.some((l) => l.skillId === m.skill.id));
  const fromCvName = (m: (typeof named)[number]): LearnerSkill => ({ skillId: m.skill.id, confidence: "check", evidence: m.name });
  const guesses = maybe.filter((m) => !list.some((l) => l.skillId === m.id) && !named.some((n) => n.skill.id === m.id));

  function save() {
    setConfirmedSkills(list);
    if (fromCv) setCvConsent(true);
    if (fromCv && cvData) setCvProfile(cvData);
    if (fromCv && newFile) setCvFile(newFile); // the server deletes the replaced file once this is saved
    setSaved(true);
    setFromCv(false); setCvData(null); setNewFile(null); // saved, so a later save must not send them again
    // First time through, the next step is choosing a role; after that, back to the chat.
    router.push(targetRoleId ? "/chat" : "/roles");
  }

  return (
    <div className="w-full">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-primary">Step 1 · Know your level</p>
      <PageHeader title="Your CV and skills" intro="Add your CV and we'll find the skills you already have. Check them, then save. We match skills to international skill lists, so your report compares fairly with real job posts." />

      <div aria-live="polite" aria-atomic="true">{fromTest && <p className="mb-4 border border-primary/40 bg-primary/5 p-3 text-sm">Before the test, we need your skills. Add your CV or pick at least one skill below, then save.</p>}</div>
      {/* Always on the page, so screen readers notice when the text changes. */}
      <div aria-live="polite" aria-atomic="true" className="sr-only">{said && <p>{said}</p>}</div>
      <section className="border bg-card p-4 sm:p-6" aria-label="Read a CV">
        <CvReader onResult={onResult} />
      </section>

      {list.length > 0 && (
        <section className="mt-6" aria-labelledby="found-h">
          <h2 id="found-h" tabIndex={-1} className="font-heading text-lg font-semibold">Your skills ({list.length})</h2>
          {source && <p className="text-xs text-muted-foreground">These come from {source}</p>}
          <ul className="mt-3 divide-y border">
            <Presence>
              {list.map((s) => (
                <motion.li key={s.skillId} {...itemMotion} className="flex items-start justify-between gap-3 bg-background p-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{name(s.skillId)}</span>
                      <span className={cn("px-1.5 py-0.5 text-xs font-semibold", s.confidence === "high" ? "bg-primary/15 text-primary" : "bg-amber-100 text-amber-900")}>
                        {s.evidence === "Added by you" ? "Added by you" : confidenceLabel(s.confidence === "high" ? "high" : "medium")}
                      </span>
                    </div>
                    {s.evidence !== "Added by you" && <p className="text-sm text-muted-foreground">&ldquo;{s.evidence}&rdquo;</p>}
                  </div>
                  <Button variant="outline" size="icon-sm" aria-label={`Remove ${name(s.skillId)}`} onClick={() => editAndFocus(list.filter((x) => x.skillId !== s.skillId), `${name(s.skillId)} removed.`)}><X /></Button>
                </motion.li>
              ))}
            </Presence>
          </ul>
          <p className="mt-2 text-xs text-muted-foreground">Keep a skill only if it&apos;s true. Your test checks the ones your target role needs.</p>
        </section>
      )}

      {named.length > 0 && (
        <section className="mt-6" aria-labelledby="named-h">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="named-h" className="text-sm font-medium">Also in your CV, not added yet</h2>
            <Button variant="outline" size="sm" onClick={() => editAndFocus([...list, ...named.map(fromCvName)], `${named.length} skill${named.length === 1 ? "" : "s"} added.`)}>Add all {named.length}</Button>
          </div>
          <ul className="mt-2 flex flex-wrap gap-2">
            {named.map((m) => (
              <li key={m.skill.id}>
                <Button variant="outline" size="sm" aria-label={`Add ${m.skill.name}`} onClick={() => editAndFocus([...list, fromCvName(m)], `${m.skill.name} added.`)}><Plus />{m.skill.name}</Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {guesses.length > 0 && (
        <section className="mt-6" aria-labelledby="maybe-h">
          <h2 id="maybe-h" className="text-sm font-medium">You may also have these</h2>
          <p className="text-xs text-muted-foreground">We&apos;re less sure about these. Add only what you can really do.</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {guesses.map((m) => (
              <li key={m.id}>
                <Button variant="outline" size="sm" className="h-auto min-h-8 whitespace-normal text-left" aria-label={`Add ${name(m.id)}`} onClick={() => editAndFocus([...list, toLearnerSkill(m)], `${name(m.id)} added.`)}><Plus />{name(m.id)}</Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-6">
        <SkillSearch skills={available} loading={skills.isLoading} onAdd={(s) => edit([...list, { skillId: s.id, confidence: "high", evidence: "Added by you" }], `${s.name} added.`)} />
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3 border-t pt-6">
        <Button size="lg" className="h-11 px-6" disabled={!list.length || saved} onClick={save}>
          {targetRoleId ? "Save my skills" : "Save and choose a role"}
        </Button>
        <p className="text-xs text-muted-foreground">{list.length ? "Nothing is saved until you press save." : "Read a CV or add at least one skill to continue."}</p>
      </div>
    </div>
  );
}
