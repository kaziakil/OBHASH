// Where the learner's speech is turned into text. Shared by the voice and video interviews. Show it before any recording.
import { Button } from "@/components/ui/button";
import type { SpeechSupport } from "@/lib/interview/use-speech";

const WHERE: Record<SpeechSupport, string> = {
  checking: "Checking if this browser can turn speech into text…",
  none: "This browser can't turn speech into text, so type your answer.",
  device: "Your speech is turned into text on this device.",
  browser: "Your browser may send your voice to its maker to turn it into text. OBHASH never receives the audio.",
};

export function SpeechWhere({ support }: { support: SpeechSupport }) {
  return <p role="status" className="text-sm text-muted-foreground">{WHERE[support]}</p>;
}

/** The question before the first recording, when the audio may leave the device */
export function SpeechChoice({ onVoice, onType, title = "Use your voice?", yes = "Use my voice", no = "Type instead", note }: {
  onVoice: () => void; onType: () => void; title?: string; yes?: string; no?: string; note?: string;
}) {
  return (
    <section aria-labelledby="speech-h" className="border border-primary bg-card p-4">
      <h2 id="speech-h" className="font-medium">{title}</h2>
      <p className="mt-1 text-sm">{WHERE.browser} {note}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button onClick={onVoice}>{yes}</Button>
        <Button variant="outline" onClick={onType}>{no}</Button>
      </div>
    </section>
  );
}
