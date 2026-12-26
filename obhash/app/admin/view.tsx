"use client";

import Link from "next/link";
import { PageHeader, Stat } from "@/components/app/ui-bits";
import { Empty, Failed, Loading } from "@/components/admin/states";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAdminOverview } from "@/store/queries/admin";

export default function OverviewView() {
  const { data, isPending, isError, error, refetch } = useAdminOverview();
  return (
    <>
      <PageHeader title="Overview" intro="Numbers for the team. Nothing here shows what learners wrote." />
      {isPending && <Loading />}
      {isError && <Failed error={error} onRetry={() => void refetch()} />}
      {data && (
        <>
          <section aria-labelledby="numbers" className="mb-8">
            <h2 id="numbers" className="mb-3 font-heading text-lg font-semibold">Learners and activity</h2>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Stat label="Learners" value={data.learners} />
              <Stat label="New in 7 days" value={data.newLearners} />
              <Stat label="Closed" value={data.closed} note="Closed by the learner" />
              <Stat label="Blocked" value={data.blocked} />
              <Stat label="Tests taken in 7 days" value={data.testsWeek} />
              <Stat label="Messages waiting" value={data.messagesWaiting} />
              <Stat label="Failed AI calls in 24 hours" value={data.failedAi} />
            </div>
          </section>
          <section aria-labelledby="roles" className="mb-8">
            <h2 id="roles" className="mb-3 font-heading text-lg font-semibold">Top target roles</h2>
            <p className="mb-3 text-sm text-muted-foreground">Only roles with 10 or more learners are shown.</p>
            {data.topRoles.length === 0 ? (
              <Empty>No role has 10 or more learners yet.</Empty>
            ) : (
              <Table>
                <TableHeader><TableRow><TableHead>Role</TableHead><TableHead className="text-right">Learners</TableHead></TableRow></TableHeader>
                <TableBody>
                  {data.topRoles.map((r) => (
                    <TableRow key={r.id}><TableCell>{r.title}</TableCell><TableCell className="text-right">{r.learners}</TableCell></TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </section>
          <nav aria-label="Admin pages" className="flex flex-wrap gap-2">
            <Link href="/admin/learners" className={buttonVariants({ variant: "outline" })}>Learners</Link>
            <Link href="/admin/messages" className={buttonVariants({ variant: "outline" })}>Messages</Link>
            <Link href="/admin/log" className={buttonVariants({ variant: "outline" })}>Log</Link>
          </nav>
        </>
      )}
    </>
  );
}
