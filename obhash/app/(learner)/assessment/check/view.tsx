"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, ClipboardPaste, EyeOff, Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { DemoBadge, PageHeader } from "@/components/app/ui-bits";
import { useHydrated, useLearnerStore } from "@/store/client/learner-store";
import { useRole } from "@/store/queries";

const signals = [
  { icon: Lock, label: "AI coach and hints", tag: "Locked" },
  { icon: EyeOff, label: "Leaving this tab or window", tag: "Counted" },
  { icon: ClipboardPaste, label: "Pasting text into answers", tag: "Counted" },
  { icon: Camera, label: "Webcam: one person in frame", tag: "Optional" },
];

export default function IntegrityCheckPage() {
  const router = useRouter();
  const hydrated = useHydrated();
  const { targetRoleId, confirmedSkills } = useLearnerStore();
  const role = useRole(targetRoleId ?? "");
  const [webcam, setWebcam] = useState(false);
  const [note, setNote] = useState("");
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    if (!hydrated) return;
    if (!targetRoleId) router.replace("/roles?from=test");
    else if (!confirmedSkills.length) router.replace("/cv?from=test");
  }, [hydrated, targetRoleId, confirmedSkills.length, router]);

  async function start() {
    setStarting(true);
    let ok = false;
    if (webcam) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        // Frames are never read or sent anywhere; the camera is released straight away.
        stream.getTracks().forEach((t) => t.stop());
        ok = true;
      } catch {
        setNote("The webcam could not start, so your result will be marked \"webcam not used\".");
      }
    }
    sessionStorage.setItem("obhash-webcam", webcam ? "1" : "0");
    sessionStorage.setItem("obhash-webcam-ok", ok ? "1" : "0");
    router.push("/assessment");
  }

  if (!hydrated || !targetRoleId || !confirmedSkills.length) return null;

  return (
    <div className="w-full">
      <PageHeader
        eyebrow={`Before your baseline${role.data ? ` · ${role.data.title}` : ""}`}
        title="Integrity check"
        intro="Your score is only worth something if it is clearly your own work. Here is exactly what we check during the test. Nothing here fails you on its own; it is shown next to your score."
      />
      <section aria-labelledby="rec" className="border bg-card">
        <h2 id="rec" className="border-b p-4 text-sm font-semibold">What we record</h2>
        <ul>
          {signals.map((s) => (
            <li key={s.label} className="flex items-center justify-between gap-3 border-b p-4 text-sm last:border-b-0">
              <span className="flex items-center gap-2"><s.icon className="size-4 text-muted-foreground" aria-hidden />{s.label}</span>
              <Badge variant="secondary">{s.tag}</Badge>
            </li>
          ))}
        </ul>
        <p className="p-4 pt-0 text-sm text-muted-foreground">
          Webcam frames are processed in your browser and never uploaded. We keep only a count of how many faces were seen, with times. No recording, no emotion scoring. Flags never fail you automatically.
        </p>
      </section>

      <section className="mt-4 border bg-card p-4">
        <div className="flex items-start gap-3">
          <Checkbox id="webcam" checked={webcam} onCheckedChange={(v) => setWebcam(v === true)} className="mt-0.5" />
          <div>
            <Label htmlFor="webcam" className="font-medium">Use the webcam check</Label>
            <p className="mt-1 text-sm text-muted-foreground">
              {webcam ? "Your browser will ask for camera access when you start." : "Off: your result is marked \"webcam not used\"."}
            </p>
          </div>
          <span className="ml-auto"><DemoBadge /></span>
        </div>
        {note && <p role="status" className="mt-3 text-sm text-muted-foreground">{note}</p>}
      </section>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Button size="lg" onClick={start} disabled={starting}>I understand, start the test</Button>
        <span className="text-sm text-muted-foreground">After the test you will see every signal we recorded.</span>
      </div>
    </div>
  );
}
