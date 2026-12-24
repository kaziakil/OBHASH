"use client";

import { useState } from "react";
import { InterviewConversation } from "@/components/app/interview/conversation";
import { RetryNews } from "@/components/app/interview/retry-news";
import { InterviewStart } from "@/components/app/interview/start";
import { InterviewModes } from "@/components/app/interview-modes";
import { PageHeader } from "@/components/app/ui-bits";
import { useLearnerStore } from "@/store/client/learner-store";
import { useInterviewRun, type InterviewRun } from "@/store/queries";

export default function InterviewPage() {
  const { targetRoleId } = useLearnerStore();
  const run = useInterviewRun(targetRoleId, "text");
  return (
    <div className="w-full">
      <PageHeader
        eyebrow="Mock interview"
        title="Text mock interview"
        intro="Practice only. It does not count toward your AI-free score."
        actions={<InterviewModes active="text" />}
      />
      {run.session
        ? <Conversation key={run.session.id} run={run} />
        : <InterviewStart run={run} roleId={targetRoleId} mode="text" />}
    </div>
  );
}

function Conversation({ run }: { run: InterviewRun }) {
  const [text, setText] = useState("");
  return (
    <>
      <InterviewConversation run={run} draft={{ text, setText, clear: () => setText("") }} placeholder="Answer as you would in the interview. Aim for 3 to 5 sentences." />
      <RetryNews news={run.news} />
    </>
  );
}
