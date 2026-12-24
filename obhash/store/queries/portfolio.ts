"use client";

import { useEffect, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MAX_ITEMS } from "@/lib/portfolio/schema";
import { useProfileSync } from "@/lib/profile/sync";
import { addPortfolioItem, changePortfolioItem, getPortfolio, importPortfolio, removePortfolioItem } from "@/store/api";
import { useLearnerStore } from "@/store/client/learner-store";
import { queryKeys } from "@/store/queries/keys";

/** The learner's own work samples. Waits until we know whose they are, and keeps one list per person. */
export function usePortfolio() {
  const userId = useLearnerStore((s) => s.ownerUserId);
  return useQuery({ queryKey: [...queryKeys.portfolio, userId], queryFn: getPortfolio, enabled: !!userId });
}

/** Add, change and remove. Each one fails with a sentence to show, and refreshes the list either way. */
export function usePortfolioActions() {
  const client = useQueryClient();
  return useMemo(() => {
    const then = <A extends unknown[], R>(work: (...args: A) => Promise<R>) => async (...args: A) => {
      const refresh = () => client.invalidateQueries({ queryKey: queryKeys.portfolio });
      // After a failure too: the item may be changed or gone, from another tab or device.
      const result = await work(...args).catch((e: unknown) => { void refresh(); throw e; });
      await refresh();
      return result;
    };
    return { add: then(addPortfolioItem), change: then(changePortfolioItem), remove: then(removePortfolioItem) };
  }, [client]);
}

const RETRY_MS = [0, 3_000, 15_000];
let importing = false;

/**
 * Moves work samples that an older version kept in this browser to the account, once.
 * Starts when the saved profile has loaded, on any page, so a sign-out can't clear them first.
 * The browser copy goes only after the server has confirmed each item.
 */
export function usePortfolioImport(userId: string | null) {
  const client = useQueryClient();
  const loaded = useProfileSync((s) => !!userId && s.loadedFor === userId && !s.closed);
  // Without a saved profile there is nothing to attach them to yet.
  const ready = useLearnerStore((s) => loaded && s.ownerUserId === userId && s.savedVersion !== null && s.addedPortfolio.length > 0);

  useEffect(() => {
    if (!ready) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const attempt = async (n: number) => {
      const batch = useLearnerStore.getState().addedPortfolio.slice(0, MAX_ITEMS);
      if (stopped || importing || !batch.length) return;
      importing = true;
      const saved = await importPortfolio(batch).catch(() => null);
      importing = false;
      if (saved?.length) {
        // By id, so an item added by an older open tab in the meantime stays.
        if (useLearnerStore.getState().ownerUserId === userId) useLearnerStore.getState().dropImported(saved);
        void client.invalidateQueries({ queryKey: queryKeys.portfolio });
        if (!stopped) void attempt(0);
      } else if (!stopped && n + 1 < RETRY_MS.length) {
        timer = setTimeout(() => void attempt(n + 1), RETRY_MS[n + 1]);
      }
    };
    timer = setTimeout(() => void attempt(0), RETRY_MS[0]);
    return () => { stopped = true; clearTimeout(timer); };
  }, [ready, userId, client]);
}
