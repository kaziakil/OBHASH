import { convertToModelMessages, createUIMessageStreamResponse, streamText, toUIMessageStream } from "ai";
import { isExamRoute, PAGES, tools, type AssistantContext, type AssistantMessage } from "@/lib/assistant/tools";

// Streaming replies can take a while; allow up to 30 seconds.
export const maxDuration = 30;

// Model through the Vercel AI Gateway. The key is read from AI_GATEWAY_API_KEY.
// Cheapest tool-calling chat model on the gateway when chosen ($0 per million tokens).
// Skipped: free models whose terms keep or train on prompts, and tool-selection-only models.
const MODEL = "meta/muse-ember-1.1";

const SYSTEM = `You are the OBHASH assistant inside a learner's dashboard. OBHASH helps learners find skill gaps for a target job, learn with free resources and a coach, and prove readiness with AI-free assessments.

What you can do, only through tools, and only after the learner approves each call in the interface:
- open a page (navigate)
- change the target role (set_target_role)
- mark learning modules done or not done (set_module_done)
- save a reflection the learner wrote (save_reflection)
- turn reminders, the public result page or employer visibility on or off (update_setting)

Hard rules:
- Never start, take, answer, hint at or submit an assessment or re-assessment. If asked, say tests are taken alone, without AI, and offer to open the learning path instead.
- Never invent scores or progress. Use only the facts in the learner context.
- Ask a short question when a request is ambiguous instead of guessing.
- If the learner declines a tool call, accept it and do not retry the same call.
- Keep replies short and plain. Pages you can open: ${Object.entries(PAGES).map(([p, n]) => `${n} (${p})`).join(", ")}.`;

export async function POST(req: Request) {
  if (!process.env.AI_GATEWAY_API_KEY && !process.env.VERCEL_OIDC_TOKEN) {
    return Response.json({ error: "The assistant is not configured. Set AI_GATEWAY_API_KEY." }, { status: 503 });
  }
  const { messages, context }: { messages: AssistantMessage[]; context: AssistantContext } = await req.json();

  // Defence in depth: the panel is hidden during tests, and the server refuses too.
  if (isExamRoute(context?.page ?? "")) {
    return Response.json({ error: "The assistant is off while an assessment is open." }, { status: 423 });
  }

  const result = streamText({
    model: MODEL,
    system: `${SYSTEM}\n\nLearner context (from the app, trusted):\n${JSON.stringify(context ?? {})}`,
    messages: await convertToModelMessages(messages.slice(-30)),
    tools,
  });

  return createUIMessageStreamResponse({ stream: toUIMessageStream({ stream: result.stream }) });
}
