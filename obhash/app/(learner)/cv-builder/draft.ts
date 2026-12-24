"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { entryKeys } from "@/lib/cv/entry-keys";
import { useLearnerStore } from "@/store/client/learner-store";
import type { CvProfile } from "@/store/types";

// What the learner changed on the CV builder. Kept in this tab's sessionStorage, so a refresh or leaving the page loses nothing.
// The name and contact details are left out on purpose: the page says that we do not save them.
type Draft = {
  /** The learner's own summary; null while the page writes one from their facts */
  summary: string | null;
  /** Job texts they changed, by the key of the saved job */
  jobTexts: Record<string, string>;
  /** Ids of the entries they unticked */
  off: string[];
  template: string;
};
/** The account the draft belongs to, and if there was a saved CV when it was last changed */
type Kept = Draft & { owner: string | null; hadCv: boolean };

const empty: Kept = { summary: null, jobTexts: {}, off: [], template: "plain", owner: null, hadCv: false };

/** Storage can be blocked, full or, on the server, missing. Then the draft lives only as long as the page. */
const quietStorage = {
  getItem: (key: string) => { try { return sessionStorage.getItem(key); } catch { return null; } },
  setItem: (key: string, value: string) => { try { sessionStorage.setItem(key, value); } catch {} },
  removeItem: (key: string) => { try { sessionStorage.removeItem(key); } catch {} },
};

export const useCvDraft = create<Kept>()(persist(() => empty, { name: "obhash-cv-draft", version: 1, storage: createJSONStorage(() => quietStorage) }));

export function changeCvDraft(change: (was: Draft) => Partial<Draft>) {
  const { ownerUserId, cvProfile } = useLearnerStore.getState();
  useCvDraft.setState((was) => ({ ...change(was), owner: ownerUserId, hadCv: !!cvProfile }));
}

/** The keys of every CV entry. Fields go in a fixed order, because the database gives them back in another order than the CV reader. */
export const cvKeys = (cv: CvProfile | null) => ({
  job: entryKeys("job", (cv?.experience ?? []).map((j) => [j.title, j.company, j.start, j.end, j.summary])),
  edu: entryKeys("edu", (cv?.education ?? []).map((e) => [e.degree, e.school, e.year])),
  cert: entryKeys("cert", cv?.certifications ?? []),
  lang: entryKeys("lang", cv?.languages ?? []),
});

/** Drops the draft of another account or of a deleted CV, and what belongs to entries that are no longer in the CV. */
function tidy() {
  const { ownerUserId, cvProfile } = useLearnerStore.getState();
  const { owner, hadCv, jobTexts, off } = useCvDraft.getState();
  if (owner !== ownerUserId || (hadCv && !cvProfile)) {
    useCvDraft.setState(empty);
    useCvDraft.persist.clearStorage();
    return;
  }
  const keys = new Set(Object.values(cvKeys(cvProfile)).flat());
  const texts = Object.entries(jobTexts).filter(([key]) => keys.has(key));
  // Work samples and the education level have ids of their own, which hold no CV text.
  const stillOff = off.filter((id) => keys.has(id) || !/^(job|edu|cert|lang):/.test(id));
  if (texts.length < Object.keys(jobTexts).length || stillOff.length < off.length) useCvDraft.setState({ jobTexts: Object.fromEntries(texts), off: stillOff });
}

// Here and not in the page, so it also works while another page is open: signing out and deleting data both change the learner store.
tidy();
useLearnerStore.subscribe((now, was) => { if (now.ownerUserId !== was.ownerUserId || now.cvProfile !== was.cvProfile) tidy(); });
