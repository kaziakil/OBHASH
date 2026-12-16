/**
 * Engine 2: AI Intelligence Engine
 * Centralizes provider-independent AI execution, prompt-injection sanitization,
 * Zod output validation, usage/cost tracking, and transparent deterministic fallback.
 */

import { z } from "zod";
import { aiService } from "@/lib/ai/service";
import { logger } from "@/lib/utils/logger";
import { getPersistenceContext } from "../persistence";
import type { AppSlug, EngineExecutionMeta } from "../types";

export interface AIUsageRecord {
  id: string;
  userId: string;
  applicationSlug?: AppSlug;
  workflow: string;
  provider: string;
  model: string;
  mode: "live" | "simulated";
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
  durationMs: number;
  timestamp: string;
}

declare global {
  var __OBHASH_CORE_AI_USAGE__: AIUsageRecord[] | undefined;
}
const usageLogs: AIUsageRecord[] =
  globalThis.__OBHASH_CORE_AI_USAGE__ ??
  (globalThis.__OBHASH_CORE_AI_USAGE__ = []);

/**
 * Sanitizes untrusted learner input before embedding in LLM prompts.
 */
export function sanitizeUntrustedInput(input: string, maxLength = 6000): string {
  const trimmed = input.trim().slice(0, maxLength);
  return trimmed.replace(/<\/?untrusted_learner_input>/gi, "");
}

/**
 * Estimates USD cost for common Gemini / OpenAI models (approximate MVP telemetry).
 */
function estimateCostUsd(model: string, promptTokens: number, completionTokens: number): number {
  const isPro = model.includes("pro") || model.includes("gpt-4o") && !model.includes("mini");
  const inputRate = isPro ? 0.00000125 : 0.00000015;
  const outputRate = isPro ? 0.000005 : 0.0000006;
  return Number((promptTokens * inputRate + completionTokens * outputRate).toFixed(6));
}

export function recordAIUsage(record: Omit<AIUsageRecord, "id" | "timestamp">): AIUsageRecord {
  const entry: AIUsageRecord = {
    ...record,
    id: `aiu-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
  };
  usageLogs.unshift(entry);
  if (usageLogs.length > 500) {
    usageLogs.pop();
  }

  // Persist to Supabase ai_usage_logs when configured (non-blocking)
  void getPersistenceContext().then((ctx) => {
    if (ctx.mode === "supabase") {
      return ctx.supabase.from("ai_usage_logs").insert({
        user_id: ctx.userId,
        application_slug: record.applicationSlug ?? null,
        workflow: record.workflow,
        provider: record.provider,
        model: record.model,
        mode: record.mode,
        prompt_tokens: record.promptTokens,
        completion_tokens: record.completionTokens,
        total_tokens: record.totalTokens,
        estimated_cost_usd: record.estimatedCostUsd,
        duration_ms: record.durationMs,
        status: "success",
      });
    }
    return undefined;
  });

  return entry;
}

export function getAIUsageSummary(userId?: string) {
  const filtered = userId ? usageLogs.filter((l) => l.userId === userId) : usageLogs;
  return {
    totalCalls: filtered.length,
    liveCalls: filtered.filter((l) => l.mode === "live").length,
    simulatedCalls: filtered.filter((l) => l.mode === "simulated").length,
    totalTokens: filtered.reduce((acc, l) => acc + l.totalTokens, 0),
    estimatedCostUsd: Number(filtered.reduce((acc, l) => acc + l.estimatedCostUsd, 0).toFixed(6)),
    recent: filtered.slice(0, 10),
  };
}

export interface StructuredAIParams<T> {
  userId: string;
  applicationSlug?: AppSlug;
  workflow: string;
  systemInstruction: string;
  userPrompt: string;
  schema: z.ZodType<T>;
  fallback: () => T;
  temperature?: number;
  maxTokens?: number;
}

export interface StructuredAIResult<T> {
  data: T;
  meta: EngineExecutionMeta;
}

/**
 * Executes a structured JSON AI workflow with automatic Zod validation,
 * usage logging, and transparent deterministic fallback when AI is unconfigured or fails.
 */
export async function executeStructuredWorkflow<T>(
  params: StructuredAIParams<T>
): Promise<StructuredAIResult<T>> {
  const start = Date.now();
  const status = aiService.getStatus();

  if (!aiService.isReady()) {
    const data = params.fallback();
    const durationMs = Date.now() - start;
    recordAIUsage({
      userId: params.userId,
      applicationSlug: params.applicationSlug,
      workflow: params.workflow,
      provider: "deterministic-fallback",
      model: "obhash-rubric-v2",
      mode: "simulated",
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
      estimatedCostUsd: 0,
      durationMs,
    });
    return {
      data,
      meta: {
        mode: "simulated",
        provider: "deterministic-fallback",
        model: "obhash-rubric-v2",
        timestamp: new Date().toISOString(),
        disclaimer: "AI credentials are not configured; generated via OBHASH deterministic rubric engine.",
      },
    };
  }

  try {
    const completion = await aiService.generateCompletion({
      systemInstruction: params.systemInstruction,
      messages: [{ role: "user", content: params.userPrompt }],
      temperature: params.temperature ?? 0.3,
      maxTokens: params.maxTokens ?? 1200,
    });

    const cleaned = completion.content
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    const parsedJson = JSON.parse(cleaned);
    const validated = params.schema.parse(parsedJson);

    const promptTokens = completion.usage?.promptTokens ?? 0;
    const completionTokens = completion.usage?.completionTokens ?? 0;
    const totalTokens = completion.usage?.totalTokens ?? promptTokens + completionTokens;

    recordAIUsage({
      userId: params.userId,
      applicationSlug: params.applicationSlug,
      workflow: params.workflow,
      provider: completion.provider,
      model: completion.model,
      mode: "live",
      promptTokens,
      completionTokens,
      totalTokens,
      estimatedCostUsd: estimateCostUsd(completion.model, promptTokens, completionTokens),
      durationMs: completion.durationMs,
    });

    return {
      data: validated,
      meta: {
        mode: "live",
        provider: completion.provider,
        model: completion.model,
        timestamp: new Date().toISOString(),
      },
    };
  } catch (error) {
    logger.warn("Structured AI workflow fell back to deterministic engine", {
      workflow: params.workflow,
      error: error instanceof Error ? error.message : String(error),
    });
    const data = params.fallback();
    const durationMs = Date.now() - start;
    recordAIUsage({
      userId: params.userId,
      applicationSlug: params.applicationSlug,
      workflow: params.workflow,
      provider: status.provider,
      model: status.model,
      mode: "simulated",
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
      estimatedCostUsd: 0,
      durationMs,
    });
    return {
      data,
      meta: {
        mode: "simulated",
        provider: "deterministic-fallback",
        model: "obhash-rubric-v2",
        timestamp: new Date().toISOString(),
        disclaimer: "Live AI response unavailable or invalid; evaluated via OBHASH deterministic rubric engine.",
      },
    };
  }
}
