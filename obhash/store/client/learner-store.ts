"use client";
import { useSyncExternalStore } from "react";

// The learner's own working state in Stage 1 (choices and progress), saved in the browser.
// Stage 2 moves each action to an API mutation; components keep calling the same actions.
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { withoutCvQuotes } from "@/lib/cv/consent";
import type { ProfileData, SavedResults } from "@/lib/profile/schema";
import type { AssessmentResult, AssistLevel, CvFile, CvProfile, LearnerProfile, LearnerSkill, PortfolioItem } from "@/store/types";

export interface Settings {
  publicVerification: boolean;
  employerVisibility: boolean;
  agentAccess: boolean;
}

/** Everything a learner does for one target role. Each role keeps its own copy. */
export interface RoleProgress {
  baseline: AssessmentResult | null;
  reassessment: AssessmentResult | null;
  completedModuleIds: string[];
  reflections: Record<string, string>;
  coachLevels: Record<string, AssistLevel>;
  minutesSpent: number;
}

const emptyProgress = (): RoleProgress => ({
  baseline: null, reassessment: null, completedModuleIds: [], reflections: {}, coachLevels: {}, minutesSpent: 0,
});

const pickProgress = (s: RoleProgress): RoleProgress => ({
  baseline: s.baseline, reassessment: s.reassessment, completedModuleIds: s.completedModuleIds,
  reflections: s.reflections, coachLevels: s.coachLevels, minutesSpent: s.minutesSpent,
});

interface LearnerState {
  /** The Neon Auth user this browser's data belongs to; null before the first load */
  ownerUserId: string | null;
  /** True while a profile change has not reached the database yet */
  profileUnsaved: boolean;
  /** The saved profile this browser's copy is based on; null when none was saved yet. Lets the server refuse an outdated copy. */
  savedVersion: string | null;
  /** Puts the account's saved profile (or none) in the store. Another user's data is cleared first. */
  loadProfile: (userId: string, data: ProfileData | null) => void;
  /** Puts test results saved to the account in the store. A saved result wins; a local one stays where none is saved. */
  loadResults: (results: SavedResults) => void;
  signedIn: boolean;
  /** True once the learner has given the basic profile data on /onboarding */
  onboarded: boolean;
  profile: Pick<LearnerProfile, "name" | "status" | "education" | "weeklyHours" | "language"> | null;
  /** The learner said they are 16 or older. Asked once; the server keeps the date. */
  ageConfirmed: boolean;
  confirmAge: () => void;
  /** The learner agreed that this browser may send their voice to its maker to turn it into text */
  speechToMaker: boolean;
  setSpeechToMaker: (v: boolean) => void;
  cvConsent: boolean;
  /** What the learner's CV says (jobs, education, all skills), kept to personalise advice */
  cvProfile: (CvProfile & { readAt: string }) | null;
  /** The original file, kept privately in Blob storage */
  cvFile: CvFile | null;
  confirmedSkills: LearnerSkill[];
  targetRoleId: string | null;
  /** The learner's own skill order for each role (skill ids). Changes which gaps come first, never the score. */
  skillOrder: Record<string, string[]>;
  /** Saves the order for a role, or goes back to the default order when null */
  setSkillOrder: (roleId: string, order: string[] | null) => void;
  baseline: AssessmentResult | null;
  reassessment: AssessmentResult | null;
  completedModuleIds: string[];
  reflections: Record<string, string>;
  /** Highest coach assistance used per module, for the with-AI vs without-AI record */
  coachLevels: Record<string, AssistLevel>;
  minutesSpent: number;
  /**
   * Saved progress for the roles that are not the current target.
   * The fields above (baseline … minutesSpent) always belong to targetRoleId.
   */
  progressByRole: Record<string, RoleProgress>;
  /** Work samples the learner added by hand (kept across reloads) */
  addedPortfolio: PortfolioItem[];
  addPortfolioItem: (item: PortfolioItem) => void;
  removePortfolioItem: (id: string) => void;
  /** Keeps skills that our tests don't cover, so the assistant still knows about them */
  addOtherSkills: (names: string[]) => void;
  settings: Settings;
  signIn: (profile: NonNullable<LearnerState["profile"]>) => void;
  signOut: () => void;
  /** targetRoleId is null when the learner chose "Other" and will pick a role later. */
  completeOnboarding: (profile: NonNullable<LearnerState["profile"]>, targetRoleId: string | null) => void;
  updateProfile: (p: Partial<NonNullable<LearnerState["profile"]>>) => void;
  setCvConsent: (v: boolean) => void;
  /** Withdraws CV consent: forgets the CV, and keeps the confirmed skills without the lines quoted from it */
  withdrawCv: () => void;
  setCvProfile: (p: CvProfile | null) => void;
  setCvFile: (f: CvFile | null) => void;
  setConfirmedSkills: (skills: LearnerSkill[]) => void;
  addSkill: (skill: LearnerSkill) => void;
  removeSkill: (skillId: string) => void;
  setTargetRole: (roleId: string) => void;
  setBaseline: (r: AssessmentResult | null) => void;
  setReassessment: (r: AssessmentResult) => void;
  toggleModule: (moduleId: string, minutes?: number) => void;
  setReflection: (moduleId: string, text: string) => void;
  recordCoachLevel: (moduleId: string, level: AssistLevel) => void;
  setSettings: (s: Partial<Settings>) => void;
  loadDemoProgress: () => void;
  reset: () => void;
}

