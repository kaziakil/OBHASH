// What this browser tab keeps for one learner: the assistant chat and the onboarding draft.
export const CHAT_KEY = "obhash-assistant";
const DRAFT_KEY = "obhash-onboarding-2"; // the same key as in app/onboarding/page.tsx
const OWNER_KEY = "obhash-tab-owner"; // the id of the learner they belong to

/** Sent when they are cleared, so an open chat empties itself too. */
export const CLEARED_EVENT = "obhash-tab-cleared";

/** Call only when the session check has finished without an error. `userId` is null when nobody is signed in.
 *  Clears what another learner left in this tab. Returns true if the page must reload, because it can still show their answers. */
export function claimTab(userId: string | null): boolean {
  try {
    const owner = sessionStorage.getItem(OWNER_KEY);
    // No owner yet: this learner has just signed in, and may be part-way through onboarding.
    if (userId && (!owner || owner === userId)) {
      if (!owner) sessionStorage.setItem(OWNER_KEY, userId);
      return false;
    }
    window.dispatchEvent(new Event(CLEARED_EVENT));
    for (const key of [CHAT_KEY, DRAFT_KEY, OWNER_KEY]) sessionStorage.removeItem(key);
    if (!userId) return false;
    sessionStorage.setItem(OWNER_KEY, userId); // before the reload, so it happens only once
    return sessionStorage.getItem(OWNER_KEY) === userId;
  } catch { return false; } // storage is blocked, so nothing was kept
}
