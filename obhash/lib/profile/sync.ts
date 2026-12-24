import { create } from "zustand";
import type { ProfileData, SavedProfile } from "@/lib/profile/schema";
import { CV_CONSENT_VERSION, withoutCvQuotes } from "@/lib/cv/consent";
import { useLearnerStore } from "@/store/client/learner-store";

// Keeps the profile part of the learner store and the database in step.
// Only the fields in pick() are sent. Test results are saved by the scoring route and only read here.
// Work samples and lesson progress have their own requests. Settings never leave the browser.

type State = ReturnType<typeof useLearnerStore.getState>;

/** The profile part of the store, or null when there is nothing worth saving (signed out, not onboarded). */
function pick(s: State): ProfileData | null {
  if (!s.onboarded || !s.profile?.name) return null;
  const { name, status, education, weeklyHours, language } = s.profile;
  return {
    profile: { name, status, education, weeklyHours, language },
    targetRoleId: s.targetRoleId, ageConfirmed: s.ageConfirmed, cvConsent: s.cvConsent, cvProfile: s.cvProfile, cvFile: s.cvFile, skillOrder: s.skillOrder, confirmedSkills: s.confirmedSkills,
  };
}

/** Which user's profile has been loaded, and whether loading or saving is failing right now. "stale": this page was out of date and has been refreshed. `askConsent`: the CV consent has to be asked again. `closed`: the account is closed, so nothing is loaded or saved. */
export const useProfileSync = create<{ loadedFor: string | null; failing: "load" | "save" | "stale" | null; closed: boolean; askConsent: boolean }>(() => ({ loadedFor: null, failing: null, closed: false, askConsent: false }));

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const backoff = (tries: number) => Math.min(30_000, 2_000 * 2 ** tries);

const TIMEOUT_MS = 30_000; // a request that hangs must not hold up the others for ever
let lastTurn: Promise<unknown> = Promise.resolve();
/** Runs the requests that read or change the saved profile one at a time, so an older version never replaces a newer one in the store. */
function inTurn<T>(work: () => Promise<T>): Promise<T> {
  const run = lastTurn.then(work);
  lastTurn = run.catch(() => {});
  return run;
}

/** Loads the saved profile again, dropping an outdated copy. Set while the sync runs. */
let refresh: ((notice?: boolean) => Promise<void>) | null = null;

/**
 * Loads the user's profile, then saves every later change. Returns a function that stops it.
 * Nothing is saved before the load has finished, so an empty browser can never overwrite a saved profile.
 */
