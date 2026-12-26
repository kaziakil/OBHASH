"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getAgentConnections, switchAgentApp } from "@/store/api";
import { useLearnerStore } from "@/store/client/learner-store";
import { queryKeys } from "@/store/queries/keys";

/** The learner's connected AI apps. Waits until we know whose they are, and keeps one list per person. */
export function useAgentConnections() {
  const userId = useLearnerStore((s) => s.ownerUserId);
  return useQuery({ queryKey: [...queryKeys.agentConnections, userId], queryFn: getAgentConnections, enabled: !!userId });
}

export function useSwitchAgentApp() {
  const client = useQueryClient();
  return useMutation({ mutationFn: switchAgentApp, onSettled: () => client.invalidateQueries({ queryKey: queryKeys.agentConnections }) });
}
