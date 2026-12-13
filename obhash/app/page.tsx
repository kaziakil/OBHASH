import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { Bar, DemoBadge } from "@/components/app/ui-bits";
import { AudienceSwitcher } from "@/components/landing/audience-switcher";
import { LandingStyles } from "@/components/landing/landing-styles";

const steps = [
  { t: "Find the gap", h: "Upload a CV, see the gap", p: "Every skill we find shows the CV line it came from. Pick a target job and see what is missing, ranked by how often employers ask for it." },
  { t: "Learn with a coach", h: "Learn with a coach that makes you think", p: "A path of free resources, ordered for your gaps. The coach asks before it explains, so the learning is yours." },
  { t: "Prove it without AI", h: "Re-take the test with AI switched off", p: "A new version of the same test. The coach is locked and integrity checks run. Your uplift is the difference, skill by skill." },
  { t: "Get hired", h: "Share proof, get matched", p: "Send a link anyone can check. Opted-in employers see your verified score and work samples, and jobs are ranked by real fit." },
];

const features = [
  ["CV in, skills out", "Upload a PDF or a phone photo. Every skill shows the CV line it came from."],
  ["Real job demand", "Role skills ranked by how often they appear in job posts, with source and date."],
  ["Free resources first", "Paths built from free courses and videos, with every link checked."],
  ["Hints before answers", "The coach asks, then hints, then explains. You do the thinking."],
  ["Integrity checks", "Tab, paste and optional webcam checks back up every AI-free score."],
  ["Works on any phone", "Light pages, low data use, and a text fallback when the connection drops."],
];

const audiencesCards = [
  { who: "Learners", price: "Free", for: "Students, graduates and career switchers", text: "Know your gaps, learn with free resources, and earn a score employers can check.", cta: "Start free" },
  { who: "Institutions", price: "Seats per term", for: "Universities and training centres", text: "Show funders and students how much each cohort really improved.", cta: "Try the learner view" },
  { who: "Employers", price: "Per hire", for: "Recruiters and hiring teams", text: "Meet candidates whose readiness was tested without AI help.", cta: "Try the learner view" },
];

