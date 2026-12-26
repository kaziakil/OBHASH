// The only place that knows where data comes from.
// Almost everything comes from the API. Only the demo learner, orders and the spare skill list are static JSON in store/data.
// Keep the signatures (async, same return types) so query hooks and screens never change.

import type { AgentConnections, Permission } from "@/lib/agent/shared";
import skillsJson from "@/store/data/skills.json";
import ordersJson from "@/store/data/orders.json";
import type { SummaryReply } from "@/lib/cv/summary";
import type { Tone } from "@/lib/cv/summary-check";
import type { NameChoice } from "@/lib/uplift/shared";
import type {
  AssessmentInfo, AssessmentResult, CoachTask, InterviewAnswerResult, InterviewDelivery, InterviewList, InterviewMode, InterviewSession, Job, LearningPath, Order,
  OpenTest, Role, RoleDetail, Skill, TestQuestionResponse, TestSessionState, UpliftReport,
SubmitReply, TestResults,
} from "@/store/types";

const skills = skillsJson as Skill[];

// Return copies so callers can't mutate the shared static data.
const clone = <T>(value: T): T => structuredClone(value);

/** Up to 20 roles matching the text (job title or another title for it), or the main roles when it is empty */
export async function searchRoles(query: string, signal?: AbortSignal): Promise<Role[]> {
  const res = await fetch(`/api/roles?q=${encodeURIComponent(query.trim())}`, { signal });
  if (!res.ok) throw new Error("Roles are not available right now.");
  return res.json();
}

