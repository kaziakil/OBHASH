import Link from "next/link";
import { Loader2 } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/app/ui-bits";
import { NO_TEST_TEXT, NO_TEST_TITLE, OTHER_ROLE_ID } from "@/lib/roles/shared";

/** Shown instead of a test, learning path or interview for a role we have no content for yet. */
export function TestBeingPrepared({ roleId, roleTitle, eyebrow }: { roleId: string; roleTitle?: string; eyebrow?: string }) {
  if (roleId === OTHER_ROLE_ID) return <ChooseCloseRole />;
  return (
    <div role="status">
      <PageHeader eyebrow={eyebrow ?? roleTitle} title={NO_TEST_TITLE} intro={NO_TEST_TEXT} />
      <div className="flex flex-wrap gap-3">
        <Link href={`/roles/${roleId}`} className={buttonVariants({ size: "lg" })}>See the skills for this role</Link>
        <Link href="/cv" className={buttonVariants({ size: "lg", variant: "outline" })}>Update your CV</Link>
      </div>
    </div>
  );
}

/** For "Other": it has no skills, test or lessons, so nothing is being prepared and waiting would never end. */
export function ChooseCloseRole() {
  return (
    <div role="status">
      <PageHeader title="Choose the role closest to yours" intro="You chose Other, so there are no skills, test or lessons yet. Pick a listed job that is close to the one you want. You can change it at any time, and your progress is kept." />
      <div className="flex flex-wrap gap-3">
        <Link href="/roles" className={buttonVariants({ size: "lg" })}>Search roles</Link>
        <Link href="/pivots" className={buttonVariants({ size: "lg", variant: "outline" })}>See roles near my skills</Link>
      </div>
    </div>
  );
}

/** Shown in a running test in place of a question that is not written yet */
export function QuestionBeingWritten({ number, waiting, failed }: { number: number; /** The server said it is not written yet. Otherwise it is only loading */ waiting: boolean; failed: boolean }) {
  if (!waiting) return <div role="status"><p className="py-6 text-sm text-muted-foreground">Loading question {number}…</p></div>;
  return (
    <div role="status" className="flex items-start gap-3 py-6 text-sm">
      <Loader2 className="mt-0.5 size-4 shrink-0 animate-spin text-primary" aria-hidden />
      {failed
        ? <p><strong>Question {number} is taking longer than usual.</strong> We try again every few minutes. Your answers are saved and your clock is paused, so you can leave and come back later today.</p>
        : <p><strong>Question {number} is being written.</strong> It usually appears here in a few seconds, but can take a few minutes when AI is busy. Your clock is paused while you wait.</p>}
    </div>
  );
}

/** Shown when the saved role no longer exists */
export function ChooseRoleAgain() {
  return (
    <div role="status">
      <PageHeader title="Choose your role again" intro="The role you saved is no longer listed." />
      <Link href="/roles" className={buttonVariants({ size: "lg" })}>Search roles</Link>
    </div>
  );
}

/** What to show while a role's test, path or interview has not loaded: loading, no role chosen, or "being prepared". */
export function MissingContent({ roleId, loading, what }: { roleId: string | null; loading: boolean; what: string }) {
  if (!roleId) return <ChooseRoleAgain />;
  if (loading) return <div role="status"><p className="text-sm text-muted-foreground">Loading {what}…</p></div>;
  return <TestBeingPrepared roleId={roleId} />;
}
