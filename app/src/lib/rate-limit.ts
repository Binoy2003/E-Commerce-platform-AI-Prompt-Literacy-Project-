import "server-only";
import { isIP } from "node:net";
import { sql } from "drizzle-orm";
import { rawDb } from "@/db/raw";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: Date;
}

/**
 * Zero-Redis Postgres UNLOGGED table rate limiter (ADR-008 / SEC-06).
 * Atomically increments hits inside a fixed time window and opportunistically prunes
 * expired rows to bound table size.
 */
export async function consumeRateLimit(
  bucketKey: string,
  limit: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  const safeLimit = Math.max(1, Math.floor(limit));
  const safeWindow = Math.max(1, Math.floor(windowSeconds));
  const boundedKey = bucketKey.slice(0, 160);

  try {
    // Opportunistic TTL cleanup (~5% of writes) prevents unbounded UNLOGGED table growth
    if (Math.random() < 0.05) {
      await rawDb.execute(
        sql`DELETE FROM public.rate_limit_buckets WHERE window_reset_at < now()`
      );
    }

    const rows = await rawDb.execute<{ hits: number; window_reset_at: string }>(sql`
      INSERT INTO public.rate_limit_buckets (bucket_key, hits, window_reset_at)
      VALUES (${boundedKey}, 1, now() + (${safeWindow}::text || ' seconds')::interval)
      ON CONFLICT (bucket_key) DO UPDATE
      SET
        hits = CASE
          WHEN public.rate_limit_buckets.window_reset_at <= now() THEN 1
          ELSE public.rate_limit_buckets.hits + 1
        END,
        window_reset_at = CASE
          WHEN public.rate_limit_buckets.window_reset_at <= now()
            THEN now() + (${safeWindow}::text || ' seconds')::interval
          ELSE public.rate_limit_buckets.window_reset_at
        END
      RETURNING hits, window_reset_at
    `);

    const row = rows[0];
    const hits = Number(row?.hits ?? 1);
    const resetAt = row?.window_reset_at
      ? new Date(row.window_reset_at)
      : new Date(Date.now() + safeWindow * 1000);

    return {
      allowed: hits <= safeLimit,
      remaining: Math.max(0, safeLimit - hits),
      resetAt,
    };
  } catch (err) {
    console.error("[rate-limit] DB error; failing closed for auth safety:", err);
    return {
      allowed: false,
      remaining: 0,
      resetAt: new Date(Date.now() + safeWindow * 1000),
    };
  }
}

function normalizeValidIp(raw?: string | null): string | null {
  if (!raw) return null;
  const candidate = raw.trim().replace(/^\[|\]$/g, "");
  return isIP(candidate) ? candidate : null;
}

/**
 * Extracts client IP from trusted edge/platform headers first (Vercel/Cloudflare/proxy),
 * falling back to the right-most proxy-appended X-Forwarded-For hop and validating with
 * `net.isIP()` so spoofed garbage values cannot bypass IP rate limits (P1).
 */
export function extractClientIp(request: Request): string {
  const platformHeaders = [
    request.headers.get("x-vercel-forwarded-for"),
    request.headers.get("cf-connecting-ip"),
    request.headers.get("x-real-ip"),
  ];
  for (const val of platformHeaders) {
    const first = val?.split(",")[0];
    const valid = normalizeValidIp(first);
    if (valid) return valid;
  }

  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
    // Use rightmost proxy-appended IP (harder to spoof behind proxy_add_x_forwarded_for)
    const parts = xff.split(",").map((p) => p.trim()).filter(Boolean);
    for (let i = parts.length - 1; i >= 0; i--) {
      const valid = normalizeValidIp(parts[i]);
      if (valid) return valid;
    }
  }

  return "unknown";
}

export function assertSameOriginJson(request: Request): string | null {
  const method = request.method.toUpperCase();
  if (method === "POST" || method === "PUT" || method === "PATCH") {
    const contentType = request.headers.get("content-type") ?? "";
    if (!contentType.toLowerCase().includes("application/json")) {
      return "Content-Type must be application/json";
    }
  }

  const origin = request.headers.get("origin");
  if (origin) {
    const allowedOrigin = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
    try {
      const incoming = new URL(origin);
      const expected = new URL(allowedOrigin);
      const host = request.headers.get("host");
      if (incoming.origin !== expected.origin && incoming.host !== host) {
        return "Invalid request origin";
      }
    } catch {
      return "Malformed Origin header";
    }
  }

  return null;
}
