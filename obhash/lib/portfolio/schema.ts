import { z } from "zod";

// What a work sample may hold. The form uses the same checks, so the learner sees a problem before sending.

export const MAX_ITEMS = 50;
export const MAX_SKILLS = 8;
const TOO_MANY = `Choose up to ${MAX_SKILLS} skills.`;
export const MAX_TITLE = 100;
export const MAX_SUMMARY = 1000;
export const MAX_URL = 500;
/** Longest skill name we keep */
export const MAX_SKILL_NAME = 80;

const day = (d: Date) => d.toISOString().slice(0, 10);
export const FIRST_DAY = "1950-01-01";
const notTooOld = (s: string) => s >= FIRST_DAY;
/** Not in the future. One day of room, because the learner's day can start before the UTC one. */
const isPast = (s: string) => s <= day(new Date(Date.now() + 86_400_000));

/** What is wrong with a link, or null. Only https, and no name or password hidden in the address. */
function linkProblem(s: string): string | null {
  if (!/^https:\/\//i.test(s)) return "The link must start with https://";
  let u: URL;
  try { u = new URL(s); } catch { return "This link is not complete. Example: https://example.com/my-work"; }
  return u.username || u.password ? "This link has sign-in details in it (the part before @). Take them out." : null;
}

export const itemSchema = z.object({
  title: z.string().trim().min(1, "Give your work sample a title.").max(MAX_TITLE, `Keep the title to ${MAX_TITLE} characters.`),
  summary: z.string().trim().max(MAX_SUMMARY, `Keep this to ${MAX_SUMMARY} characters.`).default(""),
  /** Skills picked from our list */
  skillIds: z.array(z.string().min(1).max(120)).max(MAX_SKILLS, TOO_MANY).default([]),
  /** Skills in the learner's words: the server matches them to our list and keeps the rest as text */
  skillNames: z.array(z.string().trim().min(1).max(MAX_SKILL_NAME)).max(MAX_SKILLS, TOO_MANY).default([]),
  date: z.iso.date("Choose the day you did this work.").refine(notTooOld, "Choose a day in 1950 or later.").refine(isPast, "Choose a day that is not in the future."),
  url: z.string().trim().max(MAX_URL, "This link is too long.").superRefine((s, ctx) => {
    const message = s && linkProblem(s);
    if (message) ctx.addIssue({ code: "custom", message });
  }).nullish().transform((s) => s || null),
}).refine((d) => d.skillIds.length + d.skillNames.length <= MAX_SKILLS, { path: ["skillIds"], message: TOO_MANY });

export type ItemInput = z.input<typeof itemSchema>;
export type ItemData = z.output<typeof itemSchema>;

const seenVersion = z.iso.datetime("Reload the page and try again.").optional();
/** A change also says which version the learner started from. Older open tabs don't send it. */
export const changeSchema = itemSchema.safeExtend({ updatedAt: seenVersion });
export type ChangeInput = z.input<typeof changeSchema>;
/** Removing says so too. Older open tabs send nothing at all. */
export const removeSchema = z.object({ updatedAt: seenVersion }).nullish();

/* ---------- Items an older version kept in the browser ---------- */

const MAX_OLD_SUMMARY = 5000;

/** The old form had no limits. Long text is kept, so an import never fails or loses words because of them. */
export const oldItemSchema = z.object({
  id: z.string().min(1).max(100),
  title: z.string(),
  summary: z.string().catch(""),
  skills: z.array(z.string()).catch([]),
  date: z.string().catch(""),
}).transform((o) => {
  const title = o.title.trim() || "Work sample";
  const long = title.length > MAX_TITLE;
  return {
    importKey: o.id,
    title: long ? `${title.slice(0, MAX_TITLE - 1)}…` : title,
    summary: (long ? `${title}\n\n${o.summary.trim()}` : o.summary.trim()).slice(0, MAX_OLD_SUMMARY),
    skillNames: o.skills.map((s) => s.trim().slice(0, MAX_SKILL_NAME)).filter(Boolean).slice(0, 30),
    date: z.iso.date().safeParse(o.date).success && notTooOld(o.date) && isPast(o.date) ? o.date : day(new Date()),
  };
});
export type OldItem = z.output<typeof oldItemSchema>;

/** Checked one by one, so a broken item doesn't stop the others */
export const importSchema = z.object({ items: z.array(z.unknown()).min(1).max(MAX_ITEMS) });