export function startProfileSync(userId: string): () => void {
  let stopped = false;
  let loaded = false;
  let applying = false; // true while the loaded profile is being put in the store, which is not a learner's change
  let saving = false;
  let dropLocal = false;
  const now = useLearnerStore.getState();
  let lastSaved = now.ownerUserId === userId && !now.profileUnsaved ? JSON.stringify(pick(now)) : null;

  async function save() {
    if (saving || !loaded) return;
    saving = true;
    for (let tries = 0; !stopped && loaded; ) {
      const next = await inTurn(saveOnce);
      if (next === "stale") await reload();
      else if (next === "wait") await wait(backoff(tries++));
      else if (next === "again") tries = 0;
      else break;
    }
    saving = false;
  }

  /** One save. "again": look for more changes. "wait": failed, try again later. */
  async function saveOnce(): Promise<"done" | "again" | "wait" | "stale"> {
    if (stopped || !loaded) return "done";
    const s = useLearnerStore.getState();
    const data = s.ownerUserId === userId ? pick(s) : null;
    const body = data && JSON.stringify(data);
    if (!body || body === lastSaved) {
      if (s.profileUnsaved) useLearnerStore.setState({ profileUnsaved: false });
      return "done";
    }
    const res = await fetch("/api/profile", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...data, version: s.savedVersion }), signal: AbortSignal.timeout(TIMEOUT_MS) }).catch(() => null);
    if (stopped) return "done";
    const answer = res && res.status !== 429 && res.status < 500 ? ((await res.json().catch(() => null)) as { version?: string; closed?: boolean; stale?: boolean; age?: boolean } | null) : null;
    if (stopped) return "done";
    if (res?.ok) {
      lastSaved = body;
      if (answer?.version) useLearnerStore.setState({ savedVersion: answer.version });
      useProfileSync.setState({ failing: null });
      return "again"; // something may have changed while this was being saved
    }
    // Closed on another device
    if (answer?.closed) {
      useProfileSync.setState({ failing: null, closed: true });
      return "done";
    }
    // The data was deleted, or CV consent changed, on another device. This copy must not bring it back: take the saved one.
    if (answer?.stale) return "stale";
    // For a missing age the question is on screen, and answering it saves again.
    if (!answer?.age) useProfileSync.setState({ failing: "save" });
    // The server refused this content, so sending it again cannot help. Only a change can, also one made while this was sent.
    if (res && res.status >= 400 && res.status < 500 && res.status !== 429) {
      return JSON.stringify(pick(useLearnerStore.getState())) === body ? "done" : "again";
    }
    return "wait";
  }

  /** For an outdated copy: what is here is dropped, never sent again. */
  async function reload(notice = true) {
    loaded = false;
    dropLocal = true;
    await load(notice);
  }

  function onChange(s: State) {
    if (applying || s.ownerUserId !== userId) return;
    const data = pick(s);
    if (!data || JSON.stringify(data) === lastSaved) return;
    if (!s.profileUnsaved) useLearnerStore.setState({ profileUnsaved: true });
    // After the current click handler, so several store changes become one request.
    queueMicrotask(save);
  }

  async function load(refreshed = false) {
    for (let tries = 0; !stopped && !(await inTurn(() => loadOnce(refreshed))); tries++) await wait(backoff(tries));
  }

  /** One try at loading. False when it failed. */
  async function loadOnce(refreshed: boolean): Promise<boolean> {
    const res = await fetch("/api/profile", { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) }).catch(() => null);
    const body = res?.ok ? ((await res.json().catch(() => null)) as { profile: SavedProfile | null; closed?: boolean; cvFile?: ProfileData["cvFile"] } | null) : null;
    if (stopped) return true;
    if (!body) {
      useProfileSync.setState({ failing: "load" });
      return false;
    }
    if (body.closed) {
      applying = true; // stays on: nothing here is a learner's change
      // Clears another person's data left in this browser, so the closed-account page can't export it.
      useLearnerStore.getState().loadProfile(userId, null);
      useLearnerStore.setState({ cvFile: body.cvFile ?? null });
      useProfileSync.setState({ loadedFor: userId, failing: null, closed: true });
      return true; // `loaded` stays false, so nothing is saved
    }
    const s = useLearnerStore.getState();
    // A change made here that never reached the database is newer than the saved copy: keep it and send it.
    // Unless it is based on a profile that was deleted, or on CV consent that has changed since.
    // A copy from before versions existed counts as outdated when it has CV consent and the account does not.
    const outdated = s.savedVersion === null ? s.cvConsent && body.profile?.cvConsent === false : s.savedVersion !== (body.profile?.version ?? null);
    const keepLocal = s.ownerUserId === userId && s.profileUnsaved && !outdated && !dropLocal && pick(s) !== null;
    applying = true;
    // This copy was saved before, and the account has no profile now: it was deleted in another browser.
    // Clear the copy here too, or it would be saved back.
    if (!body.profile && s.ownerUserId === userId && (!s.profileUnsaved || outdated) && pick(s) !== null) s.reset();
    const { results, version = null, askConsent = false, ...saved } = body.profile ?? { results: null };
    const profile = body.profile ? (saved as ProfileData) : null;
    s.loadProfile(userId, keepLocal ? null : profile);
    useLearnerStore.setState({ savedVersion: version, profileUnsaved: keepLocal });
    // Kept local changes don't undo an age confirmed on another device.
    if (body.profile?.ageConfirmed) useLearnerStore.getState().confirmAge();
    // Results are never edited here, so the saved ones always apply.
    if (results) useLearnerStore.getState().loadResults(results);
    lastSaved = body.profile && !keepLocal ? JSON.stringify(pick(useLearnerStore.getState())) : null;
    // Data from before profiles were saved to accounts has no owner. Let it fill what the account is missing,
    // but bring no CV back to an account that has no CV consent: it may have been withdrawn.
    const old = s.ownerUserId === null ? pick(s) : null;
    if (old && body.profile) {
      useLearnerStore.setState({
        ...(body.profile.cvConsent && !body.profile.cvProfile && old.cvProfile && { cvProfile: old.cvProfile }),
        ...(body.profile.cvConsent && !body.profile.cvFile && old.cvFile && { cvFile: old.cvFile }),
        ...(!body.profile.confirmedSkills.length && { confirmedSkills: body.profile.cvConsent ? old.confirmedSkills : withoutCvQuotes(old.confirmedSkills) }),
      });
    }
    applying = false;
    dropLocal = false;
    loaded = true;
    useProfileSync.setState({ loadedFor: userId, failing: refreshed ? "stale" : null, askConsent });
    onChange(useLearnerStore.getState());
    return true;
  }

  /** Another tab changed the profile: take it over, or the next change here would send this tab's old copy over it. Not during a test, which must keep its role. */
  function onOtherTab(e: StorageEvent) {
    if (e.key !== "obhash-learner" || !e.newValue || !loaded || /^\/(assessment|reassess)(\/|$)/.test(location.pathname)) return;
    const other = (JSON.parse(e.newValue) as { state?: Partial<State> }).state;
    if (other?.ownerUserId !== userId || !other.onboarded) return;
    applying = true;
    void useLearnerStore.persist.rehydrate();
    applying = false;
    const s = useLearnerStore.getState();
    if (!s.profileUnsaved) lastSaved = JSON.stringify(pick(s));
  }
  window.addEventListener("storage", onOtherTab);

  // Listening starts before the load, so an edit made while it runs is marked unsaved and kept.
  const unsubscribe = useLearnerStore.subscribe(onChange);
  refresh = reload;
  void load();
  return () => {
    stopped = true;
    if (refresh === reload) refresh = null;
    unsubscribe();
    window.removeEventListener("storage", onOtherTab);
    useProfileSync.setState({ loadedFor: null, failing: null, closed: false, askConsent: false });
  };
}

