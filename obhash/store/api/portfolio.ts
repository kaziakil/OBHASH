import type { ChangeInput, ItemInput } from "@/lib/portfolio/schema";
import type { OldPortfolioItem, PortfolioItem } from "@/store/types";

// The learner's work samples, saved on their account. Errors carry a sentence the learner can read.

/** The sample has a newer version than the one the learner started from. Nothing was saved or removed. */
export class NewerVersionError extends Error {
  constructor(message: string, readonly item: PortfolioItem) { super(message); }
}

async function request<T>(url: string, method = "GET", body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method, cache: "no-store", signal: AbortSignal.timeout(30_000),
    ...(body !== undefined && { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
  }).catch(() => null);
  if (!res) throw new Error("We couldn't reach your portfolio. Check your connection and try again.");
  const answer = await res.json().catch(() => null);
  if (res.status === 409 && answer?.item) throw new NewerVersionError(answer.error, answer.item);
  if (!res.ok || !answer) throw new Error(answer?.error ?? "Something went wrong with your portfolio. Try again.");
  return answer as T;
}
const itemUrl = (id: string) => `/api/portfolio/${encodeURIComponent(id)}`;

/** The learner's own items, newest work first */
export const getPortfolio = async () => (await request<{ items: PortfolioItem[] }>("/api/portfolio")).items;
export const addPortfolioItem = async (d: ItemInput) => (await request<{ item: PortfolioItem }>("/api/portfolio", "POST", d)).item;
export const changePortfolioItem = async (id: string, d: ChangeInput) => (await request<{ item: PortfolioItem }>(itemUrl(id), "PUT", d)).item;
/** `updatedAt`: the version the learner saw. A newer one is not removed. */
export const removePortfolioItem = async (id: string, updatedAt: string) => { await request(itemUrl(id), "DELETE", { updatedAt }); };
/** Saves items kept in this browser and returns the ids that are now on the account */
export const importPortfolio = async (items: OldPortfolioItem[]) => (await request<{ saved: string[] }>("/api/portfolio/import", "POST", { items })).saved;
