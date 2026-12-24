"use client";

import { useEffect } from "react";
import { AssistantMarkdown } from "@/components/app/assistant-markdown";
import { PageHeader } from "@/components/app/ui-bits";
import { Button } from "@/components/ui/button";
import { focusSoon } from "@/lib/focus-soon";

/** Instead of a result, while AI still checks the written answers of a submitted test. The page changes by itself. */
export function BeingMarked({ eyebrow, again = false }: { eyebrow?: string; /** The learner already has a baseline score, from the older way of scoring */ again?: boolean }) {
  return (
    <div role="status">
      <PageHeader
        eyebrow={eyebrow}
        title={again ? "Your baseline is being checked" : "Your test is saved"}
        intro={again
          ? "We now check written answers in a better way, and we are scoring your baseline in that way. Then it can be compared with your re-assessment. The score can differ from the one you saw before."
          : "We are checking your written answers now. You get your score when all of them are checked, never a half-finished one."}
      />
      <p className="max-w-xl border border-primary/40 bg-primary/5 p-4 text-sm">
        This mostly takes less than a minute. When many people use OBHASH at once, it can take longer. You don&rsquo;t have to do anything: this page changes by itself, and you can leave and come back later.
      </p>
    </div>
  );
}

const ID = "test-safe-reply";

/** Shown after a test when an answer says that the learner may be in danger. It stays until they go on. */
export function TestSafeReply({ text, onContinue }: { text: string; onContinue: () => void }) {
  useEffect(() => focusSoon(ID), []);
  return (
    <section id={ID} tabIndex={-1} aria-label="Message for you" className="max-w-xl border border-primary bg-card p-6 text-sm outline-none">
      <AssistantMarkdown text={text} />
      <p className="mt-3 text-muted-foreground">Your test is saved. We did not send this answer to an AI company, and it does not count for or against your score.</p>
      <Button className="mt-4" onClick={onContinue}>Go on to my result</Button>
    </section>
  );
}
