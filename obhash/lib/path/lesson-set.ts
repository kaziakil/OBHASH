// Reads and checks the set of lessons a model wrote for one skill. Format checks only: they cannot see a wrong fact.
import type { CoachStep } from "@/store/types";
import { pointsAtNothing } from "./text-rules.ts";

export type NewLesson = {
  kind: "learn" | "practice"; title: string; why: string; body: string; minutes: number;
  practice: string | null; checklist: string[]; coachSteps: CoachStep[] | null;
};

/** A web address in any form. Models make them up, so a set with one is refused. */
const WEB_ADDRESS = /https?:|www\.|\]\(|\b[a-z0-9-]+\.(com|org|net|io|dev|edu|gov|co)\b/i;

export const norm = (v: string) => v.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

class Bad extends Error {}

function text(v: unknown, what: string, min: number, max: number): string {
  // Longer texts are asked for as a list of paragraphs, which keeps line breaks out of the JSON.
  const s = (Array.isArray(v) ? v.map(String).join("\n\n") : typeof v === "string" ? v : "").replace(/\u0000/g, "").trim();
  if (s.length < min || s.length > max) throw new Bad(`${what}: ${s.length} characters`);
  return s;
}

/** The model's time estimate, also when written as "10 min". It is only an estimate, so a missing one is filled in. */
function minutes(v: unknown, min: number, max: number, usual: number): number {
  const n = parseInt(String(v).replace(/^\D+/, ""), 10);
  return n > 0 ? Math.min(max, Math.max(min, n)) : usual;
}

const record = (v: unknown) => (v && typeof v === "object" ? v : {}) as Record<string, unknown>;

/** 2 lessons and 1 practice task, or why the reply can't be used */
export function readLessonSet(reply: string, skillName: string): { lessons: NewLesson[] } | { problem: string } {
  const start = reply.indexOf("{"), end = reply.lastIndexOf("}");
  if (start === -1 || end <= start) return { problem: "no JSON" };
  let raw: Record<string, unknown>;
  try { raw = record(JSON.parse(reply.slice(start, end + 1))); } catch { return { problem: "broken JSON" }; }
  try {
    const list = Array.isArray(raw.lessons) ? raw.lessons : [];
    if (list.length !== 2) throw new Bad(`${list.length} lessons`);
    const learn = list.map((v): NewLesson => {
      const l = record(v);
      // Asked for as fields of their own: inside the body, models often leave them out.
      const part = (v: unknown, name: string) => `${name}: ${text(v, name, 30, 1500).replace(new RegExp(`^${name}:\\s*`, "i"), "")}`;
      const body = [text(l.body, "body", 400, 5000), part(l.example, "Example"), part(l.mistake, "Common mistake")].join("\n\n");
      return {
        kind: "learn", title: text(l.title, "title", 5, 120), why: text(l.why, "why", 20, 400), body,
        minutes: minutes(l.minutes, 5, 30, 10), practice: null, checklist: [], coachSteps: null,
      };
    });
    const p = record(raw.practice), steps = record(p.steps);
    const checklist = (Array.isArray(p.checklist) ? p.checklist : []).map((c) => text(c, "checklist", 5, 250));
    if (checklist.length < 3 || checklist.length > 6) throw new Bad(`${checklist.length} checklist items`);
    const task: NewLesson = {
      kind: "practice", title: text(p.title, "title", 5, 120), why: text(p.why, "why", 20, 400), body: "",
      minutes: minutes(p.minutes, 10, 60, 20), practice: text(p.task, "task", 80, 3000), checklist,
      coachSteps: (["question", "hint", "explain"] as const).map((level) => ({ level, text: text(steps[level], level, 20, 2000) })),
    };
    const lessons = [...learn, task];
    if (new Set(lessons.map((l) => norm(l.title))).size !== lessons.length) throw new Bad("a title repeats");
    // The skill's own name may look like an address, e.g. "Salesforce.com".
    if (WEB_ADDRESS.test(JSON.stringify(lessons).replaceAll(skillName, ""))) throw new Bad("web address");
    if (lessons.some((l) => [l.body, l.practice ?? ""].some(pointsAtNothing))) throw new Bad("mentions a space, form, picture or table that is not there");
    return { lessons };
  } catch (e) {
    if (e instanceof Bad) return { problem: e.message };
    throw e;
  }
}
