"use client";

import { itemMotion, motion, Presence } from "@/components/app/motion";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { CvReader, confidenceLabel, forgetFile, type CvReadResult } from "@/components/app/cv-reader";
import { PageHeader } from "@/components/app/ui-bits";
import { cn } from "@/lib/utils";
import { useLearnerStore } from "@/store/client/learner-store";
import { useDemoLearner, useSkills } from "@/store/queries";
import type { LearnerSkill } from "@/store/types";

/** Skills read from a CV are kept as "high" when clear, otherwise "check" (less sure). */
const toLearnerSkill = (s: CvReadResult["skills"][number]): LearnerSkill => ({
  skillId: s.id, confidence: s.confidence === "high" ? "high" : "check", evidence: s.evidence,
});

export default function CvPage() {
  const router = useRouter();
  const { confirmedSkills, targetRoleId, setCvConsent, setConfirmedSkills, setCvProfile, cvFile: oldFile, setCvFile } = useLearnerStore();
  const demo = useDemoLearner();
  const skills = useSkills();
  const [list, setList] = useState<LearnerSkill[]>(confirmedSkills);
  const [source, setSource] = useState<string | null>(confirmedSkills.length ? "Your saved skills" : null);
  const [fromCv, setFromCv] = useState(false);
  const [cvData, setCvData] = useState<CvReadResult["profile"] | null>(null);
  const [newFile, setNewFile] = useState<CvReadResult["file"]>(null);
  const [adding, setAdding] = useState("");
  const [saved, setSaved] = useState(false);
  // Set when the test page sent the learner here, so we can say why.
  const fromTest = useSyncExternalStore(() => () => {}, () => new URLSearchParams(window.location.search).get("from") === "test", () => false);

  const name = (id: string) => skills.data?.find((s) => s.id === id)?.name ?? id;
  const edit = (next: LearnerSkill[]) => { setList(next); setSaved(false); };

  /** A new CV replaces the skills found in the last one; skills the learner added by hand stay. */
  function onResult(r: CvReadResult) {
    const found = r.skills.filter((s) => s.keep).map(toLearnerSkill);
    const manual = list.filter((s) => s.evidence === "Added by you" && !found.some((f) => f.skillId === s.skillId));
    edit([...found, ...manual]);
    setSource("Your CV");
    setFromCv(true);
    setCvData(r.profile ?? null);
    if (newFile && newFile.pathname !== r.file?.pathname) forgetFile(newFile); // replaced before saving
    setNewFile(r.file);
  }

  function useSample() {
    if (!demo.data) return;
    edit(demo.data.skills);
    setSource("Sample CV (not yours)");
    setFromCv(false);
  }

  const available = (skills.data ?? []).filter((s) => !list.some((l) => l.skillId === s.id));
  function add() {
    if (!adding) return;
    edit([...list, { skillId: adding, confidence: "high", evidence: "Added by you" }]);
    setAdding("");
  }

  function save() {
    setConfirmedSkills(list);
    if (fromCv) setCvConsent(true);
    if (fromCv && cvData) setCvProfile(cvData);
    if (fromCv && newFile) { if (oldFile?.pathname !== newFile.pathname) forgetFile(oldFile); setCvFile(newFile); }
    setSaved(true);
    // First time through, the next step is choosing a role; after that, back to the chat.
    router.push(targetRoleId ? "/chat" : "/roles");
  }

  return (
    <div className="w-full">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-primary">Step 1 · Know your level</p>
      <PageHeader title="Your CV and skills" intro="Add your CV and we'll find the skills you already have. Check them, then save. We match skills to international skill lists, so your report compares fairly with real job posts." />

      {fromTest && <p role="status" className="mb-4 border border-primary/40 bg-primary/5 p-3 text-sm">Before the test, we need your skills. Add your CV or pick at least one skill below, then save.</p>}
      <section className="border bg-card p-4 sm:p-6" aria-label="Read a CV">
        <CvReader onResult={onResult} sample={demo.data ? useSample : undefined} />
      </section>

      {list.length > 0 && (
        <section className="mt-6" aria-labelledby="found-h">
          <h2 id="found-h" className="font-heading text-lg font-semibold">Your skills ({list.length})</h2>
          {source && <p className="text-xs text-muted-foreground">From: {source}</p>}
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
                  <Button variant="outline" size="icon-sm" aria-label={`Remove ${name(s.skillId)}`} onClick={() => edit(list.filter((x) => x.skillId !== s.skillId))}><X /></Button>
                </motion.li>
              ))}
            </Presence>
          </ul>
          <p className="mt-2 text-xs text-muted-foreground">Keep a skill only if it&apos;s true. Your test checks it either way.</p>
        </section>
      )}

      <div className="mt-4 flex flex-wrap items-end gap-2">
        <div className="min-w-48 flex-1 space-y-1">
          <Label htmlFor="add-skill">Add a skill yourself</Label>
          <select id="add-skill" value={adding} onChange={(e) => setAdding(e.target.value)} className="h-9 w-full border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50">
            <option value="">Choose a skill</option>
            {available.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <Button variant="outline" onClick={add} disabled={!adding}>Add</Button>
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
