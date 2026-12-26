"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AdminError, deleteLearnerData, getAdminLearner, getAdminLearners, getAdminLog, getAdminMe, getAdminMessages, getAdminOverview, setLearnerBlocked, setMessageHandled } from "@/store/api/admin";
import { queryKeys } from "@/store/queries/keys";

// Admin answers are never kept fresh from cache (staleTime 0): one admin's change must show for the others at once.
// Only a lost connection or a server failure is tried again: "signed out" or "not found" would give the same answer.
const retry = (count: number, error: Error) => !(error instanceof AdminError && error.status >= 400 && error.status < 500) && count < 2;
const fresh = { staleTime: 0, retry } as const;

/** Who is signed in to the admin panel. Off on the sign-in page, which asks nothing. */
export function useAdminMe(enabled = true) {
  return useQuery({ queryKey: queryKeys.adminMe, queryFn: getAdminMe, enabled, ...fresh });
}

export function useAdminOverview() {
  return useQuery({ queryKey: queryKeys.adminOverview, queryFn: getAdminOverview, ...fresh });
}

export function useAdminLearners(q: string, state: string, page: number) {
  return useQuery({ queryKey: queryKeys.adminLearners(q, state, page), queryFn: () => getAdminLearners({ q, state, page }), placeholderData: keepPreviousData, ...fresh });
}

export function useAdminLearner(id: string) {
  return useQuery({ queryKey: queryKeys.adminLearner(id), queryFn: () => getAdminLearner(id), enabled: Boolean(id), ...fresh });
}

export function useAdminMessages(page: number) {
  return useQuery({ queryKey: queryKeys.adminMessages(page), queryFn: () => getAdminMessages(page), placeholderData: keepPreviousData, ...fresh });
}

export function useAdminLog(page: number) {
  return useQuery({ queryKey: queryKeys.adminLog(page), queryFn: () => getAdminLog(page), placeholderData: keepPreviousData, ...fresh });
}

/** After a change to a learner, the learner, the lists and the log are read again */
function useRefreshLearners() {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: ["admin", "learner"] });
    void client.invalidateQueries({ queryKey: ["admin", "learners"] });
    void client.invalidateQueries({ queryKey: ["admin", "log"] });
    void client.invalidateQueries({ queryKey: ["admin", "overview"] });
  };
}

export function useSetBlocked(id: string) {
  const refresh = useRefreshLearners();
  return useMutation({ mutationFn: ({ blocked, reason }: { blocked: boolean; reason: string }) => setLearnerBlocked(id, blocked, reason), onSettled: refresh });
}

export function useDeleteLearner(id: string) {
  const client = useQueryClient();
  const refresh = useRefreshLearners();
  return useMutation({
    mutationFn: (reason: string) => deleteLearnerData(id, reason),
    // The learner is gone: drop their page from the cache rather than read it again (it would show "not found")
    onSuccess: () => {
      client.removeQueries({ queryKey: queryKeys.adminLearner(id) });
      void client.invalidateQueries({ queryKey: ["admin", "learners"] });
      void client.invalidateQueries({ queryKey: ["admin", "log"] });
      void client.invalidateQueries({ queryKey: ["admin", "overview"] });
    },
    onError: refresh,
  });
}

export function useSetMessageHandled() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, handled }: { id: string; handled: boolean }) => setMessageHandled(id, handled),
    onSettled: () => {
      void client.invalidateQueries({ queryKey: ["admin", "messages"] });
      void client.invalidateQueries({ queryKey: ["admin", "log"] });
      void client.invalidateQueries({ queryKey: ["admin", "overview"] });
    },
  });
}
