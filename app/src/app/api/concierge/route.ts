import { NextResponse } from "next/server";
import { getPublicSearchIndex } from "@/modules/catalog/queries";
import {
  buildConciergeReply,
  conciergeRequestSchema,
} from "@/lib/concierge-engine";
import {
  assertSameOriginJson,
  consumeRateLimit,
  extractClientIp,
} from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;
const CONCIERGE_RATE_LIMIT = 30;
const CONCIERGE_RATE_WINDOW_SECONDS = 60;

function jsonResponse(body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, { status, headers: NO_STORE_HEADERS });
}

/**
 * POST /api/concierge
 * Catalog-aware bilingual Concierge reply endpoint. Same-origin + JSON only,
 * rate-limited per IP, and never caches or returns personal data.
 */
export async function POST(request: Request) {
  const originErr = assertSameOriginJson(request);
  if (originErr) {
    return jsonResponse({ error: "invalid_origin", message: originErr }, 400);
  }

  const ip = extractClientIp(request);
  const rateLimit = await consumeRateLimit(
    `concierge:ip:${ip}`,
    CONCIERGE_RATE_LIMIT,
    CONCIERGE_RATE_WINDOW_SECONDS
  );
  if (!rateLimit.allowed) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((rateLimit.resetAt.getTime() - Date.now()) / 1000)
    );
    return NextResponse.json(
      { error: "rate_limited" },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfterSeconds),
          "Cache-Control": "no-store",
        },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "invalid_json" }, 400);
  }

  const parsed = conciergeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse(
      {
        error: "invalid_request",
        fields: parsed.error.flatten().fieldErrors,
      },
      400
    );
  }

  const { query, locale } = parsed.data;

  try {
    const { items: catalog } = await getPublicSearchIndex();
    const result = buildConciergeReply({ query, locale, catalog });

    return jsonResponse({
      reply: result.reply,
      intent: result.intent,
      source: result.source,
      matches: result.matches,
    });
  } catch (err: unknown) {
    console.error("[api/concierge] POST error:", err);
    return jsonResponse({ error: "concierge_unavailable" }, 500);
  }
}