const defaultSettings: Settings = {
  publicVerification: false, employerVisibility: false, agentAccess: false,
};

const initialState = {
  ownerUserId: null as string | null,
  profileUnsaved: false,
  savedVersion: null as string | null,
  signedIn: false,
  onboarded: false,
  profile: null as LearnerState["profile"],
  ageConfirmed: false,
  speechToMaker: false,
  cvConsent: false,
  cvProfile: null as LearnerState["cvProfile"],
  cvFile: null as CvFile | null,
  confirmedSkills: [] as LearnerSkill[],
  targetRoleId: null as string | null,
  skillOrder: {} as Record<string, string[]>,
  baseline: null as AssessmentResult | null,
  reassessment: null as AssessmentResult | null,
  completedModuleIds: [] as string[],
  reflections: {} as Record<string, string>,
  coachLevels: {} as Record<string, AssistLevel>,
  minutesSpent: 0,
  progressByRole: {} as Record<string, RoleProgress>,
  addedPortfolio: [] as PortfolioItem[],
  settings: defaultSettings,
};

/** Files the current role's progress away and loads the next role's (empty the first time). */
function switchRole(s: LearnerState, roleId: string): Partial<LearnerState> {
  if (s.targetRoleId === roleId) return {};
  const byRole = { ...s.progressByRole };
  if (s.targetRoleId) byRole[s.targetRoleId] = pickProgress(s);
  const next = byRole[roleId] ?? emptyProgress();
  delete byRole[roleId];
  return { targetRoleId: roleId, progressByRole: byRole, ...next };
}

const order: AssistLevel[] = ["question", "hint", "explain"];

