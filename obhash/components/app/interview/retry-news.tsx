"use client";

import { useEffect, useState } from "react";
import { feedbackId, SafeReply, SAFE_REPLY_ID } from "@/components/app/interview/feedback";
import { focusSoon } from "@/lib/focus-soon";
import type { InterviewRun } from "@/store/queries";

/** Says that waiting feedback has arrived, without moving focus. Also shows the fixed reply when an answer that was sent again holds a serious message. */
export function RetryNews({ news, quiet = false }: { news: InterviewRun["news"]; /** Recording now: say it afterwards, so the microphone does not hear it */ quiet?: boolean }) {
  // Kept while recording, so that old news is not read out again when the recording stops.
  const [said, setSaid] = useState(news);
  if (!quiet && said !== news) setSaid(news);
  const reply = news?.reply;
  useEffect(() => { if (reply) focusSoon(SAFE_REPLY_ID); }, [reply]);
  useEffect(() => {
    // Focus was on "Get feedback", which is gone now. Without this, a keyboard learner is back at the top of the page.
    if (news?.held && !news.held.isConnected) focusSoon(feedbackId(news.n));
  }, [news]);
  return (
    <>
      <p aria-live="polite" className="sr-only">{said?.text}</p>
      {reply && <div className="mt-4"><SafeReply text={reply} /></div>}
    </>
  );
}
