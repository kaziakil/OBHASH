import Link from "next/link";
import { Loader2 } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/app/ui-bits";
import { NO_TEST_TEXT, NO_TEST_TITLE } from "@/lib/roles/shared";

/** Shown instead of a test, learning path or interview for a role we have no content for yet. */
export function TestBeingPrepared({ roleId, roleTitle, eyebrow }: { roleId: string; roleTitle?: string; eyebrow?: string }) {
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

/** Shown in a running test in place of a question that is not written yet */
export function QuestionBeingWritten({ number, failed }: { number: number; failed: boolean }) {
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
