"use client";

import { itemMotion, motion, Presence } from "@/components/app/motion";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FileText, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { DemoBadge, PageHeader } from "@/components/app/ui-bits";
import { cn } from "@/lib/utils";
import { useLearnerStore } from "@/store/client/learner-store";
import { useDemoLearner, useSkills } from "@/store/queries";
import type { LearnerSkill } from "@/store/types";

export default function CvPage() {
  const router = useRouter();
  const { confirmedSkills, cvConsent, setCvConsent, setConfirmedSkills } = useLearnerStore();
  const demo = useDemoLearner();
  const skills = useSkills();
  const [list, setList] = useState<LearnerSkill[]>(confirmedSkills);
  const [source, setSource] = useState<string | null>(confirmedSkills.length ? "Saved skills" : null);
  const [progress, setProgress] = useState<number | null>(null);
  const [fileName, setFileName] = useState("");
  const [text, setText] = useState("");
  const [drag, setDrag] = useState(false);
  const [adding, setAdding] = useState("");
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const name = (id: string) => skills.data?.find((s) => s.id === id)?.name ?? id;
  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);

  function read(label: string) {
    setProgress(0);
    setSource(null);
    if (timer.current) clearInterval(timer.current);
    timer.current = setInterval(() => {
      setProgress((p) => {
        const n = (p ?? 0) + 20;
        if (n >= 100) {
          if (timer.current) clearInterval(timer.current);
          setList(demo.data?.skills ?? []);
          setSource(label);
          return null;
        }
        return n;
      });
    }, 350);
  }

  function onFile(f?: File | null) {
    if (!f) return;
    setFileName(f.name);
    read(f.name);
  }

  const available = (skills.data ?? []).filter((s) => !list.some((l) => l.skillId === s.id));
  function add() {
    if (!adding) return;
    setList((l) => [...l, { skillId: adding, confidence: "high", evidence: "Added by you" }]);
    setAdding("");
  }

  const reading = progress !== null;
  const canConfirm = list.length > 0 && cvConsent && !reading;

  return (
    <div className="w-full">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-primary">Step 1 · Know your level</p>
      <PageHeader title="Your CV and skills" intro="Add your CV, then confirm the skills we found. We match them to international skill lists, so your report compares fairly with real job posts." />

      <Tabs defaultValue="upload">
        <TabsList className="h-auto flex-wrap">
          <TabsTrigger value="upload">Upload</TabsTrigger>
          <TabsTrigger value="paste">Paste text</TabsTrigger>
          <TabsTrigger value="sample">Use a sample CV</TabsTrigger>
        </TabsList>
        <TabsContent value="upload" className="mt-3">
          <div
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); onFile(e.dataTransfer.files[0]); }}
            className={cn("flex flex-col items-center gap-2 border-2 border-dashed p-8 text-center", drag && "border-primary bg-primary/5")}
          >
            <Upload className="size-6 text-muted-foreground" aria-hidden />
            <p className="font-medium">Drop a CV here or browse</p>
            <p className="text-xs text-muted-foreground">PDF, Word, or a photo of a printed CV</p>
            <Label htmlFor="cv-file" className="sr-only">CV file</Label>
            <input id="cv-file" type="file" accept=".pdf,.doc,.docx,image/*" className="sr-only peer" onChange={(e) => onFile(e.target.files?.[0])} />
            <Label htmlFor="cv-file" className="cursor-pointer border bg-background px-3 py-2 hover:bg-muted peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50">Browse files</Label>
            {fileName && <p className="flex items-center gap-1 text-sm"><FileText className="size-4" aria-hidden />{fileName}</p>}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Demo: the file is not uploaded anywhere. We show sample extraction results. <DemoBadge>Demo extraction</DemoBadge></p>
        </TabsContent>
        <TabsContent value="paste" className="mt-3 space-y-2">
          <Label htmlFor="cv-text">Paste your CV text</Label>
          <Textarea id="cv-text" rows={7} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste the text of your CV here" />
          <Button variant="outline" disabled={text.trim().length < 20 || reading} onClick={() => read("Pasted text")}>Read my CV</Button>
          <p className="text-xs text-muted-foreground">Sample extraction results are shown. <DemoBadge>Demo extraction</DemoBadge></p>
        </TabsContent>
        <TabsContent value="sample" className="mt-3 space-y-2">
          <p className="text-sm text-muted-foreground">No CV to hand? Use a sample CV to see how skill extraction works.</p>
          <Button variant="outline" disabled={reading || !demo.data} onClick={() => { setFileName(""); read("Sample CV"); }}>Use a sample CV</Button>
          <p><DemoBadge>Demo extraction</DemoBadge></p>
        </TabsContent>
      </Tabs>

      {reading && (
        <div className="mt-6 border p-4" role="status">
          <p className="mb-2 text-sm font-medium">Reading your CV…</p>
          <Progress value={progress} />
        </div>
      )}

      {!reading && list.length > 0 && (
        <section className="mt-6" aria-labelledby="found-h">
          <h2 id="found-h" className="font-heading text-lg font-semibold">Skills we found ({list.length})</h2>
          {source && <p className="text-xs text-muted-foreground">From: {source}</p>}
          <ul className="mt-3 divide-y border">
            <Presence>
            {list.map((s) => (
              <motion.li key={s.skillId} {...itemMotion} className="flex items-start justify-between gap-3 bg-background p-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{name(s.skillId)}</span>
                    <span className={cn("px-1.5 py-0.5 text-xs font-semibold", s.confidence === "high" ? "bg-primary/15 text-primary" : "bg-amber-100 text-amber-900")}>{s.confidence === "high" ? "High" : "Check"}</span>
                  </div>
                  <p className="text-sm text-muted-foreground">&ldquo;{s.evidence}&rdquo;</p>
                </div>
                <Button variant="outline" size="icon-sm" aria-label={`Remove ${name(s.skillId)}`} onClick={() => setList((l) => l.filter((x) => x.skillId !== s.skillId))}><X /></Button>
              </motion.li>
            ))}
            </Presence>
          </ul>
          <p className="mt-2 text-xs text-muted-foreground">&ldquo;Check&rdquo; means we were less sure. Keep it only if it is true; your assessment will test it either way.</p>
        </section>
      )}

      {!reading && (
        <div className="mt-4 flex flex-wrap items-end gap-2">
          <div className="min-w-48 flex-1 space-y-1">
            <Label htmlFor="add-skill">Add a skill</Label>
            <select id="add-skill" value={adding} onChange={(e) => setAdding(e.target.value)} className="h-9 w-full border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50">
              <option value="">Choose a skill</option>
              {available.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <Button variant="outline" onClick={add} disabled={!adding}>Add</Button>
        </div>
      )}

      <div className="mt-6 space-y-4 border-t pt-6">
        <div className="flex items-start gap-3">
          <Checkbox id="consent" checked={cvConsent} onCheckedChange={(v) => setCvConsent(v === true)} className="mt-0.5" />
          <Label htmlFor="consent" className="items-start font-normal leading-snug">I agree that OBHASH may read my CV to find skills. We keep only the skills unless I choose to keep the file.</Label>
        </div>
        <Button size="lg" className="h-11 px-6" disabled={!canConfirm} onClick={() => { setConfirmedSkills(list); router.push("/roles"); }}>Confirm skills</Button>
        {!canConfirm && !reading && <p className="text-xs text-muted-foreground">{list.length === 0 ? "Add a CV or at least one skill to continue." : "Tick the consent box to continue."}</p>}
      </div>
    </div>
  );
}
