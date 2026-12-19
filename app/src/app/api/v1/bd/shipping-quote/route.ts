import { NextResponse } from "next/server";
import { z } from "zod";
import { rfc9457Error } from "@/lib/api-key-auth";
import {
  computeBdShippingQuote,
  MAX_QUOTE_SELLER_COUNT,
  resolveBdDistrict,
} from "@/lib/bd-delivery";
import { consumeRateLimit, extractClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const NO_STORE = "no-store";
const API_VERSION = "2026-12-01";
const QUOTE_RATE_LIMIT = 60;
const QUOTE_RATE_WINDOW_SECONDS = 60;

const shippingQuoteSchema = z
  .object({
    district: z.string().trim().min(1).max(80),
    subtotalPaisa: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
    sellerCount: z.number().int().min(1).max(MAX_QUOTE_SELLER_COUNT),
  })
  .strict();

function problemResponse(
  status: number,
  title: string,
  detail: string,
  headers: Record<string, string>
): NextResponse {
  return new NextResponse(JSON.stringify(rfc9457Error(status, title, detail)), {
    status,
    headers: {
      "Content-Type": "application/problem+json",
      ...headers,
    },
  });
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const ip = extractClientIp(request);
    const rateLimit = await consumeRateLimit(
      `commercial:bd:shipping-quote:ip:${ip}`,
      QUOTE_RATE_LIMIT,
      QUOTE_RATE_WINDOW_SECONDS
    );

    const rateLimitHeaders: Record<string, string> = {
      "RateLimit-Limit": String(QUOTE_RATE_LIMIT),
      "RateLimit-Remaining": String(rateLimit.remaining),
      "RateLimit-Reset": String(
        Math.ceil(rateLimit.resetAt.getTime() / 1000)
      ),
      "X-API-Version": API_VERSION,
    };

    if (!rateLimit.allowed) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((rateLimit.resetAt.getTime() - Date.now()) / 1000)
      );
      return problemResponse(
        429,
        "Too Many Requests",
        "Rate limit exceeded. Please retry after the reset window.",
        {
          ...rateLimitHeaders,
          "RateLimit-Remaining": "0",
          "Retry-After": String(retryAfterSeconds),
          "Cache-Control": NO_STORE,
        }
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return problemResponse(
        400,
        "Bad Request",
        "Request body must be valid JSON.",
        { ...rateLimitHeaders, "Cache-Control": NO_STORE }
      );
    }

    const parsed = shippingQuoteSchema.safeParse(rawBody);
    if (!parsed.success) {
      const detail = parsed.error.issues
        .map((issue) => {
          const path = issue.path.join(".");
          return path ? `${path}: ${issue.message}` : issue.message;
        })
        .join("; ");

      return problemResponse(
        400,
        "Bad Request",
        `Invalid shipping quote request: ${detail}`,
        { ...rateLimitHeaders, "Cache-Control": NO_STORE }
      );
    }

    const resolvedDistrict = resolveBdDistrict(parsed.data.district);
    if (!resolvedDistrict) {
      return problemResponse(
        400,
        "Bad Request",
        `Unknown district: ${parsed.data.district}`,
        { ...rateLimitHeaders, "Cache-Control": NO_STORE }
      );
    }

    const quote = computeBdShippingQuote({
      district: resolvedDistrict,
      subtotalPaisa: parsed.data.subtotalPaisa,
      sellerCount: parsed.data.sellerCount,
    });

    return NextResponse.json(quote, {
      headers: {
        ...rateLimitHeaders,
        "Cache-Control": NO_STORE,
      },
    });
  } catch (err) {
    console.error("[api/v1/bd/shipping-quote] Unexpected failure:", err);
    return problemResponse(
      500,
      "Internal Server Error",
      "Shipping quote is temporarily unavailable.",
      { "Cache-Control": NO_STORE, "X-API-Version": API_VERSION }
    );
  }
}
