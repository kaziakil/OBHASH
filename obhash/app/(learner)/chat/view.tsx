"use client";

import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { Assistant } from "@/components/app/assistant";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useNextStep, usePhases } from "@/lib/use-readiness";
import { useLearnerStore } from "@/store/client/learner-store";
import { useOpenTest } from "@/store/queries";

/** Home: the chat is the main way to use OBHASH. A slim bar on top shows the 3 steps and one button for the current one. */
export default function ChatHome() {
  const step = useNextStep();
  const roleId = useLearnerStore((s) => s.targetRoleId);
  const open = useOpenTest(false).data;
  const running = !!open && open.roleId === roleId;
  const next = running ? { ...step, href: open.form === "A" ? "/assessment/check" : "/reassess" } : step;

  const current = usePhases().indexOf("now");
  const steps = ["Know your level", "Learn and practise", "Prove it and apply"];
  // Tests are opened by the learner, never by the assistant, so the bar carries that button.
  const isTest = next.href.startsWith("/assessment") || next.href.startsWith("/reassess");

  return (
    <div className="flex h-[calc(100dvh-3.5rem)] flex-col md:h-dvh">
      <div className="border-b bg-background px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3">
          <ol className="flex items-center gap-1.5 text-xs" aria-label="Your 3 steps">
            {steps.map((s, i) => (
              <li key={s} className="flex items-center gap-1.5">
                <span
                  className={cn(
                    "flex size-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold leading-none",
                    i < current && "border-primary bg-primary text-primary-foreground",
                    i === current && "border-primary text-primary",
                    i > current && "text-muted-foreground",
                  )}
                  aria-hidden
                >
                  {i < current ? <Check className="size-3" strokeWidth={3} /> : i + 1}
                </span>
                <span className={cn("sr-only sm:not-sr-only", i === current ? "font-medium text-foreground" : "text-muted-foreground")} aria-current={i === current ? "step" : undefined}>
                  {s}
                </span>
                {i < steps.length - 1 && <span className="mx-1 h-px w-4 bg-border" aria-hidden />}
              </li>
            ))}
          </ol>
          <Link href={next.href} className={cn(buttonVariants({ size: "sm" }), "gap-1.5")}>
            {running ? "Continue your test" : isTest ? "Start the test" : next.label}<ArrowRight aria-hidden />
          </Link>
        </div>
      </div>
      <Assistant variant="full" className="min-h-0 flex-1" />
    </div>
  );
}