export const useLearnerStore = create<LearnerState>()(
  persist(
    (set) => ({
      ...initialState,
      loadProfile: (userId, data) => set((s) => {
        const foreign = s.ownerUserId !== null && s.ownerUserId !== userId;
        const base: LearnerState = foreign ? { ...s, ...initialState } : s;
        if (!data) return { ...base, ownerUserId: userId, signedIn: true };
        const { targetRoleId, ...rest } = data;
        return {
          ...base, ...rest, ...(targetRoleId ? switchRole(base, targetRoleId) : {}),
          ownerUserId: userId, signedIn: true, onboarded: true, profileUnsaved: false,
        };
      }),
      loadResults: (results) => set((s) => {
        const byRole = { ...s.progressByRole };
        let current = {};
        for (const [roleId, r] of Object.entries(results)) {
          if (roleId === s.targetRoleId) {
            current = { baseline: r.baseline ?? s.baseline, reassessment: r.reassessment ?? s.reassessment };
          } else {
            const p = byRole[roleId] ?? emptyProgress();
            byRole[roleId] = { ...p, baseline: r.baseline ?? p.baseline, reassessment: r.reassessment ?? p.reassessment };
          }
        }
        return { ...current, progressByRole: byRole };
      }),
      // A returning learner keeps their saved profile; a new one starts blank and goes through onboarding.
      signIn: (profile) => set((s) => (s.onboarded && s.profile?.name ? { signedIn: true } : { signedIn: true, profile, onboarded: false })),
      signOut: () => set({ ...initialState }),
      completeOnboarding: (profile, targetRoleId) => set((s) => ({ profile, onboarded: true, ...(targetRoleId ? switchRole(s, targetRoleId) : {}) })),
      updateProfile: (p) => set((s) => ({ profile: s.profile ? { ...s.profile, ...p } : s.profile })),
      confirmAge: () => set({ ageConfirmed: true }),
      setSpeechToMaker: (v) => set({ speechToMaker: v }),
      setCvConsent: (v) => set({ cvConsent: v }),
      withdrawCv: () => set((s) => ({ cvConsent: false, cvProfile: null, cvFile: null, confirmedSkills: withoutCvQuotes(s.confirmedSkills) })),
      setCvFile: (f) => set({ cvFile: f }),
      setCvProfile: (p) => set({ cvProfile: p ? { ...p, readAt: new Date().toISOString() } : null }),
      setConfirmedSkills: (skills) => set({ confirmedSkills: skills }),
      addSkill: (skill) =>
        set((s) => (s.confirmedSkills.some((x) => x.skillId === skill.skillId) ? s : { confirmedSkills: [...s.confirmedSkills, skill] })),
      removeSkill: (skillId) => set((s) => ({ confirmedSkills: s.confirmedSkills.filter((x) => x.skillId !== skillId) })),
      setSkillOrder: (roleId, order) => set((s) => {
        const next = { ...s.skillOrder };
        if (order) next[roleId] = order; else delete next[roleId];
        return { skillOrder: next };
      }),
      setTargetRole: (roleId) => set((s) => switchRole(s, roleId)),
      addPortfolioItem: (item) => set((s) => ({ addedPortfolio: [...s.addedPortfolio, item] })),
      addOtherSkills: (names) => set((s) => {
        const base = s.cvProfile ?? { headline: "", experience: [], education: [], allSkills: [], certifications: [], languages: [], readAt: new Date().toISOString() };
        const have = new Set(base.allSkills.map((x) => x.toLowerCase()));
        return { cvProfile: { ...base, allSkills: [...base.allSkills, ...names.filter((n) => !have.has(n.toLowerCase()))] } };
      }),
      removePortfolioItem: (id) => set((s) => ({ addedPortfolio: s.addedPortfolio.filter((x) => x.id !== id) })),
      setBaseline: (r) => set({ baseline: r }),
      setReassessment: (r) => set({ reassessment: r }),
      toggleModule: (id, minutes = 0) =>
        set((s) => {
          const done = s.completedModuleIds.includes(id);
          return {
            completedModuleIds: done ? s.completedModuleIds.filter((x) => x !== id) : [...s.completedModuleIds, id],
            minutesSpent: Math.max(0, s.minutesSpent + (done ? -minutes : minutes)),
          };
        }),
      setReflection: (id, text) => set((s) => ({ reflections: { ...s.reflections, [id]: text } })),
      recordCoachLevel: (id, level) =>
        set((s) => {
          const cur = s.coachLevels[id];
          return cur && order.indexOf(cur) >= order.indexOf(level) ? s : { coachLevels: { ...s.coachLevels, [id]: level } };
        }),
      setSettings: (p) => set((s) => ({ settings: { ...s.settings, ...p } })),
      // Demo helper: lets a judge jump to the learner's state after the learning path.
      loadDemoProgress: () =>
        set({ completedModuleIds: ["m1", "m2", "m3", "m4", "m5", "m6", "m7", "m8", "m9", "m10", "m11", "m12"], minutesSpent: 760 }),
      reset: () => set({ ...initialState }),
    }),
    {
      name: "obhash-learner",
      storage: createJSONStorage(() => localStorage),
      version: 7,
      // v3 added onboarding: learners saved before it go through onboarding once.
      // v4 adds progress per role: existing progress stays with the current target role.
      // v5 adds the CV profile and the kept CV file.
      // v6 adds the learner's own skill order per role.
      // v7 drops two settings: reminders are on the account now, and there is no language choice.
      migrate: (old, version) => {
        const s = { ...(old as LearnerState) };
        if (version < 3) s.onboarded = false;
        s.progressByRole = s.progressByRole ?? {};
        s.cvProfile = s.cvProfile ?? null;
        s.cvFile = s.cvFile ?? null;
        s.skillOrder = s.skillOrder ?? {};
        if (s.settings) {
          const { publicVerification, employerVisibility, agentAccess } = s.settings;
          s.settings = { publicVerification, employerVisibility, agentAccess };
        }
        return s;
      },
    },
  ),
);

const subscribe = () => () => {};
/** Hydration-safe read: false on the server and during hydration, true after */
export function useHydrated() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
