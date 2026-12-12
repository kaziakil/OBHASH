"use client";

// The learner's own working state in Stage 1 (choices and progress), saved in the browser.
// Stage 2 moves each action to an API mutation; components keep calling the same actions.
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { LearnerSkill } from "@/store/types";

interface LearnerState {
  confirmedSkills: LearnerSkill[];
  targetRoleId: string | null;
  completedModuleIds: string[];
  setConfirmedSkills: (skills: LearnerSkill[]) => void;
  removeSkill: (skillId: string) => void;
  setTargetRole: (roleId: string) => void;
  toggleModule: (moduleId: string) => void;
  reset: () => void;
}

const initialState = {
  confirmedSkills: [] as LearnerSkill[],
  targetRoleId: null as string | null,
  completedModuleIds: [] as string[],
};

export const useLearnerStore = create<LearnerState>()(
  persist(
    (set) => ({
      ...initialState,
      setConfirmedSkills: (skills) => set({ confirmedSkills: skills }),
      removeSkill: (skillId) =>
        set((state) => ({ confirmedSkills: state.confirmedSkills.filter((s) => s.skillId !== skillId) })),
      setTargetRole: (roleId) => set({ targetRoleId: roleId }),
      toggleModule: (moduleId) =>
        set((state) => ({
          completedModuleIds: state.completedModuleIds.includes(moduleId)
            ? state.completedModuleIds.filter((id) => id !== moduleId)
            : [...state.completedModuleIds, moduleId],
        })),
      reset: () => set(initialState),
    }),
    { name: "obhash-learner", storage: createJSONStorage(() => localStorage), version: 1 },
  ),
);
