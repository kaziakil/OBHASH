"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { PageHeader } from "@/components/app/ui-bits";
import { Empty, Failed, Loading } from "@/components/admin/states";
import { dayTimeText, dayText, stateText } from "@/components/admin/format";
import { ReasonDialog } from "@/components/admin/reason-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AdminError } from "@/store/api/admin";
import { useAdminLearner, useDeleteLearner, useSetBlocked } from "@/store/queries/admin";

const yesNo = (v: boolean) => (v ? "Yes" : "No");
const DELETE_NOTE = "This can't be undone. The sign-in account and contact messages stay. Write down the email first if you also have to remove those by hand.";

export default function LearnerView() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data, isPending, isError, error, refetch } = useAdminLearner(id);
  const block = useSetBlocked(id);
  const remove = useDeleteLearner(id);
  const [dialog, setDialog] = useState<"block" | "unblock" | "delete" | null>(null);

  if (isPending) return <Loading />;
  if (isError) {
    if (error instanceof AdminError && error.status === 404) {
      return <><PageHeader title="Learner not found" /><p className="text-sm">No learner with this id. <Link href="/admin/learners" className="underline">Back to learners</Link></p></>;
    }
    return <Failed error={error} onRetry={() => void refetch()} />;
  }

  const blocked = data.state === "blocked";
  return (
    <>
      <PageHeader
        eyebrow={stateText(data.state)}
        title={data.name}
        intro={data.email ?? "Email not shown right now."}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setDialog(blocked ? "unblock" : "block")}>{blocked ? "Unblock" : "Block"}</Button>
            <Button variant="destructive" onClick={() => setDialog("delete")}>Delete data</Button>
          </div>
        }
      />
      <div className="grid grid-cols-1 gap-8">
        <section aria-labelledby="profile">
          <h2 id="profile" className="mb-2 font-heading text-lg font-semibold">Profile</h2>
          <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 text-sm">
            <dt className="text-muted-foreground">Status</dt><dd>{data.status}</dd>
            <dt className="text-muted-foreground">Education</dt><dd>{data.education}</dd>
            <dt className="text-muted-foreground">Weekly hours</dt><dd>{data.weeklyHours}</dd>
            <dt className="text-muted-foreground">Language</dt><dd>{data.language}</dd>
            <dt className="text-muted-foreground">Target role</dt><dd>{data.targetRole ?? "None yet"}</dd>
            <dt className="text-muted-foreground">Joined</dt><dd>{dayText(data.joined)}</dd>
            <dt className="text-muted-foreground">State</dt><dd><Badge variant="outline">{stateText(data.state)}</Badge></dd>
            {data.blockedAt && (<><dt className="text-muted-foreground">Blocked on</dt><dd>{dayTimeText(data.blockedAt)}</dd></>)}
            {data.closedAt && (<><dt className="text-muted-foreground">Closed on</dt><dd>{dayTimeText(data.closedAt)}</dd></>)}
          </dl>
        </section>

        <section aria-labelledby="skills">
          <h2 id="skills" className="mb-2 font-heading text-lg font-semibold">Skills</h2>
          {data.skills.length === 0 ? <Empty>No skills saved yet.</Empty> : <p className="text-sm">{data.skills.join(", ")}</p>}
        </section>

        <section aria-labelledby="tests">
          <h2 id="tests" className="mb-2 font-heading text-lg font-semibold">Tests</h2>
          {data.tests.length === 0 ? <Empty>No tests yet.</Empty> : (
            <Table>
              <TableHeader><TableRow><TableHead>Role</TableHead><TableHead>Form</TableHead><TableHead>Taken</TableHead><TableHead className="text-right">Score</TableHead><TableHead className="text-right">Window changes</TableHead><TableHead className="text-right">Pastes</TableHead></TableRow></TableHeader>
              <TableBody>
                {data.tests.map((t, i) => (
                  <TableRow key={i}><TableCell>{t.role}</TableCell><TableCell>{t.form}</TableCell><TableCell>{dayText(t.takenAt)}</TableCell><TableCell className="text-right">{t.scorePct}%</TableCell><TableCell className="text-right">{t.windowChanges}</TableCell><TableCell className="text-right">{t.pastes}</TableCell></TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          {data.unfinishedTests.length > 0 && (
            <>
              <h3 className="mb-2 mt-4 text-sm font-medium">Not scored yet</h3>
              <Table>
                <TableHeader><TableRow><TableHead>Role</TableHead><TableHead>Form</TableHead><TableHead>Started</TableHead><TableHead>Submitted</TableHead><TableHead>Marking</TableHead></TableRow></TableHeader>
                <TableBody>
                  {data.unfinishedTests.map((t, i) => (
                    <TableRow key={i}><TableCell>{t.role}</TableCell><TableCell>{t.form}</TableCell><TableCell>{dayTimeText(t.startedAt)}</TableCell><TableCell>{t.submittedAt ? dayTimeText(t.submittedAt) : "Not yet"}</TableCell><TableCell>{t.marking ?? "Not started"}</TableCell></TableRow>
                  ))}
                </TableBody>
              </Table>
            </>
          )}
        </section>

        <section aria-labelledby="uplift">
          <h2 id="uplift" className="mb-2 font-heading text-lg font-semibold">Uplift</h2>
          {data.uplift.length === 0 ? <Empty>No before-and-after report yet.</Empty> : (
            <Table>
              <TableHeader><TableRow><TableHead>Role</TableHead><TableHead className="text-right">Before</TableHead><TableHead className="text-right">After</TableHead><TableHead>Made</TableHead></TableRow></TableHeader>
              <TableBody>
                {data.uplift.map((u, i) => (
                  <TableRow key={i}><TableCell>{u.role}</TableCell><TableCell className="text-right">{u.before === null ? "None" : `${u.before}%`}</TableCell><TableCell className="text-right">{u.after === null ? "None" : `${u.after}%`}</TableCell><TableCell>{dayText(u.at)}</TableCell></TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </section>

        <section aria-labelledby="learning">
          <h2 id="learning" className="mb-2 font-heading text-lg font-semibold">Learning</h2>
          <p className="text-sm">Lessons finished: {data.learning.lessonsDone}. Study time: {data.learning.minutes} minutes.</p>
        </section>

        <section aria-labelledby="interviews">
          <h2 id="interviews" className="mb-2 font-heading text-lg font-semibold">Interviews</h2>
          {data.interviews.length === 0 ? <Empty>No practice interviews yet.</Empty> : (
            <Table>
              <TableHeader><TableRow><TableHead>Role</TableHead><TableHead>Mode</TableHead><TableHead className="text-right">Score</TableHead><TableHead>Started</TableHead><TableHead>Finished</TableHead></TableRow></TableHeader>
              <TableBody>
                {data.interviews.map((i, n) => (
                  <TableRow key={n}><TableCell>{i.role}</TableCell><TableCell>{i.mode}</TableCell><TableCell className="text-right">{i.scorePct === null ? "Not marked" : `${i.scorePct}%`}</TableCell><TableCell>{dayTimeText(i.startedAt)}</TableCell><TableCell>{i.finishedAt ? dayTimeText(i.finishedAt) : "Not finished"}</TableCell></TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </section>

        <section aria-labelledby="account">
          <h2 id="account" className="mb-2 font-heading text-lg font-semibold">Account</h2>
          <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 text-sm">
            <dt className="text-muted-foreground">CV reading allowed</dt><dd>{yesNo(data.account.cvRead)}</dd>
            <dt className="text-muted-foreground">CV file kept</dt><dd>{yesNo(data.account.cvFileKept)}</dd>
            <dt className="text-muted-foreground">Study reminders on</dt><dd>{yesNo(data.account.reminders)}</dd>
          </dl>
        </section>
      </div>

      <ReasonDialog
        open={dialog === "block" || dialog === "unblock"}
        onOpenChange={(open) => { if (!open) setDialog(null); }}
        title={blocked ? "Unblock this learner?" : "Block this learner?"}
        intro={blocked ? "They can use OBHASH again. Their data is not changed." : "They can't use OBHASH until you unblock them. Their data is kept."}
        action={blocked ? "Unblock" : "Block"}
        onConfirm={async (reason) => { await block.mutateAsync({ blocked: !blocked, reason }); }}
      />
      <ReasonDialog
        open={dialog === "delete"}
        onOpenChange={(open) => { if (!open) setDialog(null); }}
        title="Delete this learner's data?"
        intro={DELETE_NOTE}
        action="Delete data"
        destructive
        confirmWord="DELETE"
        onConfirm={async (reason) => { await remove.mutateAsync(reason); router.push("/admin/learners"); }}
      />
    </>
  );
}