/** Deletes the profile, skills, test results and every CV file from the account. False if anything could not be deleted. */
export async function deleteSavedProfile(): Promise<boolean> {
  return inTurn(async () => {
    const res = await fetch("/api/profile", { method: "DELETE" }).catch(() => null);
    if (res?.ok) useLearnerStore.getState().reset(); // before a waiting save can send it again
    return !!res?.ok;
  });
}

/** Closes or reopens the account. The saved data stays where it is. */
export async function setAccountClosed(closed: boolean): Promise<boolean> {
  const res = await fetch("/api/account/close", { method: closed ? "PUT" : "DELETE" }).catch(() => null);
  return !!res?.ok;
}

/** Deletes every CV file and what we read from them, and withdraws CV consent. */
export async function deleteCvData(): Promise<boolean> {
  const done = await inTurn(async () => {
    const res = await fetch("/api/cv/file", { method: "DELETE" }).catch(() => null);
    if (!res?.ok) return null;
    const { version = null, was = null } = (await res.json().catch(() => ({}))) as { version?: string | null; was?: string | null };
    const { savedVersion, profileUnsaved } = useLearnerStore.getState();
    // Already outdated before this: it keeps its old version, so the rest of it can't be saved over newer data.
    const outdated = savedVersion !== null && savedVersion !== was;
    if (!outdated) useLearnerStore.setState({ savedVersion: version });
    useLearnerStore.getState().withdrawCv();
    useProfileSync.setState({ askConsent: false });
    return { reloaded: outdated ? refresh?.(profileUnsaved) : undefined };
  });
  await done?.reloaded;
  return !!done;
}

/**
 * Records that the learner agrees, now, to us reading their CV. False when it could not be saved, also when this page was out of date: then the saved copy is loaded, and the learner can try again.
 * "old-text": our wording changed since this page was opened, so it has to be reloaded first.
 */
export async function giveCvConsent(): Promise<boolean | "old-text"> {
  const done = await inTurn(async (): Promise<{ ok: boolean | "old-text"; reloaded?: Promise<void> }> => {
    const { ageConfirmed, savedVersion } = useLearnerStore.getState();
    const headers = { "x-age-confirmed": ageConfirmed ? "yes" : "no", "x-consent-version": CV_CONSENT_VERSION, ...(savedVersion && { "x-profile-version": savedVersion }) };
    const res = await fetch("/api/cv/consent", { method: "PUT", headers, signal: AbortSignal.timeout(TIMEOUT_MS) }).catch(() => null);
    const answer = (await res?.json().catch(() => null)) as { version?: string | null; stale?: boolean; oldText?: boolean } | null;
    if (answer?.oldText) return { ok: "old-text" };
    if (answer?.stale) return { ok: false, reloaded: refresh?.() };
    if (!res?.ok) return { ok: false };
    // Without a saved profile (onboarding) the server keeps it in a cookie until the first save.
    if (answer?.version) useLearnerStore.setState({ savedVersion: answer.version, cvConsent: true });
    useProfileSync.setState({ askConsent: false });
    return { ok: true };
  });
  await done.reloaded;
  return done.ok;
}
