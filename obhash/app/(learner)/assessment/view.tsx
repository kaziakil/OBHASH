"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Clock, Flag, Loader2, ShieldOff } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/app/ui-bits";
import { MissingContent } from "@/components/app/test-being-prepared";
import { cn } from "@/lib/utils";
import { useHydrated, useLearnerStore } from "@/store/client/learner-store";
import { useAssessment, useRole, useSkills } from "@/store/queries";
import { scoreTest } from "@/store/api";
import type { AssessmentAnswers } from "@/store/types";

const DRAFT_KEY = "obhash-draft-A";
const typeLabel = { mcq: "Multiple choice", short: "Short answer", practical: "Practical task" } as const;

interface Draft { answers: AssessmentAnswers; flagged: string[]; deadline: number; tabSwitches: number; pastes: number }

export default function AssessmentPage() {
  const router = useRouter();
  const hydrated = useHydrated();
  const { targetRoleId, baseline, setBaseline } = useLearnerStore();
  const role = useRole(targetRoleId ?? "");
  const skills = useSkills();
  const assessment = useAssessment(targetRoleId ?? "");
  const questions = assessment.data?.forms.A;
  const minutes = assessment.data?.durationMinutes ?? 20;
  // Questions arrive in batches. Until all are written, the test shows the full count with the rest "on the way".
  // Form B is written after A, so the role can still be "generating" once this form is complete.
  const writing = assessment.data?.status === "generating" && (questions?.length ?? 0) < (assessment.data?.expected.A ?? 0);
  const total = Math.max(questions?.length ?? 0, writing ? assessment.data?.expected.A ?? 0 : 0);

  const [answers, setAnswers] = useState<AssessmentAnswers>({});
  const [flagged, setFlagged] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [confirm, setConfirm] = useState(false);
  const [ready, setReady] = useState(false);
  const [finished, setFinished] = useState(false);
  const [scoring, setScoring] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const counts = useRef({ tabSwitches: 0, pastes: 0 });
  const away = useRef(false);
  const submitted = useRef(false);

  useEffect(() => {
    if (hydrated && !targetRoleId) router.replace("/roles?from=test");
  }, [hydrated, targetRoleId, router]);

  // Restore draft or start the clock
  useEffect(() => {
    if (!assessment.data?.forms.A.length || ready) return; // the clock starts once there is a question to answer
    let d: Draft | null = null;
    try { d = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? "null"); } catch { d = null; }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAnswers(d?.answers ?? {});
    setFlagged(d?.flagged ?? []);
    setDeadline(d?.deadline ?? Date.now() + assessment.data.durationMinutes * 60_000);
    counts.current = { tabSwitches: d?.tabSwitches ?? 0, pastes: d?.pastes ?? 0 };
    setReady(true);
  }, [assessment.data, ready]);

  // Persist draft
  useEffect(() => {
    if (!ready || deadline === null || submitted.current) return;
    const d: Draft = { answers, flagged, deadline, ...counts.current };
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(d));
  }, [answers, flagged, deadline, ready]);

  // Integrity listeners
  useEffect(() => {
    if (!ready) return;
    const leave = () => { if (!away.current) { away.current = true; counts.current.tabSwitches += 1; } };
    const back = () => { away.current = false; };
    const vis = () => (document.visibilityState === "hidden" ? leave() : back());
    document.addEventListener("visibilitychange", vis);
    window.addEventListener("blur", leave);
    window.addEventListener("focus", back);
    return () => {
      document.removeEventListener("visibilitychange", vis);
      window.removeEventListener("blur", leave);
      window.removeEventListener("focus", back);
    };
  }, [ready]);

  // Clock. While the learner waits for a question that is still being written, the deadline moves on with time,
  // so waiting never costs them.
  const waiting = ready && !!questions && index >= questions.length;
  const waitingRef = useRef(false);
  useEffect(() => { waitingRef.current = waiting; }, [waiting]);
  useEffect(() => {
    if (!ready) return;
    let last = Date.now();
    let paused = 0; // time spent waiting, added to the deadline once the question shows up
    const t = setInterval(() => {
      const at = Date.now();
      // While waiting the clock is frozen: nothing it shows changes.
      if (waitingRef.current) { paused += at - last; last = at; return; }
      if (paused) { const p = paused; setDeadline((d) => (d === null ? d : d + p)); paused = 0; }
      last = at;
      setNow(at);
    }, 1000);
    return () => clearInterval(t);
  }, [ready]);

  const submit = useCallback(async () => {
    if (!questions || !targetRoleId || submitted.current) return;
    submitted.current = true;
    setScoring(true);
    setError(null);
    try {
      const result = await scoreTest(targetRoleId, "A", questions.map((x) => x.id), answers, { ...counts.current, webcam: "not used" });
      setFinished(true);
      sessionStorage.removeItem(DRAFT_KEY);
      setBaseline(result);
      router.push("/readiness");
    } catch (e) {
      submitted.current = false;
      setError((e as Error).message);
      setScoring(false);
    }
  }, [questions, targetRoleId, answers, setBaseline, router]);

  const remainingMs = deadline === null ? minutes * 60_000 : Math.max(0, deadline - now);
  useEffect(() => {
    if (ready && deadline !== null && remainingMs === 0 && !submitted.current) void submit();
  }, [ready, deadline, remainingMs, submit]);

  if (!hydrated || !targetRoleId) return null;
  // A role without questions must never start a test, even when this address is opened directly.
  if (!assessment.data) return <MissingContent roleId={targetRoleId} loading={assessment.isLoading} what="the test" />;

  if (baseline && !finished) {
    return (
      <div className="mx-auto max-w-xl border bg-card p-6">
        <h1 className="font-heading text-2xl font-semibold">You already took this</h1>
        <p className="mt-2 text-sm text-muted-foreground">Your baseline is saved. The next test is the re-assessment, which uses new questions.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/readiness" className={buttonVariants()}>See my readiness report</Link>
          <Link href="/reassess" className={buttonVariants({ variant: "outline" })}>Go to the re-assessment</Link>
        </div>
      </div>
    );
  }

  if (!questions?.length && writing) {
    return (
      <div role="status" className="mx-auto max-w-xl border bg-card p-6">
        <h1 className="flex items-center gap-2 font-heading text-2xl font-semibold"><Loader2 className="size-5 animate-spin" aria-hidden />Writing your first questions</h1>
        <p className="mt-2 text-sm text-muted-foreground">This takes about half a minute the first time anyone takes this role&apos;s test. The clock hasn&apos;t started.</p>
      </div>
    );
  }
  if (!questions || !ready) return <p className="text-sm text-muted-foreground">Loading the assessment…</p>;

  const q = questions[index];
  const skillName = (id: string) => skills.data?.find((s) => s.id === id)?.name ?? id;
  const answered = (id: string) => answers[id] !== undefined && String(answers[id]).trim() !== "";
  const unanswered = questions.filter((x) => !answered(x.id)).length;
  const last = index >= total - 1;
  const mm = String(Math.floor(remainingMs / 60000)).padStart(2, "0");
  const ss = String(Math.floor((remainingMs % 60000) / 1000)).padStart(2, "0");
  const low = remainingMs < 120_000;
  const setAnswer = (v: string | number) => q && setAnswers((a) => ({ ...a, [q.id]: v }));
  const toggleFlag = () => q && setFlagged((f) => (f.includes(q.id) ? f.filter((x) => x !== q.id) : [...f, q.id]));
  const onPaste = () => { counts.current.pastes += 1; };
  const nMcq = questions.filter((x) => x.type === "mcq").length;
  const nShort = questions.filter((x) => x.type === "short").length;
  const nPrac = questions.filter((x) => x.type === "practical").length;

  return (
    <div>
      <PageHeader
        eyebrow={`Baseline assessment · form A${role.data ? ` · ${role.data.title}` : ""}`}
        title="Baseline assessment"
        actions={
          <div className={cn("flex items-center gap-2 border px-3 py-2 font-heading text-xl font-semibold tabular-nums", low && "border-destructive text-destructive")} role="timer" aria-label={`Time left ${mm} minutes ${ss} seconds${waiting ? ", paused" : ""}`}>
            <Clock className="size-4" aria-hidden />{mm}:{ss}{waiting && <span className="text-xs font-medium text-muted-foreground">Paused</span>}
          </div>
        }
      />
      <div className="mb-4 flex items-start gap-3 border border-primary/40 bg-primary/5 p-3 text-sm">
        <ShieldOff className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
        <p><strong>AI is off for this test.</strong> This score shows what you can do on your own. The coach comes back as soon as you submit.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
        <section className="border bg-card p-4 sm:p-6" aria-labelledby="qtitle">
          {!q ? (
            <div role="status" className="flex items-start gap-3 py-6 text-sm">
              <Loader2 className="mt-0.5 size-4 shrink-0 animate-spin text-primary" aria-hidden />
              <p><strong>Question {index + 1} is being written.</strong> It will appear here in a few seconds. Your clock is paused while you wait.</p>
            </div>
          ) : (<>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Question {index + 1} of {total} · {skillName(q.skillId)} · {typeLabel[q.type]} · {q.points} {q.points === 1 ? "point" : "points"}
          </p>
          <h2 id="qtitle" className="mt-2 text-base font-medium leading-relaxed">{q.prompt}</h2>

          {q.type === "mcq" && q.options ? (
            <fieldset className="mt-4 grid gap-2">
              <legend className="sr-only">Answer options</legend>
              {q.options.map((o, i) => (
                <label key={i} className={cn("flex cursor-pointer items-start gap-3 border p-3 text-sm has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50", answers[q.id] === i && "border-primary bg-primary/5")}>
                  <input type="radio" name={q.id} checked={answers[q.id] === i} onChange={() => setAnswer(i)} className="mt-1 accent-primary" />
                  <span>{o}</span>
                </label>
              ))}
            </fieldset>
          ) : (
            <div className="mt-4">
              <label htmlFor="ans" className="sr-only">Your answer</label>
              <Textarea id="ans" key={q.id} rows={q.type === "practical" ? 10 : 5} value={String(answers[q.id] ?? "")} onChange={(e) => setAnswer(e.target.value)} onPaste={onPaste} placeholder="Type your answer here" />
              {q.type !== "mcq" && <p className="mt-2 text-xs text-muted-foreground">Marked with a fixed rubric. You can read it in your report after you submit.</p>}
            </div>
          )}

          </>)}

          <div className="mt-6 flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={() => setIndex(index - 1)} disabled={index === 0}>Previous</Button>
            {q && (
              <Button variant="ghost" onClick={toggleFlag} aria-pressed={flagged.includes(q.id)}>
                <Flag aria-hidden />{flagged.includes(q.id) ? "Flagged for review" : "Flag for review"}
              </Button>
            )}
            {!last ? (
              <Button className="ml-auto" onClick={() => setIndex(index + 1)} disabled={waiting}>Next question</Button>
            ) : (
              <Button className="ml-auto" onClick={() => setConfirm(true)} disabled={writing}>Submit assessment</Button>
            )}
          </div>
        </section>

        <aside className="space-y-4">
          <nav aria-label="Question navigator" className="border bg-card p-4">
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Questions</h2>
            <ol className="grid grid-cols-6 gap-1.5">
              {Array.from({ length: total }, (_, i) => questions[i] ?? { id: `pending-${i}`, pending: true }).map((x, i) => (
                <li key={x.id}>
                  <button
                    type="button"
                    onClick={() => setIndex(i)}
                    disabled={"pending" in x && i !== questions.length}
                    aria-current={i === index ? "step" : undefined}
                    aria-label={`Question ${i + 1}${"pending" in x ? ", being written" : ""}${answered(x.id) ? ", answered" : ""}${flagged.includes(x.id) ? ", flagged" : ""}`}
                    className={cn(
                      "relative flex size-9 w-full items-center justify-center border text-xs outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-40",
                      answered(x.id) && "border-primary/40 bg-primary/10",
                      i === index && "border-primary bg-primary font-semibold text-primary-foreground",
                    )}
                  >
                    {i + 1}
                    {flagged.includes(x.id) && <span className="absolute right-0.5 top-0.5 size-1.5 rounded-full bg-amber-500" aria-hidden />}
                  </button>
                </li>
              ))}
            </ol>
            {writing && <p className="mt-3 text-xs text-muted-foreground">{total - questions.length} more on the way. You can answer these meanwhile.</p>}
            <p className="mt-3 text-xs text-muted-foreground">{nMcq} multiple choice · {nShort} short answers · {nPrac} practical. Green is answered, a dot is flagged.</p>
          </nav>
          <Button className="w-full" variant="outline" onClick={() => setConfirm(true)} disabled={writing}>Submit assessment</Button>
          {writing && <p className="text-xs text-muted-foreground">You can submit once every question is ready.</p>}
        </aside>
      </div>

      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit your assessment?</DialogTitle>
            <DialogDescription>
              {unanswered > 0 ? `You have ${unanswered} unanswered ${unanswered === 1 ? "question" : "questions"}. They will score zero.` : "All questions are answered."} You cannot change answers after submitting.
            </DialogDescription>
          </DialogHeader>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirm(false)}>Keep working</Button>
            <Button onClick={() => void submit()} disabled={scoring}>{scoring ? "Scoring…" : "Submit now"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