function StepVisual({ i }: { i: number }) {
  if (i === 0)
    return (
      <div className="space-y-2 text-sm">
        <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Skills found in your CV</div>
        {[["Excel", "Built monthly sales sheets"], ["Statistics", "Course: Business Statistics"], ["Written communication", "Wrote weekly reports"]].map(([s, e]) => (
          <div key={s} className="flex flex-wrap justify-between gap-1 border-b pb-2"><span className="font-medium">{s}</span><span className="text-muted-foreground">&ldquo;{e}&rdquo;</span></div>
        ))}
        <div className="pt-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Missing for Junior Data Analyst</div>
        <div className="flex gap-2"><span className="bg-muted px-2 py-1">SQL</span><span className="bg-muted px-2 py-1">Power BI</span></div>
      </div>
    );
  if (i === 1)
    return (
      <div className="space-y-2 text-sm">
        <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Coach, module 4: SQL joins</div>
        <p className="bg-muted p-2"><b>Coach:</b> Which table has one row per customer?</p>
        <p className="ml-6 border p-2"><b>You:</b> customers?</p>
        <p className="bg-muted p-2"><b>Coach:</b> Right. So which side of the join keeps every customer?</p>
        <p className="text-xs text-muted-foreground">Question first, then a hint, then an explanation.</p>
      </div>
    );
  if (i === 2)
    return (
      <div className="space-y-3 text-sm">
        <div className="flex items-center justify-between"><span className="font-medium">Junior Data Analyst uplift</span><span className="bg-primary px-2 py-0.5 text-xs text-primary-foreground">Both tests AI-free</span></div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="border p-2"><div className="text-xs text-muted-foreground">Before</div><div className="font-heading text-2xl font-bold">48</div></div>
          <div className="border p-2"><div className="text-xs text-muted-foreground">After</div><div className="font-heading text-2xl font-bold">74</div></div>
          <div className="border border-primary p-2"><div className="text-xs text-muted-foreground">Uplift</div><div className="font-heading text-2xl font-bold text-primary">+26</div></div>
        </div>
        {[["SQL", 35, 68], ["Data cleaning", 40, 72], ["Power BI", 30, 61]].map(([n, a, b]) => (
          <div key={n as string}><div className="flex justify-between text-xs"><span>{n}</span><span>{a} to {b}</span></div><Bar value={b as number} /></div>
        ))}
        <div className="text-xs text-muted-foreground">Sample figures <DemoBadge /></div>
      </div>
    );
  return (
    <div className="space-y-2 text-sm">
      <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Job matches</div>
      {[["Junior Data Analyst", 86], ["Reporting Assistant", 81], ["Data Intern", 78]].map(([n, v]) => (
        <div key={n as string} className="flex items-center justify-between border p-2"><span>{n}</span><span className="font-semibold text-primary">{v}%</span></div>
      ))}
      <div className="text-xs text-muted-foreground">Sample matches <DemoBadge /></div>
    </div>
  );
}

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      <LandingStyles />
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-background focus:p-2">Skip to content</a>
      <header className="lp-hdr sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
        <div className="lp-hdr-in mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <Link href="/" aria-label="OBHASH SkillBridge home"><Image src="/brand/obhash-logo-primary.svg" alt="OBHASH SkillBridge" width={130} height={26} priority /></Link>
          <nav aria-label="Main" className="hidden items-center gap-6 text-sm md:flex">
            <a href="#how" className="hover:text-primary">Product</a>
            <a href="#features" className="hover:text-primary">What you get</a>
            <a href="#who" className="hover:text-primary">Who it is for</a>
            <Link href="/docs" className="hover:text-primary">Docs</Link>
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/sign-in" className={cn(buttonVariants({ variant: "ghost" }), "hidden sm:inline-flex")}>Sign in</Link>
            <Link href="/sign-in" className={buttonVariants()}>Start free</Link>
          </div>
        </div>
        <div className="lp-prog absolute inset-x-0 bottom-0 h-[3px] origin-left scale-x-0 bg-primary [@supports(animation-timeline:view())]:scale-x-100" aria-hidden />
      </header>

      <main id="main">
        <section className="mx-auto max-w-6xl px-4 py-12 sm:py-20">
          <div className="lp-hero"><AudienceSwitcher /></div>
        </section>

        <section aria-label="Data sources" className="border-y bg-muted/40">
          <div className="mx-auto max-w-6xl px-4 py-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Skills and job data grounded in open standards</p>
            <p className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm font-medium">
              {["O*NET", "ESCO", "Lightcast Open Skills", "Public job posts", "Open courseware"].map((s) => <span key={s}>{s}</span>)}
            </p>
          </div>
        </section>

        <section id="how" className="mx-auto max-w-6xl px-4 py-16">
          <div className="lp-rv max-w-2xl">
            <h2 className="font-heading text-3xl font-bold">See it work, from CV to proof</h2>
            <p className="mt-2 text-muted-foreground">Four steps. One score you can stand behind.</p>
          </div>
          <div className="lp-story mt-10 grid gap-8 lg:grid-cols-[260px_1fr]">
            <ol className="hidden lg:sticky lg:top-24 lg:block lg:self-start">
              {steps.map((s, i) => (
                <li key={s.t} className={`lp-st${i} border-l-4 border-transparent py-3 pl-4 text-lg font-semibold text-muted-foreground`}>{i + 1}. {s.t}</li>
              ))}
            </ol>
            <div className="space-y-10 lg:space-y-24">
              {steps.map((s, i) => (
                <article key={s.t} className="lp-panel grid gap-4 border bg-card p-5 sm:p-6 md:grid-cols-2 md:gap-8">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-primary">Step {i + 1} of 4</p>
                    <h3 className="mt-1 font-heading text-2xl font-bold">{s.h}</h3>
                    <p className="mt-2 text-sm text-muted-foreground">{s.p}</p>
                  </div>
                  <div className="border bg-background p-4"><StepVisual i={i} /></div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="who" className="border-y bg-muted/40">
          <div className="mx-auto max-w-6xl px-4 py-16">
            <div className="lp-rv max-w-2xl">
              <h2 className="font-heading text-3xl font-bold">For everyone who needs proof of skill</h2>
              <p className="mt-2 text-muted-foreground">Free for learners. Paid by the people who benefit from trusted results.</p>
            </div>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {audiencesCards.map((c) => (
                <div key={c.who} className="lp-rv flex flex-col gap-2 border bg-card p-5">
                  <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{c.who}</div>
                  <div className="font-heading text-2xl font-bold">{c.price}</div>
                  <div className="text-sm font-medium">{c.for}</div>
                  <p className="flex-1 text-sm text-muted-foreground">{c.text}</p>
                  <Link href="/sign-in" className={cn(buttonVariants({ variant: "outline" }), "mt-2 w-fit")}>{c.cta}</Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[["15 min", "to your first readiness score"], ["0", "AI in any test that counts toward your score"], ["30", "job roles with skills ranked by real demand"], ["Free", "for learners, on any phone"]].map(([n, l]) => (
              <div key={n} className="lp-rv border p-4"><div className="font-heading text-3xl font-bold text-primary">{n}</div><p className="mt-1 text-sm text-muted-foreground">{l}</p></div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Product targets for the demo build, not results from users.</p>
        </section>

        <section id="features" className="mx-auto max-w-6xl px-4 pb-16">
          <div className="lp-rv max-w-2xl">
            <h2 className="font-heading text-3xl font-bold">Built for the way people really learn</h2>
            <p className="mt-2 text-muted-foreground">Short sessions, slow connections, and a real job at the end.</p>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(([t, d], i) => (
              <div key={t} className="lp-rv border bg-card p-5">
                <div className="font-heading text-sm font-bold text-primary">{String(i + 1).padStart(2, "0")}</div>
                <h3 className="mt-1 font-heading text-lg font-semibold">{t}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{d}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-primary text-primary-foreground">
          <div className="lp-rv mx-auto max-w-6xl px-4 py-16 text-center">
            <h2 className="font-heading text-3xl font-bold">Find out how ready you are, today</h2>
            <p className="mt-2 opacity-90">It takes one CV and about 15 minutes. Free, and your data stays yours.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link href="/sign-in" className={cn(buttonVariants({ variant: "secondary", size: "lg" }), "h-11 px-5 text-base")}>Start free</Link>
              <Link href="/verify/nadia-jda-1" className="inline-flex h-11 items-center border border-primary-foreground/60 px-5 text-base font-medium hover:bg-primary-foreground/10">See a verified result</Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Image src="/brand/obhash-logo-primary.svg" alt="OBHASH SkillBridge" width={120} height={24} />
            <p className="mt-2 max-w-sm text-muted-foreground">From CV to proven job-readiness. AI coaches you, but your score is earned without AI.</p>
          </div>
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            <li><Link href="/docs" className="hover:text-primary">Docs</Link></li>
            <li><Link href="/verify/nadia-jda-1" className="hover:text-primary">Verify a result</Link></li>
            <li><Link href="/sign-in" className="hover:text-primary">Sign in</Link></li>
          </ul>
        </div>
        <div className="border-t py-3 text-center text-xs text-muted-foreground">© 2026 OBHASH</div>
      </footer>
    </div>
  );
}
