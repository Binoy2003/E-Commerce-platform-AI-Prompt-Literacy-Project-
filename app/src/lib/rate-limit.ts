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
 * Extracts client IP from trusted platform headers ONLY when running on that platform
 * (`VERCEL`/`VERCEL_ENV` for `x-vercel-forwarded-for`; explicit `TRUST_CF_HEADERS=true`
 * for `cf-connecting-ip`), falling back to `x-real-ip` and rightmost `x-forwarded-for`
 * hop validated with `net.isIP()` (prevents header-spoofing DoS on self-hosted/Nginx).
 */
export function extractClientIp(request?: Request | null): string {
  if (!request) return "unknown";

  const trustedHeaders: Array<string | null> = [];
  if (process.env.VERCEL || process.env.VERCEL_ENV) {
    trustedHeaders.push(request.headers.get("x-vercel-forwarded-for"));
  }
  if (process.env.TRUST_CF_HEADERS === "true") {
    trustedHeaders.push(request.headers.get("cf-connecting-ip"));
  }
  trustedHeaders.push(request.headers.get("x-real-ip"));

  for (const val of trustedHeaders) {
    const first = val?.split(",")[0];
    const valid = normalizeValidIp(first);
    if (valid) return valid;
  }

  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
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

  // Require Origin or Sec-Fetch-Site: same-origin on mutating verbs
  const isMutating = method === "POST" || method === "PUT" || method === "PATCH" || method === "DELETE";
  if (isMutating) {
    if (method !== "DELETE") {
      const contentType = request.headers.get("content-type") ?? "";
      if (!contentType.toLowerCase().includes("application/json")) {
        return "Content-Type must be application/json";
      }
    }

    const origin = request.headers.get("origin");
    const secFetchSite = request.headers.get("sec-fetch-site");

    if (!origin && secFetchSite !== "same-origin") {
      return "Missing Origin or same-origin Sec-Fetch-Site header";
    }

    // Require Sec-Fetch-Site: same-origin whenever provided on mutating requests
    if (secFetchSite && secFetchSite !== "same-origin") {
      return "Sec-Fetch-Site must be same-origin for mutating requests";
    }

    if (origin) {
      let incoming: URL;
      try {
        incoming = new URL(origin);
      } catch {
        return "Malformed Origin header";
      }

      if (incoming.protocol !== "http:" && incoming.protocol !== "https:") {
        return "Invalid Origin protocol";
      }

      const nextUrlOrigin = (request as { nextUrl?: { origin?: string } }).nextUrl?.origin;
      let requestOrigin = nextUrlOrigin && nextUrlOrigin !== "null" ? nextUrlOrigin : null;
      if (!requestOrigin && request.url) {
        try {
          const parsedUrl = new URL(request.url);
          if (parsedUrl.origin !== "null") {
            requestOrigin = parsedUrl.origin;
          }
        } catch {
          requestOrigin = null;
        }
      }

      let configuredOrigin: string | null = null;
      if (process.env.NEXT_PUBLIC_APP_URL) {
        try {
          configuredOrigin = new URL(process.env.NEXT_PUBLIC_APP_URL).origin;
        } catch {
          configuredOrigin = null;
        }
      }

      const host = request.headers.get("host")?.trim().toLowerCase();
      const forwardedProto = request.headers
        .get("x-forwarded-proto")
        ?.split(",")[0]
        ?.trim()
        .toLowerCase();
      const reqProto =
        forwardedProto === "https" || forwardedProto === "http"
          ? forwardedProto
          : incoming.protocol.replace(/:$/, "");

      const allowedOrigins = new Set<string>();
      if (requestOrigin) allowedOrigins.add(requestOrigin);
      if (configuredOrigin) allowedOrigins.add(configuredOrigin);
      if (
        host &&
        (host === "localhost" ||
          host === "127.0.0.1" ||
          host.startsWith("localhost:") ||
          host.startsWith("127.0.0.1:"))
      ) {
        allowedOrigins.add(`${reqProto}://${host}`);
      }

      if (allowedOrigins.size === 0 || !allowedOrigins.has(incoming.origin)) {
        return "Invalid request origin";
      }

      if (host && incoming.host.toLowerCase() !== host) {
        return "Origin host mismatch";
      }
    }
  }

  return null;
}
