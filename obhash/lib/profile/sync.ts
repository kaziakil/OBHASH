import { create } from "zustand";
import type { ProfileData, SavedProfile } from "@/lib/profile/schema";
import { useLearnerStore } from "@/store/client/learner-store";

// Keeps the profile part of the learner store and the database in step.
// Only the fields in pick() are sent. Test results are saved by the scoring route and only read here.
// Progress, portfolio and settings never leave the browser.

type State = ReturnType<typeof useLearnerStore.getState>;

/** The profile part of the store, or null when there is nothing worth saving (signed out, not onboarded). */
function pick(s: State): ProfileData | null {
  if (!s.onboarded || !s.profile?.name) return null;
  const { name, status, education, weeklyHours, language } = s.profile;
  return {
    profile: { name, status, education, weeklyHours, language },
    targetRoleId: s.targetRoleId, cvConsent: s.cvConsent, cvProfile: s.cvProfile, cvFile: s.cvFile, skillOrder: s.skillOrder, confirmedSkills: s.confirmedSkills,
  };
}

/** Which user's profile has been loaded, and whether loading or saving is failing right now. */
export const useProfileSync = create<{ loadedFor: string | null; failing: "load" | "save" | null }>(() => ({ loadedFor: null, failing: null }));

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const backoff = (tries: number) => Math.min(30_000, 2_000 * 2 ** tries);

/**
 * Loads the user's profile, then saves every later change. Returns a function that stops it.
 * Nothing is saved before the load has finished, so an empty browser can never overwrite a saved profile.
 */
export function startProfileSync(userId: string): () => void {
  let stopped = false;
  let loaded = false;
  let applying = false; // true while the loaded profile is being put in the store, which is not a learner's change
  let saving = false;
  const now = useLearnerStore.getState();
  let lastSaved = now.ownerUserId === userId && !now.profileUnsaved ? JSON.stringify(pick(now)) : null;

  async function save() {
    if (saving || !loaded) return;
    saving = true;
    for (let tries = 0; !stopped; ) {
      const s = useLearnerStore.getState();
      const data = s.ownerUserId === userId ? pick(s) : null;
      const body = data && JSON.stringify(data);
      if (!body || body === lastSaved) {
        if (s.profileUnsaved) useLearnerStore.setState({ profileUnsaved: false });
        break;
      }
      const res = await fetch("/api/profile", { method: "PUT", headers: { "content-type": "application/json" }, body }).catch(() => null);
      if (stopped) break;
      if (res?.ok) {
        lastSaved = body;
        tries = 0;
        useProfileSync.setState({ failing: null });
        continue; // go round again: something may have changed while this was being saved
      }
      useProfileSync.setState({ failing: "save" });
      // The server refused this content, so sending it again cannot help. The next change tries again.
      if (res && res.status >= 400 && res.status < 500 && res.status !== 429) break;
      await wait(backoff(tries++));
    }
    saving = false;
  }

  function onChange(s: State) {
    if (applying || s.ownerUserId !== userId) return;
    const data = pick(s);
    if (!data || JSON.stringify(data) === lastSaved) return;
    if (!s.profileUnsaved) useLearnerStore.setState({ profileUnsaved: true });
    // After the current click handler, so several store changes become one request.
    queueMicrotask(save);
  }

  async function load() {
    for (let tries = 0; !stopped; tries++) {
      const res = await fetch("/api/profile", { cache: "no-store" }).catch(() => null);
      const body = res?.ok ? ((await res.json().catch(() => null)) as { profile: SavedProfile | null } | null) : null;
      if (stopped) return;
      if (!body) {
        useProfileSync.setState({ failing: "load" });
        await wait(backoff(tries));
        continue;
      }
      const s = useLearnerStore.getState();
      // A change made here that never reached the database is newer than the saved copy: keep it and send it.
      const keepLocal = s.ownerUserId === userId && s.profileUnsaved && pick(s) !== null;
      applying = true;
      const { results, ...saved } = body.profile ?? { results: null };
      const profile = body.profile ? (saved as ProfileData) : null;
      s.loadProfile(userId, keepLocal ? null : profile);
      // Results are never edited here, so the saved ones always apply.
      if (results) useLearnerStore.getState().loadResults(results);
      lastSaved = body.profile && !keepLocal ? JSON.stringify(pick(useLearnerStore.getState())) : null;
      // Data from before profiles were saved to accounts has no owner. Let it fill what the account is missing.
      const old = s.ownerUserId === null ? pick(s) : null;
      if (old && body.profile) {
        useLearnerStore.setState({
          ...(!body.profile.cvProfile && old.cvProfile && { cvProfile: old.cvProfile, cvConsent: old.cvConsent }),
          ...(!body.profile.cvFile && old.cvFile && { cvFile: old.cvFile }),
          ...(!body.profile.confirmedSkills.length && { confirmedSkills: old.confirmedSkills }),
        });
      }
      applying = false;
      loaded = true;
      useProfileSync.setState({ loadedFor: userId, failing: null });
      onChange(useLearnerStore.getState());
      return;
    }
  }

  // Listening starts before the load, so an edit made while it runs is marked unsaved and kept.
  const unsubscribe = useLearnerStore.subscribe(onChange);
  void load();
  return () => {
    stopped = true;
    unsubscribe();
    useProfileSync.setState({ loadedFor: null, failing: null });
  };
}

/** Deletes the profile, its skills and the kept CV file from the account. */
export async function deleteSavedProfile(): Promise<boolean> {
  const res = await fetch("/api/profile", { method: "DELETE" }).catch(() => null);
  return !!res?.ok;
}
