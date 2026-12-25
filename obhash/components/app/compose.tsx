"use client";

import { useEffect, useRef } from "react";

/** Keydown handler for a textarea: Ctrl+Enter (⌘+Enter on Mac) sends, plain Enter keeps a new line. */
export function sendOnCtrlEnter(send: () => void) {
  return (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      send();
    }
  };
}

/** Small hint shown next to a send button. */
export function ShortcutHint() {
  return (
    <span className="text-xs text-muted-foreground">
      or press <kbd className="border bg-muted px-1 font-mono text-[11px]">Ctrl</kbd> + <kbd className="border bg-muted px-1 font-mono text-[11px]">Enter</kbd>
    </span>
  );
}

/**
 * When `count` grows, scrolls the returned element into view (bottom edge)
 * and optionally focuses `focusRef`, so the newest question and the answer box stay on screen.
 */
export function useScrollToLatest<T extends HTMLElement>(count: number, focusRef?: React.RefObject<HTMLTextAreaElement | null>) {
  const ref = useRef<T>(null);
  const prev = useRef(count);
  useEffect(() => {
    if (count > prev.current) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      // wait one frame so the new item (and its enter animation) has been laid out
      requestAnimationFrame(() => {
        ref.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "end" });
        focusRef?.current?.focus({ preventScroll: true });
      });
    }
    prev.current = count;
  }, [count, focusRef]);
  return ref;
}

/** For "Try again" on a page that is replaced as a whole, with its title: moves focus to the main area, which stays. */
export function focusMain() {
  requestAnimationFrame(() => {
    const main = document.getElementById("main");
    if (!main) return;
    main.tabIndex = -1;
    main.focus();
  });
}

/**
 * Moves focus to the returned element when `view` changes, not on the first render.
 * For steps that replace each other: the button just pressed is gone, so keyboard focus would be lost.
 */
export function useFocusOnChange<T extends HTMLElement>(view: string) {
  const ref = useRef<T>(null);
  const prev = useRef(view);
  useEffect(() => {
    if (prev.current === view) return;
    prev.current = view;
    ref.current?.focus();
  }, [view]);
  return ref;
}
