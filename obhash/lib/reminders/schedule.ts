import { z } from "zod";

// When reminders are due. Shared by the page (preview) and the server (what is really sent).

/** All well outside the night, also when the job runs up to an hour and a half late */
export const TIMES = ["08:00", "12:00", "18:00", "20:00"] as const;
export const MAX_DAYS = 3;

const isTimeZone = (tz: string) => { try { new Intl.DateTimeFormat("en", { timeZone: tz }); return true; } catch { return false; } };

export const scheduleSchema = z.object({
  /** 0 is Sunday */
  days: z.array(z.number().int().min(0).max(6)).min(1).max(MAX_DAYS).refine((d) => new Set(d).size === d.length),
  time: z.enum(TIMES),
  timeZone: z.string().max(60).refine(isTimeZone),
});
export type Schedule = z.infer<typeof scheduleSchema>;

/** The clock in a time zone at one moment, written as if it were UTC */
function wallClock(at: number, timeZone: string): number {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
    timeZone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric",
  }).formatToParts(at).map((x) => [x.type, Number(x.value)]));
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
}

/** The first due moment after `after` */
export function nextReminder({ days, time, timeZone }: Schedule, after: Date): Date {
  const [h, m] = time.split(":").map(Number);
  const today = new Date(wallClock(after.getTime(), timeZone));
  for (let i = 0; i <= 8; i++) {
    const wanted = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + i, h, m);
    if (!days.includes(new Date(wanted).getUTCDay())) continue;
    // Twice, because the offset can differ between the guess and the answer when the clocks change.
    let at = wanted - (wallClock(wanted, timeZone) - wanted);
    at = wanted - (wallClock(at, timeZone) - at);
    if (at > after.getTime()) return new Date(at);
  }
  throw new Error("No day chosen");
}
