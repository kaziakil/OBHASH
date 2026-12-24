"use client";

import { Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { focusSoon } from "@/lib/focus-soon";
import { useWebcamCheck, useWebcamChoice } from "@/lib/assessment/use-webcam-check";
import { WEBCAM_CHECK_OPEN, type FaceProblem } from "@/lib/assessment/webcam";

const NOTE_ID = "webcam-note";
const TELL: Record<FaceProblem, string> = {
  none: "We can't see your face. If you are still here, move into view of the camera. This does not change your score.",
  many: "We can see more than one face. Please take the test alone. This does not change your score.",
};

/** The choice before a test. Off unless the learner turns it on. */
export const WebcamOptIn = () => (WEBCAM_CHECK_OPEN ? <OptIn /> : null);

function OptIn() {
  const { on, asking, problem, change } = useWebcamChoice();
  return (
    <section aria-labelledby="webcam-title" className="my-6 border bg-card p-4 text-sm">
      <h2 id="webcam-title" className="font-semibold">Webcam check (optional)</h2>
      <p id="webcam-about" className="mt-2 text-muted-foreground">
        During the test, your browser counts the faces in view every few seconds. It reminds you if you are out of view or not alone. Nothing is recorded, saved or sent, and it never changes your score. The test works the same without it.
      </p>
      <label className="mt-3 flex w-fit cursor-pointer items-center gap-2 font-medium">
        <input type="checkbox" checked={on || asking} onChange={(e) => void change(e.target.checked)} aria-describedby="webcam-about" className="size-4 accent-primary" />
        Turn on the webcam check for this test
      </label>
      <p role="status" className="mt-2 text-muted-foreground">
        {asking ? "Waiting for your camera. If your browser asks, allow it." : on ? "The webcam check is on. Your camera starts with the test." : problem && `${problem} You can take the test without it.`}
      </p>
    </section>
  );
}

/** The note during a test, only for a learner who turned the check on. `active`: the test is running, not handed in. */
export const WebcamNote = ({ active }: { active: boolean }) => (WEBCAM_CHECK_OPEN ? <Note active={active} /> : null);

function Note({ active }: { active: boolean }) {
  const { on, camera, tell, ended, turnOff } = useWebcamCheck(active);
  if (!active || (!on && !ended)) return null;
  return (
    <div id={NOTE_ID} tabIndex={-1} className="mb-4 text-sm outline-none">
      {on && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground">
          <Camera className="size-4" aria-hidden />
          <span>{camera ? "Your camera is on. Nothing is recorded or sent." : "Starting the webcam check…"}</span>
          <Button variant="outline" size="sm" aria-label="Turn off the webcam check" onClick={() => { turnOff(); focusSoon(NOTE_ID); }}>Turn off</Button>
        </div>
      )}
      {/* Here before any message, so that a screen reader reads a new message once. The text only changes when the message does. */}
      <div aria-live="polite" aria-atomic="true">
        {on && tell ? <p className="mt-2 border border-primary/40 bg-primary/5 p-3">{TELL[tell]}</p> : !on && ended && <p className="text-muted-foreground">{ended} Your test goes on as normal.</p>}
      </div>
    </div>
  );
}
