import Image from "next/image";
import Link from "next/link";

const sections = [
  { href: "/docs#problem", label: "The problem" },
  { href: "/docs#solution", label: "What OBHASH does" },
  { href: "/docs#data", label: "Data sources" },
  { href: "/docs#ai", label: "AI usage" },
  { href: "/docs#scoring", label: "Scoring method" },
  { href: "/docs#responsible", label: "Responsible AI" },
  { href: "/docs#status", label: "Real today vs planned" },
  { href: "/docs/architecture", label: "Architecture" },
];

export default function DocsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b bg-background px-4">
        <Link href="/"><Image src="/brand/obhash-logo-primary.svg" alt="OBHASH SkillBridge" width={130} height={26} /></Link>
        <div className="flex gap-4 text-sm">
          <Link href="/" className="hover:underline">Home</Link>
          <Link href="/sign-in" className="font-medium text-primary hover:underline">Try the demo</Link>
        </div>
      </header>
      <div className="mx-auto flex max-w-6xl flex-col gap-6 p-4 md:flex-row md:p-8">
        <nav aria-label="Documentation" className="shrink-0 md:sticky md:top-20 md:h-fit md:w-52">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Docs and pitch</p>
          <ul className="flex gap-1 overflow-x-auto md:flex-col">
            {sections.map((s) => (
              <li key={s.href} className="shrink-0">
                <Link href={s.href} className="block px-2 py-1.5 text-sm hover:bg-muted">{s.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <main className="min-w-0 max-w-3xl flex-1">{children}</main>
      </div>
    </div>
  );
}
