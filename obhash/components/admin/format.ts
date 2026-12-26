import type { LearnerState } from "@/lib/admin/shared";

// Text for the admin screens. Dates are shown as day and month, in English.

export const dayText = (iso: string | null | undefined): string =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";

export const dayTimeText = (iso: string | null | undefined): string =>
  iso ? new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "";

export const STATE_LABEL: Record<LearnerState, string> = { active: "Active", closed: "Closed", blocked: "Blocked" };

export const ACTION_LABEL: Record<string, string> = {
  view: "Opened learner",
  block: "Blocked",
  unblock: "Unblocked",
  delete_started: "Delete started",
  delete_done: "Data deleted",
  message_handled: "Marked answered",
  message_reopened: "Marked waiting",
};

/** The state with its word, so a state is never shown by colour alone */
export const stateText = (state: LearnerState) => STATE_LABEL[state];
