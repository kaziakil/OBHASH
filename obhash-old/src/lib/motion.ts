"use client";

import { useSyncExternalStore } from "react";

export const MOTION_DURATION = {
  fast: 0.15,
  base: 0.25,
  reveal: 0.6,
  chart: 1.3,
} as const;

export const MOTION_EASE = [0.2, 0.8, 0.2, 1] as const;
export const STAGGER_STEP = 0.05;

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";
const STORAGE_KEY = "obhash_reduce_effects";
const MOTION_EVENT = "obhash:motion-pref-change";

function subscribeMotion(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia?.(REDUCED_QUERY);
  mq?.addEventListener("change", callback);
  window.addEventListener("storage", callback);
  window.addEventListener(MOTION_EVENT, callback);
  return () => {
    mq?.removeEventListener("change", callback);
    window.removeEventListener("storage", callback);
    window.removeEventListener(MOTION_EVENT, callback);
  };
}

function getMotionSnapshot(): string {
  if (typeof window === "undefined") return "0:0";
  const sys = window.matchMedia?.(REDUCED_QUERY)?.matches ? "1" : "0";
  let low = "0";
  try {
    low = localStorage.getItem(STORAGE_KEY) === "true" ? "1" : "0";
  } catch {
    low = "0";
  }
  return `${sys}:${low}`;
}

function getMotionServerSnapshot(): string {
  return "0:0";
}

export function setReduceEffectsPreference(enabled: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEY, enabled ? "true" : "false");
    if (typeof document !== "undefined") {
      document.documentElement.dataset.reduceEffects = enabled ? "true" : "false";
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(MOTION_EVENT));
    }
  } catch {
    // Ignore storage errors
  }
}

export function useMotionPreference(): {
  reduced: boolean;
  reduceEffects: boolean;
  setReduceEffects: (enabled: boolean) => void;
} {
  const snap = useSyncExternalStore(
    subscribeMotion,
    getMotionSnapshot,
    getMotionServerSnapshot
  );
  const [sys, low] = snap.split(":");
  const reduceEffects = low === "1";
  const reduced = sys === "1" || reduceEffects;

  return {
    reduced,
    reduceEffects,
    setReduceEffects: setReduceEffectsPreference,
  };
}
