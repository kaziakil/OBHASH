// One recorded answer in the video interview: play it, or save it to the device. It is never uploaded.
import { DownloadIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import type { Take } from "@/lib/interview/use-recorder";

export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export function TakePlayer({ take, n, note }: { take: Take; n: number; note: string }) {
  return (
    <div className="mt-2 max-w-md space-y-2">
      <p className="text-sm font-medium">Your recording ({clock(take.seconds)})</p>
      <video src={take.url} aria-label={`Your recorded answer to question ${n + 1}`} controls playsInline className="aspect-video w-full bg-black" />
      <a href={take.url} download={take.fileName} className={buttonVariants({ variant: "outline", size: "sm" })}>
        <DownloadIcon aria-hidden /> Download<span className="sr-only"> your answer to question {n + 1}</span>
      </a>
      <p className="text-xs text-muted-foreground">{note}</p>
    </div>
  );
}
