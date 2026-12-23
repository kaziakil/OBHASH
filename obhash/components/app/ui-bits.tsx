import { cn, langOf } from "@/lib/utils";

/** The page heading: where focus goes when the control just used is gone. */
export const PAGE_TITLE_ID = "page-title";

export function PageHeader({ eyebrow, title, intro, actions }: { eyebrow?: string; title: string; intro?: string; actions?: React.ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        {eyebrow && <p className="text-xs font-medium uppercase tracking-wide text-primary">{eyebrow}</p>}
        <h1 id={PAGE_TITLE_ID} tabIndex={-1} className="font-heading outline-none text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        {intro && <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{intro}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

/** Another name for a role, marked with its language. */
export function OtherName({ name }: { name: string }) {
  return <>also called <span lang={langOf(name)}>{name}</span></>;
}

export function Stat({ label, value, note, className }: { label: string; value: React.ReactNode; note?: string; className?: string }) {
  return (
    <div className={cn("border bg-card p-4", className)}>
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-1 font-heading text-2xl font-semibold">{value}</div>
      {note && <div className="mt-0.5 text-xs text-muted-foreground">{note}</div>}
    </div>
  );
}

export function ScoreRing({ value, size = 140, label = "/ 100" }: { value: number; size?: number; label?: string }) {
  const r = size / 2 - 10;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative inline-flex" style={{ width: size, height: size }} role="img" aria-label={`Score ${value} ${label}`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={10} className="stroke-muted" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={10} strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} className="stroke-primary transition-all duration-700" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-heading text-4xl font-semibold">{value}</span>
        <span className="text-xs text-muted-foreground">{label}</span>
      </div>
    </div>
  );
}

export function DemoBadge({ children = "Demo" }: { children?: React.ReactNode }) {
  return <span className="inline-block border border-dashed border-muted-foreground/50 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">{children}</span>;
}

export function Bar({ value, label, className }: { value: number; label: string; className?: string }) {
  return (
    <div className={cn("h-2 w-full bg-muted", className)} role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full bg-primary" style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}
