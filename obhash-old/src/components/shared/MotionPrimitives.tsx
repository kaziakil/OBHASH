'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useMotionPreference } from '@/lib/motion';

export function usePrefersReducedMotion(): boolean {
  return useMotionPreference().reduced;
}

interface RevealOnScrollProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}

export function RevealOnScroll({ children, className = '', delayMs = 0 }: RevealOnScrollProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const reducedMotion = usePrefersReducedMotion();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (reducedMotion) return;
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      const id = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(id);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [reducedMotion]);

  const isShown = reducedMotion || visible;

  return (
    <div
      ref={ref}
      data-visible={isShown ? 'true' : 'false'}
      style={delayMs > 0 && !reducedMotion ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={`motion-reveal ${className}`.trim()}
    >
      {children}
    </div>
  );
}

interface StaggerItemProps {
  children: React.ReactNode;
  index: number;
  stepMs?: number;
  className?: string;
}

export function StaggerItem({ children, index, stepMs = 55, className = '' }: StaggerItemProps) {
  const reducedMotion = usePrefersReducedMotion();
  const delay = Math.min(index * stepMs, 330);

  return (
    <div
      style={!reducedMotion && delay > 0 ? { animationDelay: `${delay}ms` } : undefined}
      className={`${reducedMotion ? '' : 'motion-fade-up'} ${className}`.trim()}
    >
      {children}
    </div>
  );
}

interface TabPanelTransitionProps {
  panelKey: string;
  children: React.ReactNode;
  className?: string;
}

export function TabPanelTransition({ panelKey, children, className = '' }: TabPanelTransitionProps) {
  const reducedMotion = usePrefersReducedMotion();

  return (
    <div
      key={panelKey}
      className={`${reducedMotion ? '' : 'motion-panel-swap'} ${className}`.trim()}
    >
      {children}
    </div>
  );
}

interface AnimatedProgressBarProps {
  percent: number;
  barClassName?: string;
  trackClassName?: string;
  label?: string;
}

export function AnimatedProgressBar({
  percent,
  barClassName = 'bg-[var(--brand-primary)]',
  trackClassName = 'bg-slate-200 dark:bg-zinc-800',
  label,
}: AnimatedProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const reducedMotion = usePrefersReducedMotion();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const displayPercent = reducedMotion || mounted ? clamped : 0;

  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={`h-2 w-full overflow-hidden rounded-full ${trackClassName}`}
    >
      <div
        className={`h-full rounded-full transition-[width] duration-500 ease-[var(--ease-standard)] ${barClassName}`}
        style={{ width: `${displayPercent}%` }}
      />
    </div>
  );
}

interface CollapsiblePanelProps {
  open: boolean;
  children: React.ReactNode;
  className?: string;
}

export function CollapsiblePanel({ open, children, className = '' }: CollapsiblePanelProps) {
  return (
    <div
      data-open={open ? 'true' : 'false'}
      aria-hidden={!open}
      className={`motion-collapsible ${className}`.trim()}
    >
      <div>{children}</div>
    </div>
  );
}
