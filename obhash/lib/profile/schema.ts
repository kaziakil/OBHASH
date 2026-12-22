import { z } from "zod";
import type { AssessmentResult } from "@/store/types";

// What the browser may save about a learner's profile. Shared by the API route and the sync code.
const text = (max: number) => z.string().max(max);

export const profileSchema = z.object({
  profile: z.object({
    name: z.string().trim().min(1).max(120),
    status: z.enum(["student", "graduate", "working", "switching"]),
    education: text(120),
    weeklyHours: z.number().int().min(0).max(80),
    language: text(10),
  }),
  targetRoleId: text(80).nullable(),
  cvConsent: z.boolean(),
  /** "I am 16 or older". Optional: a page opened before this existed leaves it out, and the saved date stays. */
  ageConfirmed: z.boolean().optional(),
  cvProfile: z.object({
    headline: text(300),
    /** No longer read from CVs. Older profiles can still have one until the learner removes it. */
    location: text(200).optional(),
    experience: z.array(z.object({ title: text(300), company: text(300), start: text(60), end: text(60), summary: text(2000) })).max(60),
    education: z.array(z.object({ degree: text(300), school: text(300), year: text(60) })).max(40),
    allSkills: z.array(text(200)).max(400),
    certifications: z.array(text(300)).max(100),
    languages: z.array(text(100)).max(60),
    readAt: text(40),
  }).nullable(),
  cvFile: z.object({
    pathname: z.string().regex(/^cvs\/[a-z0-9-]{8,64}\/cv-[A-Za-z0-9]+\.(pdf|docx|txt)$/),
    name: text(200),
    size: z.number().int().min(0),
    type: text(120),
    uploadedAt: text(40),
  }).nullable(),
  /** The learner's own skill order per role. Optional: a page opened before this existed leaves it out, and the saved order stays. */
  skillOrder: z.record(z.string().min(1).max(120), z.array(z.string().min(1).max(120)).max(30)).optional()
    .refine((o) => !o || Object.keys(o).length <= 300, "Too many roles"),
  /** The saved profile this copy is based on (profileVersion). Left out by a new profile and by pages opened before this existed. */
  version: text(80).nullish(),
  confirmedSkills: z.array(z.object({
    skillId: z.string().min(1).max(80),
    confidence: z.enum(["high", "check"]),
    evidence: text(1000),
  })).max(300).refine((list) => new Set(list.map((s) => s.skillId)).size === list.length, "Duplicate skill"),
});

export type ProfileData = z.infer<typeof profileSchema>;

/** Test results saved to the account, by role id. Read only: they are written when a test is scored, never by the profile PUT. */
export type SavedResults = Record<string, { baseline: AssessmentResult | null; reassessment: AssessmentResult | null }>;
/** What GET /api/profile returns. */
export type SavedProfile = ProfileData & { version: string; results: SavedResults; /** The CV consent has no date, or was given to an older wording: ask again */ askConsent: boolean };
