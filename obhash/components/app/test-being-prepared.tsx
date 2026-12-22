import Link from "next/link";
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
