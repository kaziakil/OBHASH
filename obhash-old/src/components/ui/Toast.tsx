"use client";

import React, { createContext, useCallback, useContext, useState } from "react";

export type ToastVariant = "independent" | "ai_assisted" | "accent";

interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  showToast: (message: string, variant?: ToastVariant) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const VARIANT_CLASSES: Record<ToastVariant, string> = {
  independent:
    "border-[var(--ai-independent)]/50 bg-[var(--ai-bg)]/95 text-[var(--ai-independent)]",
  ai_assisted:
    "border-[var(--ai-assisted)]/50 bg-[var(--ai-bg)]/95 text-[var(--ai-assisted)]",
  accent:
    "border-[var(--ai-accent)]/50 bg-[var(--ai-bg)]/95 text-[var(--ai-text)]",
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback((message: string, variant: ToastVariant = "accent") => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, variant }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-20 min-[860px]:bottom-6 right-4 z-50 flex flex-col gap-2 pointer-events-none max-w-sm"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`pointer-events-auto rounded-full border backdrop-blur-xl px-4 py-2 text-xs font-bold shadow-2xl motion-panel-swap ${VARIANT_CLASSES[t.variant]}`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return { showToast: () => {} };
  }
  return ctx;
}
