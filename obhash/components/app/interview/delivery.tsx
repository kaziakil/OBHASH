// How the learner spoke: length, pace and filler words. Shared by the voice and video interviews. Never part of the score.
import { Stat } from "@/components/app/ui-bits";
import { MIN_PACE_SECONDS, paceOf, totalDelivery } from "@/lib/interview/delivery";
import type { InterviewItem } from "@/store/queries/interview";
import type { InterviewDelivery } from "@/store/types";

const length = (seconds: number) => {
  const s = Math.max(1, Math.round(seconds)), m = Math.floor(s / 60);
  return m ? `${m} min ${s % 60} s` : `${s} s`;
};
const paceText = (d: InterviewDelivery) => {
  const pace = paceOf(d);
  return pace === null ? `not shown under ${MIN_PACE_SECONDS} seconds` : `${pace} words a minute`;
};

/** For a screen reader announcement */
export const deliveryAsText = (d: InterviewDelivery) => `You spoke for ${length(d.seconds)}. Pace: ${paceText(d)}. Filler words we heard: ${d.fillers}.`;

/** Under one spoken answer. Shows nothing for a typed answer. */
export function DeliveryFacts({ delivery: d }: { delivery?: InterviewDelivery }) {
  if (!d) return null;
  return (
    <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1 border-t pt-2 text-xs text-muted-foreground">
      {[["Speaking time", length(d.seconds)], ["Pace", paceText(d)], ["Filler words we heard", d.fillers]].map(([name, value]) => (
        <div key={name} className="flex gap-1"><dt>{name}:</dt><dd className="font-medium text-foreground">{value}</dd></div>
      ))}
    </dl>
  );
}

/** For the interview summary: all spoken answers together. Shows nothing when every answer was typed. */
export function DeliverySummary({ items }: { items: InterviewItem[] }) {
  const all = totalDelivery(items.map((i) => i.turn?.delivery ?? i.given?.delivery));
  if (!all) return null;
  const pace = paceOf(all);
  return (
    <section aria-labelledby="speaking-h">
      <h3 id="speaking-h" className="font-medium">How you spoke</h3>
      <div className="mt-2 grid gap-3 sm:grid-cols-3">
        <Stat label="Spoken answers" value={`${all.answers} of ${items.length}`} note={`${length(all.seconds)} of speaking`} />
        <Stat label="Average pace" value={pace ?? "Not shown"} note={pace === null ? `Speak for at least ${MIN_PACE_SECONDS} seconds to see it` : "words a minute"} />
        <Stat label="Filler words we heard" value={all.fillers} note="um, uh, erm, you know, basically" />
      </div>
      <p className="mt-2 text-xs text-muted-foreground">These numbers never change your score. Your browser may leave out some filler words.</p>
    </section>
  );
}
