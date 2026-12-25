import Link from "next/link";

/** Shown before both tests that count: our AI gives no help in them, but it wrote most questions and checks written answers. */
export const AiTestNote = () => (
  <p className="mt-6 text-sm">
    <strong>AI in this test:</strong> AI writes the questions for most roles, so one can be unclear or wrong. You can report it during the test. After you submit, AI checks which points your written answers cover, and our code works out the score. <Link href="/responsible-ai#scoring" className="text-primary underline underline-offset-2">How we use AI</Link>
  </p>
);
