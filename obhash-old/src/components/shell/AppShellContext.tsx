"use client";

import React, { createContext, useContext, useState } from "react";
import type { AssistanceMode } from "@/core/types";

interface AppShellContextValue {
  hasUnsavedWork: boolean;
  setHasUnsavedWork: (val: boolean) => void;
  activityProgress: number;
  setActivityProgress: (val: number) => void;
  activityMode: AssistanceMode;
  setActivityMode: (mode: AssistanceMode) => void;
}

const AppShellContext = createContext<AppShellContextValue | null>(null);

export function AppShellProvider({ children }: { children: React.ReactNode }) {
  const [hasUnsavedWork, setHasUnsavedWork] = useState(false);
  const [activityProgress, setActivityProgress] = useState(8);
  const [activityMode, setActivityMode] = useState<AssistanceMode>("independent");

  return (
    <AppShellContext.Provider
      value={{
        hasUnsavedWork,
        setHasUnsavedWork,
        activityProgress,
        setActivityProgress,
        activityMode,
        setActivityMode,
      }}
    >
      {children}
    </AppShellContext.Provider>
  );
}

export function useAppShell(): AppShellContextValue {
  const ctx = useContext(AppShellContext);
  if (!ctx) {
    return {
      hasUnsavedWork: false,
      setHasUnsavedWork: () => {},
      activityProgress: 8,
      setActivityProgress: () => {},
      activityMode: "independent",
      setActivityMode: () => {},
    };
  }
  return ctx;
}
