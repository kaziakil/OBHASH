import { apiSuccess, apiError } from "@/lib/utils/response";
import { aiService } from "@/lib/ai/service";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const rateLimitWindow = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string, maxRequests = 5, windowMs = 60_000): boolean {
  const now = Date.now();
  const entry = rateLimitWindow.get(key);
  if (!entry || now > entry.resetAt) {
    rateLimitWindow.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) {
    return false;
  }
  entry.count += 1;
  return true;
}

/**
 * AI Integration Connectivity Test Endpoint
 * Requires authenticated user when Supabase is configured (or non-production in local dev).
 * Rate-limited to prevent quota abuse.
 */
export async function GET(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    let actorKey = request.headers.get("x-forwarded-for") || "local";

    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        return apiError("Authentication required to run AI connectivity test.", 401);
      }
      actorKey = user.id;
    } else if (process.env.NODE_ENV === "production") {
      return apiError("AI test endpoint is disabled without authentication in production.", 403);
    }

    if (!checkRateLimit(actorKey)) {
      return apiError("Rate limit exceeded. Please wait before testing AI connectivity again.", 429);
    }

    const result = await aiService.testConnectivity();
    const status = aiService.getStatus();

    return apiSuccess({
      connectivity: result.success ? "connected" : "unconnected",
      provider: status.provider,
      model: status.model,
      latencyMs: result.latencyMs,
      details: result.message,
    });
  } catch (error) {
    return apiError(
      "AI connectivity test encountered an error",
      500,
      error instanceof Error ? error.message : String(error)
    );
  }
}
