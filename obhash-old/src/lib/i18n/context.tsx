"use client";

import React, { createContext, useContext, useSyncExternalStore } from "react";
import { getDictionary, type SupportedLanguage } from "./dictionary";

interface LanguageContextValue {
  lang: SupportedLanguage;
  setLang: (lang: SupportedLanguage) => void;
  toggleLang: () => void;
  dict: ReturnType<typeof getDictionary>;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

const STORAGE_KEY = "obhash_lang";
const listeners = new Set<() => void>();

function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

function getSnapshot(): SupportedLanguage {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "en" || saved === "bn") {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return "en";
}

function getServerSnapshot(): SupportedLanguage {
  return "en";
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const lang = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const setLang = (next: SupportedLanguage) => {
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore
    }
    listeners.forEach((l) => l());
  };

  const toggleLang = () => {
    setLang(lang === "en" ? "bn" : "en");
  };

  const dict = getDictionary(lang);

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, dict }}>
      <div
        lang={lang}
        style={lang === "bn" ? { lineHeight: 1.7 } : undefined}
        className={`flex-1 flex flex-col ${lang === "bn" ? "leading-[1.7]" : ""}`.trim()}
      >
        {children}
      </div>
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      lang: "en",
      setLang: () => {},
      toggleLang: () => {},
      dict: getDictionary("en"),
    };
  }
  return ctx;
}