/** One role with its skills in the role's default order, or null when there is no such role */
export async function getRole(roleId: string): Promise<RoleDetail | null> {
  const res = await fetch(`/api/roles/${encodeURIComponent(roleId)}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("Roles are not available right now.");
  return res.json();
}

/** The 3 closest roles for the skills a learner has */
export async function getNearRoles(skillIds: string[], exclude?: string): Promise<Role[]> {
  const res = await fetch("/api/roles/near", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ skillIds, exclude }) });
  if (!res.ok) throw new Error("Roles are not available right now.");
  return res.json();
}

/** Every skill a learner can have (tested ones and O*NET's), from the database */
export async function getSkills(): Promise<Skill[]> {
  const res = await fetch("/api/skills").catch(() => null);
  if (res?.ok) return res.json();
  // Pages still need the names of the skills our tests cover, so those stay available without the database.
  console.warn("The skill list could not be loaded; showing tested skills only.");
  return clone(skills);
}

// Only roles with a test (lib/roles/shared.ts) get one. Every other role gets null and screens say "Your test is being prepared",
// never another role's questions.
export async function getAssessment(roleId: string, form: "A" | "B" = "A"): Promise<AssessmentInfo | null> {
  const res = await fetch(`/api/assessment/${encodeURIComponent(roleId)}?form=${form}`);
  if (res.status === 404) return null;
  if (res.status === 403 || res.status === 429) throw new Error((await res.json().catch(() => null))?.error ?? "Take the baseline test first.");
  if (!res.ok) throw new Error("The test is not available right now.");
  const info: AssessmentInfo = await res.json();
  // Nothing written and writing stopped: screens say "being prepared"
  return info.status === "failed" && !info.written[form] ? null : info;
}
/** Starts writing the role's questions if it has none; resolves once the first few exist (or another request is writing them). False when the server said no or can't be reached. */
export async function prepareAssessment(roleId: string): Promise<boolean> {
  const res = await fetch(`/api/assessment/${encodeURIComponent(roleId)}/prepare`, { method: "POST" }).catch(() => null);
  return !!res?.ok;
}

/** A failed test-session request. status is the HTTP status (0 when the network failed). */
export class TestApiError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}
async function testRequest<T>(url: string, init?: { method: string; body?: unknown }): Promise<{ status: number; body: T }> {
  const res = await fetch(url, {
    method: init?.method ?? "GET",
    headers: init?.body === undefined ? undefined : { "content-type": "application/json" },
    body: init?.body === undefined ? undefined : JSON.stringify(init.body),
    cache: "no-store",
  }).catch(() => null);
  if (!res) throw new TestApiError("You seem to be offline. Check your connection and try again.", 0);
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const fallback = res.status === 401 ? "Sign in to take the test." : "Something went wrong with your test. Try again.";
    throw new TestApiError(body?.error ?? fallback, res.status);
  }
  return { status: res.status, body: body as T };
}
const sessionUrl = (id: string) => `/api/assessment/session/${encodeURIComponent(id)}`;

/** Starts the learner's test for this form, or resumes the one in progress */
export async function startTestSession(roleId: string, form: "A" | "B"): Promise<TestSessionState> {
  return (await testRequest<TestSessionState>(`/api/assessment/${encodeURIComponent(roleId)}/session`, { method: "POST", body: { form } })).body;
}
export async function getTestSession(id: string): Promise<TestSessionState> {
  return (await testRequest<TestSessionState>(sessionUrl(id))).body;
}
/** Question n, or { waiting: true } while it is still being written */
export async function getTestQuestion(id: string, n: number): Promise<TestQuestionResponse> {
  const { status, body } = await testRequest<TestQuestionResponse>(`${sessionUrl(id)}/question/${n}`);
  return status === 202 ? { ...body, waiting: true } : body;
}
/** Saves the answer at position n; null skips it */
export async function saveTestAnswer(id: string, n: number, answer: string | number | null): Promise<TestSessionState> {
  return (await testRequest<TestSessionState>(`${sessionUrl(id)}/answer`, { method: "PUT", body: { n, answer } })).body;
}
/** Adds time near the end of the test */
export async function extendTestSession(id: string): Promise<TestSessionState> {
  return (await testRequest<TestSessionState>(`${sessionUrl(id)}/extend`, { method: "POST" })).body;
}
/** Tells us that something is wrong with question n */
export async function reportTestQuestion(id: string, n: number): Promise<void> {
  await testRequest(`${sessionUrl(id)}/report`, { method: "POST", body: { n } });
}
/** Ends the test. The result comes back at once, or later (getTestResults) when AI has to check written answers */
export async function submitTestSession(id: string, integrity: AssessmentResult["integrity"]): Promise<SubmitReply> {
  return (await testRequest<SubmitReply>(`${sessionUrl(id)}/submit`, { method: "POST", body: { integrity } })).body;
}
/** The learner's saved results, and the submitted tests that still wait for marks. Asking also tries to mark those again. */
export async function getTestResults(): Promise<TestResults> {
  const res = await fetch("/api/assessment/results", { cache: "no-store" });
  if (!res.ok) throw new Error("We couldn't load your test results.");
  return res.json();
}
/** The signed-in learner's path for a role, or null when the role has none. Asking also starts lessons that are missing. */
export async function getPath(roleId: string): Promise<LearningPath | null> {
  const res = await fetch(`/api/path/${encodeURIComponent(roleId)}`, { cache: "no-store" }).catch(() => null);
  if (res?.status === 404) return null;
  if (!res?.ok) throw new Error(await errorIn(res));
  return res.json();
}
/** Marks a lesson done or not done, or saves the learner's reflection on it */
export async function saveLessonProgress(change: { lessonId: string; done?: boolean; reflection?: string }): Promise<void> {
  const res = await fetch("/api/path/progress", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(change) }).catch(() => null);
  if (!res?.ok) throw new Error(await errorIn(res));
}
/** Marks a lesson's quick check. When every answer is right, the lesson is done. */
export async function answerLessonCheck({ lessonId, answers }: { lessonId: string; answers: number[] }): Promise<{ right: boolean[]; passed: boolean }> {
  const res = await fetch("/api/path/check", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lessonId, answers }) }).catch(() => null);
  if (!res?.ok) throw new Error(await errorIn(res));
  return res.json();
}
/** Adds study time to a lesson. Also works while the page closes. A failure is not shown: it is only a count. */
export async function addLessonTime(lessonId: string, seconds: number): Promise<boolean> {
  const res = await fetch("/api/path/time", { method: "POST", keepalive: true, headers: { "content-type": "application/json" }, body: JSON.stringify({ lessonId, seconds }) }).catch(() => null);
  return !!res?.ok;
}
/** Tells us that something is wrong with a lesson */
export async function reportLesson(lessonId: string): Promise<void> {
  const res = await fetch("/api/path/report", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lessonId }) }).catch(() => null);
  if (!res?.ok) throw new Error(await errorIn(res));
}
async function errorIn(res: Response | null): Promise<string> {
  if (!res) return "You seem to be offline. Check your connection and try again.";
  return ((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? "Something went wrong. Try again.";
}
/** Asks for a new CV summary, written on the server from the learner's saved facts. `ticked` has places in the saved lists and whether the education level counts, never texts. Not saved anywhere. */
export async function rewriteSummary(tone: Tone, projectIds: string[], ticked?: { jobs: number[]; education: number[]; level: boolean }): Promise<SummaryReply> {
  const res = await fetch("/api/cv/summary", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ tone, projectIds, ...ticked }) }).catch(() => null);
  if (!res?.ok) throw new Error(await errorIn(res));
  return res.json();
}
/** The test the learner has open now, in any tab or on any device, or null */
export async function getOpenTest(): Promise<OpenTest | null> {
  const res = await fetch("/api/assessment/open");
  if (!res.ok) throw new Error("We couldn't check if you have a test open.");
  return ((await res.json()) as { open: OpenTest | null }).open;
}
/** A practice task with the coach's first question, or null when it is not available */
export async function getCoach(lessonId: string): Promise<CoachTask | null> {
  const res = await fetch(`/api/coach?lesson=${encodeURIComponent(lessonId)}`, { cache: "no-store" }).catch(() => null);
  if (res?.status === 404) return null;
  if (!res?.ok) throw new Error(await errorIn(res));
  return res.json();
}
/** A failed interview request. status is the HTTP status (0 when the network failed). */
export class InterviewApiError extends Error {
  constructor(message: string, readonly status: number, readonly retryAfterSeconds?: number) { super(message); }
}
async function interviewRequest<T>(path: string, body?: unknown, method = body === undefined ? "GET" : "POST"): Promise<T> {
  const res = await fetch(`/api/interview${path}`, {
    cache: "no-store", method,
    ...(body !== undefined && { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
  }).catch(() => null);
  if (!res) throw new InterviewApiError("You seem to be offline. Check your connection and try again.", 0);
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new InterviewApiError(data?.error ?? "Something went wrong. Try again.", res.status, Number(res.headers.get("retry-after")) || undefined);
  return data as T;
}
/** Starts a practice interview. The first one for a role can take up to a minute, while its questions are written. */
export const startInterview = (roleId: string, mode: InterviewMode) => interviewRequest<InterviewSession>("", { roleId, mode });
/** One interview, to go on with it */
export const getInterviewSession = (id: string) => interviewRequest<InterviewSession>(`/${encodeURIComponent(id)}`);
/** The last 10 interviews, newest first */
export const getInterviews = () => interviewRequest<InterviewList>("");
/** Marks one answer. The server saves its text and feedback. */
export const sendInterviewAnswer = (id: string, n: number, answer: string, delivery?: InterviewDelivery) =>
  interviewRequest<InterviewAnswerResult>(`/${encodeURIComponent(id)}/answer`, { n, answer, delivery });
/** Deletes the saved answers and feedback of one interview. The scores stay. */
export const deleteInterviewAnswers = (id: string) => interviewRequest<{ ok: true }>(`/${encodeURIComponent(id)}/answer`, undefined, "DELETE");
/** The learner's own before-and-after report, or null when there is none for this role */
export async function getUplift(roleId: string): Promise<UpliftReport | null> {
  const res = await fetch(`/api/uplift/${encodeURIComponent(roleId)}`, { cache: "no-store" });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("We couldn't load your report.");
  return res.json();
}
/** Shares the learner's report by link, or changes the name on a page that is already shared */
export async function shareUplift(roleId: string, name: NameChoice): Promise<void> {
  const res = await fetch(`/api/uplift/${encodeURIComponent(roleId)}/share`, {
    method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ name }),
  });
  if (!res.ok) throw new Error(((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? "We couldn't save this. Try again.");
}
export async function stopSharingUplift(roleId: string): Promise<void> {
  const res = await fetch(`/api/uplift/${encodeURIComponent(roleId)}/share`, { method: "DELETE" });
  if (!res.ok) throw new Error("We couldn't turn sharing off, so your link may still work. Try again.");
}
/** Current job adverts from the approved source, newest first */
export async function getJobs(): Promise<Job[]> {
  const res = await fetch("/api/job-matches");
  if (!res.ok) throw new Error("Jobs are not available right now.");
  return res.json();
}
export async function getOrders(): Promise<Order[]> {
  return clone(ordersJson as Order[]);
}
export { addPortfolioItem, changePortfolioItem, getPortfolio, importPortfolio, NewerVersionError, removePortfolioItem } from "@/store/api/portfolio";

async function agentRequest<T>(init?: { method: "PUT" | "PATCH"; body: unknown }): Promise<T> {
  const res = await fetch("/api/agent-connections", {
    cache: "no-store", ...(init && { method: init.method, headers: { "content-type": "application/json" }, body: JSON.stringify(init.body) }),
  }).catch(() => null);
  if (!res?.ok) throw new Error(await errorIn(res));
  return res.json();
}
/** The learner's connected AI apps and their last calls */
export const getAgentConnections = () => agentRequest<AgentConnections>();
/** Saves what an AI app may read. The learner still has to be sent back to the app afterwards. */
export const allowAgentApp = (app: { clientId: string; appName: string; permissions: Permission[] }) => agentRequest<{ ok: true }>({ method: "PUT", body: app });
/** Removes an app, or allows it again */
export const switchAgentApp = (change: { id: string; allowed: boolean }) => agentRequest<AgentConnections>({ method: "PATCH", body: change });
