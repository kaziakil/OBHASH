"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CvStep, forgetFile, type CvReadResult, type FoundSkill } from "@/components/app/cv-reader";
import { cn } from "@/lib/utils";
import { radioKeys } from "@/lib/radio-keys";
import { AgeCheck } from "@/components/auth/age-check";
import { ClosedAccount } from "@/components/auth/closed-account";
import { useAuthGate } from "@/components/auth/session-sync";
import { authClient } from "@/lib/auth/client";
import { useLearnerStore } from "@/store/client/learner-store";
import { RoleSearch } from "@/components/app/role-search";
import { useRole } from "@/store/queries";
import { OTHER_ROLE, OTHER_ROLE_ID } from "@/lib/roles/shared";
import type { CvProfile, LearnerProfile } from "@/store/types";

const statuses: { id: LearnerProfile["status"]; label: string }[] = [
  { id: "student", label: "Student" },
  { id: "graduate", label: "Fresh graduate" },
  { id: "working", label: "Working" },
  { id: "switching", label: "Changing careers" },
];
const hours = [2, 5, 8, 12];
const educations = ["Higher secondary", "Diploma", "Bachelor's degree", "Master's degree"];
const selectCls = "h-11 w-full border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

// The draft is kept in this tab's sessionStorage, so a refresh or Back never loses answers.
// The "-2" drops older drafts, which could hold the sample learner's answers.
const DRAFT_KEY = "obhash-onboarding-2";
type Draft = { step: number; cvResult: CvReadResult | null; cvSkills: FoundSkill[]; cvData: CvProfile | null; cvFile: CvReadResult["file"]; name: string | null; education: string; status: LearnerProfile["status"] | null; roleId: string | null; weeklyHours: number | null };
function loadDraft(): Partial<Draft> {
  if (typeof window === "undefined") return {};
  try { return JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? "{}"); } catch { return {}; }
}

/** After a failed submit: moves focus to the first field with a problem, whose message is then read out. */
function focusFirstError() {
  requestAnimationFrame(() => {
    const field = document.querySelector("[data-err]")?.parentElement;
    field?.querySelector<HTMLElement>("input, select, [role=radio]")?.focus();
  });
}

function Choice({ checked, onClick, children }: { checked: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" role="radio" aria-checked={checked} onClick={onClick}
      className={cn("flex min-h-11 items-center justify-between gap-2 border px-3 py-2 text-left text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50", checked ? "border-primary bg-primary/10 font-medium" : "hover:bg-muted")}>
      {children}
      {checked && <Check className="size-4 shrink-0 text-primary" aria-hidden />}
    </button>
  );
}

/** The role picked in the dropdown, shown below it so the learner can see what they chose */
function ChosenRole({ roleId }: { roleId: string }) {
  // "Other" is known without the server, so it still shows when roles fail to load.
  const role = useRole(roleId === OTHER_ROLE_ID ? "" : roleId);
  if (roleId === OTHER_ROLE_ID) return <RoleCard title={OTHER_ROLE.title} description={OTHER_ROLE.description} />;
  if (role.isError) return <p role="alert" className="text-xs text-destructive">We couldn&rsquo;t load that role. Search and choose it again.</p>;
  if (role.data === null) return <p role="alert" className="text-xs text-destructive">That role is no longer listed. Choose your role again.</p>;
  return <RoleCard title={role.data?.title ?? "Loading…"} description={role.data?.description} />;
}

function RoleCard({ title, description }: { title: string; description?: string }) {
  return (
    <div className="border border-primary bg-primary/10 p-3 text-sm" aria-live="polite">
      <div className="flex items-center justify-between gap-2"><span className="font-medium">{title}</span><Check className="size-4 shrink-0 text-primary" aria-hidden /></div>
      {description && <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{description}</p>}
    </div>
  );
}

