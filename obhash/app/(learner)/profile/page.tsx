"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/app/ui-bits";
import { cn } from "@/lib/utils";
import { useLearnerStore } from "@/store/client/learner-store";
import type { LearnerProfile } from "@/store/types";

const statuses: { id: LearnerProfile["status"]; label: string }[] = [
  { id: "student", label: "Student" },
  { id: "graduate", label: "Fresh graduate" },
  { id: "working", label: "Working" },
  { id: "switching", label: "Changing careers" },
];
const hours = [2, 5, 8, 12];
const educations = ["Higher secondary", "Diploma", "Bachelor's degree", "Master's degree"];
const selectCls = "h-9 w-full border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

function Choice({ checked, onClick, children }: { checked: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" role="radio" aria-checked={checked} onClick={onClick}
      className={cn("min-h-11 border px-3 text-left text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50", checked ? "border-primary bg-primary/10 font-medium" : "hover:bg-muted")}>
      {children}
    </button>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const { profile, updateProfile } = useLearnerStore();
  const [name, setName] = useState(profile?.name ?? "");
  const [status, setStatus] = useState<LearnerProfile["status"]>(profile?.status ?? "student");
  const [education, setEducation] = useState(profile?.education ?? "Bachelor's degree");
  const [weeklyHours, setWeeklyHours] = useState(profile?.weeklyHours ?? 5);
  const [language, setLanguage] = useState(profile?.language ?? "en");

  function save(e: React.FormEvent) {
    e.preventDefault();
    updateProfile({ name: name.trim() || profile?.name || "Learner", status, education, weeklyHours, language });
    router.push("/cv");
  }

  return (
    <div className="mx-auto max-w-2xl">
      <p className="mb-2 text-xs text-muted-foreground">Setup, step 1 of 3: About you</p>
      <PageHeader title="Tell us about you" intro="This shapes your learning path and how much it plans for each week." />
      <form onSubmit={save} className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="name">Name</Label>
          <Input id="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="edu">Highest education</Label>
          <select id="edu" className={selectCls} value={education} onChange={(e) => setEducation(e.target.value)}>
            {educations.map((x) => <option key={x}>{x}</option>)}
          </select>
        </div>
        <div className="space-y-2" role="radiogroup" aria-labelledby="status-l">
          <div id="status-l" className="text-sm font-medium">Where are you now?</div>
          <div className="grid gap-2 sm:grid-cols-2">
            {statuses.map((s) => <Choice key={s.id} checked={status === s.id} onClick={() => setStatus(s.id)}>{s.label}</Choice>)}
          </div>
        </div>
        <div className="space-y-2" role="radiogroup" aria-labelledby="hours-l">
          <div id="hours-l" className="text-sm font-medium">Time you can give each week</div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {hours.map((h) => <Choice key={h} checked={weeklyHours === h} onClick={() => setWeeklyHours(h)}>{h} hours</Choice>)}
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="lang">Preferred language</Label>
          <select id="lang" className={selectCls} value={language} onChange={(e) => setLanguage(e.target.value)}>
            <option value="en">English</option>
            <option value="local" disabled>Local language (coming soon)</option>
          </select>
        </div>
        <p className="text-xs text-muted-foreground">We use these answers only to plan your path and weekly time. You can change them in Settings and delete them at any time.</p>
        <div className="flex flex-wrap gap-3">
          <Button type="submit" size="lg" className="h-11 px-6">Save and continue</Button>
        </div>
      </form>
    </div>
  );
}
