"use client";

import { useState } from "react";
import { MicIcon, SquareIcon } from "lucide-react";
import { ANSWER_ID, InterviewConversation } from "@/components/app/interview/conversation";
import { RetryNews } from "@/components/app/interview/retry-news";
import { SpeechChoice, SpeechWhere } from "@/components/app/interview/speech-notice";
import { InterviewStart } from "@/components/app/interview/start";
import { InterviewModes } from "@/components/app/interview-modes";
import { PageHeader } from "@/components/app/ui-bits";
import { Button } from "@/components/ui/button";
import { focusSoon } from "@/lib/focus-soon";
import { useOwnMicLevel } from "@/lib/interview/use-mic-level";
import { useSpeech, type Speech, type SpeechEnd } from "@/lib/interview/use-speech";
import { useLearnerStore } from "@/store/client/learner-store";
import { useInterviewRun, type InterviewRun } from "@/store/queries";

const RECORD_ID = "record-answer";
const ENDED: Record<SpeechEnd, string> = {
  asked: "Recording stopped. Check your words, then send your answer.",
  itself: "Recording stopped. Press Record more to go on.",
  silent: "Recording stopped. We didn't hear anything. Try again, or type your answer.",
};

export default function VoiceInterviewPage() {
  const { targetRoleId } = useLearnerStore();
  const run = useInterviewRun(targetRoleId, "voice");
  return (
    <div className="w-full">
      <PageHeader
        eyebrow="Mock interview"
        title="Voice mock interview"
        intro="Answer out loud or type. Practice only: it does not count toward your AI-free score."
        actions={<InterviewModes active="voice" />}
      />
      {run.session
        ? <Conversation key={run.session.id} run={run} />
        : (
          <InterviewStart run={run} roleId={targetRoleId} mode="voice">
            <p className="mt-3 text-sm">Practice alone, so that nobody else is recorded. You see your words as text and can fix them before you send. You can type any answer instead.</p>
          </InterviewStart>
        )}
    </div>
  );
}

function Conversation({ run }: { run: InterviewRun }) {
  const speech = useSpeech();
  const [typing, setTyping] = useState(false);
  const canSpeak = !typing && (speech.support === "device" || speech.support === "browser");
  return (
    <>
      <InterviewConversation
        run={run} focusQuestion={!typing && speech.support !== "none"}
        draft={{ text: speech.text, setText: speech.setText, clear: speech.reset, locked: speech.active, delivery: speech.delivery }}
        placeholder={canSpeak && !speech.needsConsent ? "Your words appear here. You can also type." : "Type your answer. Aim for 3 to 5 sentences."}
      >
        <Recorder speech={speech} busy={Boolean(run.current?.busy)} typing={typing} onTyping={setTyping} />
      </InterviewConversation>
      <RetryNews news={run.news} quiet={speech.active} />
    </>
  );
}

/** "Record answer" with everything around it: the choice about the browser's maker, the level and what went wrong. */
function Recorder({ speech, busy, typing, onTyping }: { speech: Speech; busy: boolean; typing: boolean; onTyping: (typing: boolean) => void }) {
  const { support, status, active } = speech;
  const recorded = speech.seconds > 0;
  const type = () => { onTyping(true); focusSoon(ANSWER_ID); };

  if (support === "checking" || support === "none") return <div className="mb-4"><SpeechWhere support={support} /></div>;
  if (typing) {
    return (
      <div className="mb-4">
        <Button variant="outline" size="sm" disabled={busy} focusableWhenDisabled onClick={() => { onTyping(false); focusSoon(RECORD_ID); }}><MicIcon /> Use my voice</Button>
      </div>
    );
  }
  return (
    <div className="mb-4 space-y-3">
      {/* Always here, so that a screen reader hears each change */}
      <p role="alert" className="text-sm text-destructive empty:hidden">{speech.error}</p>
      {speech.needsConsent ? (
        <SpeechChoice onVoice={() => { speech.agree(); focusSoon(RECORD_ID); }} onType={type} />
      ) : (
        <>
          <SpeechWhere support={support} />
          <div className="flex flex-wrap items-center gap-2">
            {/* One button that changes, so keyboard focus stays on it */}
            <Button id={RECORD_ID} variant={active ? "destructive" : "default"} disabled={busy || status === "stopping"} focusableWhenDisabled onClick={active ? speech.stop : speech.start}>
              {active ? <SquareIcon /> : <MicIcon />} {status === "stopping" ? "Finishing…" : active ? "Stop recording" : recorded ? "Record more" : "Record answer"}
            </Button>
            {!active && recorded && <Button variant="outline" disabled={busy} onClick={() => { speech.reset(); focusSoon(RECORD_ID); }}>Start again</Button>}
            {!active && <Button variant="ghost" disabled={busy} onClick={type}>Type instead</Button>}
            {status === "listening" && <MicBar />}
          </div>
        </>
      )}
      <p role="status" className="text-sm empty:hidden">
        {status === "starting" ? "Waiting for your microphone. If your browser asks, allow it."
          : status === "listening" ? "Recording. Speak now." : status === "idle" && speech.ended ? ENDED[speech.ended] : ""}
      </p>
    </div>
  );
}

/** Moves with the real voice. Hidden when the level can't be read. */
function MicBar() {
  const level = useOwnMicLevel(true);
  if (level === null) return null;
  return (
    <div className="h-2 min-w-32 flex-1 bg-muted" role="meter" aria-label="Microphone level" aria-valuemin={0} aria-valuemax={100} aria-valuenow={level}>
      <div className="h-full bg-primary" style={{ width: `${level}%` }} />
    </div>
  );
}
