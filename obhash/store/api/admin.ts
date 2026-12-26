import type { AdminLearner, AdminLearnerList, AdminLogList, AdminMessageList, AdminOverview } from "@/lib/admin/shared";

// The admin panel's calls. Errors carry a sentence the admin can read, and the status. A 401 is AdminSignedOut: the
// screens send the person to sign-in. A wrong password is not a 401 on the sign-in call, so that call has its own function.

export class AdminError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}
export class AdminSignedOut extends AdminError {
  constructor() { super("Sign in first.", 401); }
}

const NO_NETWORK = "We couldn't reach the server. Check your connection and try again.";

async function request<T>(url: string, method = "GET", body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method, cache: "no-store", signal: AbortSignal.timeout(30_000),
    ...(body !== undefined && { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
  }).catch(() => null);
  if (!res) throw new AdminError(NO_NETWORK, 0);
  const answer = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
  if (res.status === 401) throw new AdminSignedOut();
  if (!res.ok || !answer) throw new AdminError(answer?.error ?? "Something went wrong. Try again.", res.status);
  return answer;
}

/** Signs in with email and password. A wrong email or password gives the server's sentence, with status 401. */
export async function adminSignIn(email: string, password: string): Promise<{ email: string }> {
  const res = await fetch("/api/admin/session", {
    method: "PUT", cache: "no-store", signal: AbortSignal.timeout(30_000),
    headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password }),
  }).catch(() => null);
  if (!res) throw new AdminError(NO_NETWORK, 0);
  const answer = await res.json().catch(() => null) as { email?: string; error?: string } | null;
  if (!res.ok || !answer?.email) throw new AdminError(answer?.error ?? "Something went wrong. Try again.", res.status);
  return { email: answer.email };
}

export async function adminSignOut(): Promise<void> {
  await request<{ ok: true }>("/api/admin/session", "DELETE");
}

export const getAdminMe = () => request<{ email: string }>("/api/admin/me");
export const getAdminOverview = () => request<AdminOverview>("/api/admin/overview");

export const getAdminLearners = ({ q, state, page }: { q: string; state: string; page: number }) =>
  request<AdminLearnerList>(`/api/admin/learners?${new URLSearchParams({ q, state, page: String(page) })}`);
export const getAdminLearner = (id: string) => request<AdminLearner>(`/api/admin/learners/${encodeURIComponent(id)}`);

export async function setLearnerBlocked(id: string, blocked: boolean, reason: string): Promise<void> {
  await request<{ ok: true }>(`/api/admin/learners/${encodeURIComponent(id)}/block`, "PUT", { blocked, reason });
}
export async function deleteLearnerData(id: string, reason: string): Promise<void> {
  await request<{ ok: true }>(`/api/admin/learners/${encodeURIComponent(id)}`, "DELETE", { reason });
}

export const getAdminMessages = (page: number) => request<AdminMessageList>(`/api/admin/messages?page=${page}`);
export async function setMessageHandled(id: string, handled: boolean): Promise<void> {
  await request<{ ok: true }>(`/api/admin/messages/${encodeURIComponent(id)}`, "PUT", { handled });
}

export const getAdminLog = (page: number) => request<AdminLogList>(`/api/admin/log?page=${page}`);
