import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLearnerStore } from "@/store/client/learner-store";

// The learner's choice about saving assistant chats, shared by Settings and the assistant. Kept on the account only.

/** "none": no saved profile, so chats are never saved */
export type AiTextChoice = "on" | "off" | "none";

const URL = "/api/account/ai-text";
const TIMEOUT_MS = 30_000;

async function request(method: "GET" | "PUT" | "DELETE"): Promise<AiTextChoice> {
  const res = await fetch(URL, { method, cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
  const { chats } = res.ok ? ((await res.json()) as { chats?: unknown }) : {};
  if (chats !== "on" && chats !== "off" && chats !== "none") throw new Error("No answer");
  return chats;
}

export function useAiTextChoice() {
  const client = useQueryClient();
  const userId = useLearnerStore((s) => s.ownerUserId);
  // In the key, so the choice is read again once a new profile is saved: chats are saved from then on.
  // Only the date it was made: the rest of the version changes with every save.
  const version = useLearnerStore((s) => s.savedVersion?.split(".")[0] ?? null);
  const mine = ["ai-text", userId];
  // Always read again on return to the page: it can be changed on another device.
  const { data, isError, isFetching, refetch } = useQuery({
    queryKey: [...mine, version], queryFn: () => request("GET"), enabled: !!userId, staleTime: 0, refetchOnWindowFocus: "always",
  });

  /** Returns the saved choice, or null when it could not be saved. */
  const change = async (choice: "on" | "off"): Promise<AiTextChoice | null> => {
    try {
      const now = await request(choice === "on" ? "PUT" : "DELETE");
      await client.cancelQueries({ queryKey: mine }); // an answer from before the change must not replace it
      client.setQueriesData({ queryKey: mine }, now);
      return now;
    } catch {
      void client.invalidateQueries({ queryKey: mine }); // it may have been saved after all
      return null;
    }
  };

  /** `choice` is undefined until it is known. `failed`: the last try to read it failed, so don't rely on `choice`. */
  return { choice: data, failed: isError, loading: isFetching, retry: () => void refetch(), change };
}