export default function OnboardingPage() {
  const router = useRouter();
  const { onboarded: done, profile, completeOnboarding, setConfirmedSkills, setCvConsent, setCvProfile, cvFile: oldFile, setCvFile } = useLearnerStore();
  const onboarded = done && !!profile?.name;

  // Steps: 0 = CV, 1 = about you, 2 = target role
  const [draft] = useState(loadDraft);
  const [step, goToStep] = useState(draft.step ?? 0);
  const moved = useRef(false);
  const setStep = (n: number) => { moved.current = true; goToStep(n); };
  const [cvResult, setCvResult] = useState<CvReadResult | null>(draft.cvResult ?? null);
  const [cvSkills, setCvSkills] = useState<FoundSkill[]>(draft.cvSkills ?? []);
  const [cvData, setCvData] = useState<CvProfile | null>(draft.cvData ?? null);
  const [cvFile, setCvFileLocal] = useState<CvReadResult["file"]>(draft.cvFile ?? null);
  // The name comes from the Google account until the learner changes it (null = not changed).
  const { data: session } = authClient.useSession();
  const [typedName, setName] = useState<string | null>(draft.name ?? (profile?.name || null));
  const name = typedName ?? session?.user?.name ?? "";
  const [education, setEducation] = useState(draft.education ?? profile?.education ?? "");
  const [status, setStatus] = useState<LearnerProfile["status"] | null>(draft.status ?? null);
  const [roleId, setRoleId] = useState<string | null>(draft.roleId ?? null);
  const [weeklyHours, setWeeklyHours] = useState<number | null>(draft.weeklyHours ?? null);
  const [tried, setTried] = useState(false);

  useEffect(() => {
    if (onboarded) return;
    const d: Draft = { step, cvResult, cvSkills, cvData, cvFile, name: typedName, education, status, roleId, weeklyHours };
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(d));
  }, [onboarded, step, cvResult, cvSkills, cvData, cvFile, typedName, education, status, roleId, weeklyHours]);

  // Wait for the Neon session too: right after Google sign-in the store has not caught up yet.
  const auth = useAuthGate();
  useEffect(() => {
    if (!auth.ready || auth.closed) return;
    if (!auth.signedIn) router.replace("/sign-in");
    else if (onboarded) router.replace("/chat");
  }, [auth.ready, auth.closed, auth.signedIn, onboarded, router]);

  if (auth.ready && auth.closed) return <ClosedAccount />;
  if (!auth.ready || !auth.signedIn || onboarded) {
    return <div role="status" className="flex min-h-screen items-center justify-center text-sm text-muted-foreground"><p>Loading…</p></div>;
  }

  if (auth.askAge) return <AgeCheck />;

  const step1Ok = name.trim().length > 1 && !!education && !!status;
  const step2Ok = !!roleId && !!weeklyHours;

  function cvDone(r: CvReadResult) {
    setCvSkills(r.skills.filter((s) => s.keep));
    setCvData(r.profile ?? null);
    setCvFileLocal(r.file);
    // Fill "about you" from the CV, without overwriting the Google name or anything already typed.
    if (!name.trim() && r.name) setName(r.name);
    if (!education && r.education) setEducation(r.education);
    if (!status && r.status) setStatus(r.status);
    setStep(1);
  }

  function finish(e?: React.FormEvent) {
    e?.preventDefault();
    if (!step1Ok) { setStep(1); setTried(true); return; }
    if (!step2Ok) { setTried(true); focusFirstError(); return; }
    completeOnboarding({ name: name.trim(), education, status: status!, weeklyHours: weeklyHours!, language: "en" }, roleId!);
    if (cvSkills.length) {
      setConfirmedSkills(cvSkills.map((s) => ({ skillId: s.id, confidence: s.confidence === "high" ? "high" : "check", evidence: s.evidence })));
    }
    if (cvSkills.length || cvData) setCvConsent(true);
    if (cvData) setCvProfile(cvData);
    if (cvFile) { if (oldFile?.pathname !== cvFile.pathname) forgetFile(oldFile); setCvFile(cvFile); }
    sessionStorage.removeItem(DRAFT_KEY);
    router.replace("/chat");
  }

  function next(e: React.FormEvent) {
    e.preventDefault();
    if (!step1Ok) { setTried(true); focusFirstError(); return; }
    setTried(false); setStep(2);
  }

  const err = (ok: boolean) => tried && !ok;
  // Each step replaces the last one: move focus to its heading, or a keyboard user is left on a button that is gone.
  const focusStep = () => { if (moved.current) { moved.current = false; document.querySelector<HTMLElement>("#main h1")?.focus(); } };

  return (
    <div className="flex min-h-screen flex-col bg-muted/30">
      <header className="flex h-16 items-center justify-between border-b bg-background px-4 sm:px-8">
        <Image src="/brand/obhash-logo-primary.svg" alt="OBHASH SkillBridge" width={130} height={26} priority />
        <div aria-live="polite" aria-atomic="true" className="text-sm text-muted-foreground"><p key={step}>Step {step + 1} of 3</p></div>
      </header>
      <div className="h-1 bg-muted"><motion.div className="h-full bg-primary" animate={{ width: `${((step + 1) / 3) * 100}%` }} /></div>

      <main id="main" className="flex flex-1 justify-center px-4 py-8 sm:py-14">
        <div className="w-full max-w-xl">
          <AnimatePresence mode="wait" onExitComplete={() => requestAnimationFrame(focusStep)}>
            {step === 0 ? (
              <motion.div key="s0" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="border bg-background p-5 sm:p-8">
                <CvStep result={cvResult} setResult={setCvResult} onDone={cvDone} onSkip={() => { setCvResult(null); setCvSkills([]); setCvData(null); forgetFile(cvFile); setCvFileLocal(null); setStep(1); }} />
              </motion.div>
            ) : step === 1 ? (
              <motion.form key="s1" onSubmit={next} noValidate initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="space-y-6 border bg-background p-5 sm:p-8">
                <div>
                  <h1 tabIndex={-1} className="font-heading outline-none text-2xl font-semibold sm:text-3xl">{cvData ? "Check your details" : "Welcome to OBHASH"}</h1>
                  <p className="mt-1 text-sm text-muted-foreground">{cvData ? `We filled in what we found in your CV${cvSkills.length ? ` and kept ${cvSkills.length} skill${cvSkills.length === 1 ? "" : "s"}` : ""}. Fix anything that's wrong and fill in the rest.` : "Tell us a little about you. It takes under a minute."}</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="name">Your name</Label>
                  <Input id="name" className="h-11" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" aria-invalid={err(name.trim().length > 1)} aria-required aria-describedby={err(name.trim().length > 1) ? "name-err" : undefined} placeholder="e.g. Nadia Rahman" />
                  {err(name.trim().length > 1) && <p id="name-err" data-err className="text-xs text-destructive">Enter your name.</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edu">Highest education</Label>
                  <select id="edu" className={selectCls} value={education} onChange={(e) => setEducation(e.target.value)} aria-invalid={err(!!education)} aria-required aria-describedby={err(!!education) ? "edu-err" : undefined}>
                    <option value="" disabled>Choose one</option>
                    {educations.map((x) => <option key={x}>{x}</option>)}
                  </select>
                  {err(!!education) && <p id="edu-err" data-err className="text-xs text-destructive">Choose your education level.</p>}
                </div>
                <div className="space-y-2" role="radiogroup" onKeyDown={radioKeys} aria-required aria-labelledby="status-l" aria-describedby={err(!!status) ? "status-err" : undefined}>
                  <div id="status-l" className="text-sm font-medium">Where are you now?</div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {statuses.map((s) => <Choice key={s.id} checked={status === s.id} onClick={() => setStatus(s.id)}>{s.label}</Choice>)}
                  </div>
                  {err(!!status) && <p id="status-err" data-err className="text-xs text-destructive">Pick the one closest to you.</p>}
                </div>
                <div className="flex flex-col-reverse gap-3 sm:flex-row">
                  <Button type="button" variant="outline" size="lg" className="h-11" onClick={() => { setTried(false); setStep(0); }}>Back</Button>
                  <Button type="submit" size="lg" className="h-11 sm:px-8">Continue</Button>
                </div>
              </motion.form>
            ) : (
              <motion.form key="s2" onSubmit={finish} noValidate initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="space-y-6 border bg-background p-5 sm:p-8">
                <div>
                  <h1 tabIndex={-1} className="font-heading outline-none text-2xl font-semibold sm:text-3xl">What are you aiming for?</h1>
                  <p className="mt-1 text-sm text-muted-foreground">We build your test and learning path around this role. Not sure? Pick the closest one. The assistant can help you compare and switch later, and your progress is kept.</p>
                </div>
                <div className="space-y-2">
                  <RoleSearch id="onboarding-role" label="Target role" required errorId={err(!!roleId) ? "role-err" : undefined} onSelect={(r) => setRoleId(r.id)} />
                  {roleId && <ChosenRole roleId={roleId} />}
                  {err(!!roleId) && <p id="role-err" data-err className="text-xs text-destructive">Choose a target role.</p>}
                </div>
                <div className="space-y-2" role="radiogroup" onKeyDown={radioKeys} aria-required aria-labelledby="hours-l" aria-describedby={err(!!weeklyHours) ? "hours-err" : undefined}>
                  <div id="hours-l" className="text-sm font-medium">Time you can give each week</div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {hours.map((h) => <Choice key={h} checked={weeklyHours === h} onClick={() => setWeeklyHours(h)}>{h} hours</Choice>)}
                  </div>
                  {err(!!weeklyHours) && <p id="hours-err" data-err className="text-xs text-destructive">Choose your weekly time.</p>}
                </div>
                <p className="text-xs text-muted-foreground">We use these answers only to plan your path. Change or delete them any time in Settings.</p>
                <div className="flex flex-col-reverse gap-3 sm:flex-row">
                  <Button type="button" variant="outline" size="lg" className="h-11" onClick={() => { setTried(false); setStep(1); }}>Back</Button>
                  <Button type="submit" size="lg" className="h-11 sm:px-8">Finish and start</Button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
