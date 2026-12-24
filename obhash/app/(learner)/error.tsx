"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { Button, buttonVariants } from "@/components/ui/button";

// A crash on one signed-in page. The shell around it (menu, main landmark) keeps working.
// The error itself is not shown or logged here: its message could hold personal data.
export default function LearnerError({ retry }: { error: unknown; retry: () => void }) {
  // The crashed page took the focus with it, so a screen reader starts at the message.
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 ref={heading} tabIndex={-1} className="font-heading text-2xl font-semibold outline-none">Something went wrong</h1>
      <p className="text-sm text-muted-foreground">This page stopped working. It is a problem on our side, not something you did. Work you already saved is not affected.</p>
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        <Button onClick={() => retry()}>Try again</Button>
        <Link href="/chat" className={buttonVariants({ variant: "outline" })}>Back to home</Link>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        Does it keep happening? <Link href="/contact" className="text-primary underline underline-offset-4">Tell us about it</Link>
      </p>
    </div>
  );
}
