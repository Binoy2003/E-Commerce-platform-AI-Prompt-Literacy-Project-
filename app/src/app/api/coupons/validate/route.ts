import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { asAnon } from "@/db";
import { coupons } from "@/db/schema";
import {
  computeCouponDiscountPaisa,
  DEMO_COUPONS,
  validateCouponRequestSchema,
  type CouponType,
} from "@/lib/coupon-schema";
import { assertSameOriginJson, consumeRateLimit, extractClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;
const COUPON_RATE_LIMIT = 30;
const COUPON_RATE_WINDOW_SECONDS = 60;

interface CouponRecord {
  code: string;
  type: CouponType;
  value: number;
  minSubtotalPaisa: number;
  maxDiscountPaisa: number | null;
  descriptionEn: string;
  descriptionBn: string;
  startsAt: Date | null;
  expiresAt: Date | null;
  usageLimit: number | null;
  usedCount: number;
}

type CouponValidationResponse =
  | {
      valid: true;
      code: string;
      discountPaisa: number;
      finalSubtotalPaisa: number;
      descriptionEn: string;
      descriptionBn: string;
    }
  | { valid: false; reason: string };

function jsonResponse(
  body: CouponValidationResponse,
  status = 200
): NextResponse {
  return NextResponse.json(body, { status, headers: NO_STORE_HEADERS });
}

function findDemoCoupon(code: string): CouponRecord | null {
  const match = DEMO_COUPONS.find((coupon) => coupon.code === code);
  return match ? { ...match } : null;
}

async function findCoupon(code: string): Promise<CouponRecord | null> {
  // Static fallback is permitted ONLY for SKIP_ENV_VALIDATION === "1" (offline demo/build).
  if (process.env.SKIP_ENV_VALIDATION === "1") {
    return findDemoCoupon(code);
  }

  const [row] = await asAnon((tx) =>
    tx
      .select({
        code: coupons.code,
        type: coupons.type,
        value: coupons.value,
        minSubtotalPaisa: coupons.minSubtotalPaisa,
        maxDiscountPaisa: coupons.maxDiscountPaisa,
        descriptionEn: coupons.descriptionEn,
        descriptionBn: coupons.descriptionBn,
        startsAt: coupons.startsAt,
        expiresAt: coupons.expiresAt,
        usageLimit: coupons.usageLimit,
        usedCount: coupons.usedCount,
      })
      .from(coupons)
      // `coupons.code` is CITEXT; casting the bound text parameter preserves
      // case-insensitive lookup semantics (Postgres would otherwise cast the
      // column to text and compare case-sensitively).
      .where(sql`${coupons.code} = ${code}::citext`)
      .limit(1)
  );

  if (!row) return null;

  return {
    code: row.code,
    type: row.type,
    value: row.value,
    minSubtotalPaisa: row.minSubtotalPaisa,
    maxDiscountPaisa: row.maxDiscountPaisa ?? null,
    descriptionEn: row.descriptionEn,
    descriptionBn: row.descriptionBn,
    startsAt: row.startsAt ?? null,
    expiresAt: row.expiresAt ?? null,
    usageLimit: row.usageLimit ?? null,
    usedCount: row.usedCount,
  };
}

/**
 * POST /api/coupons/validate
 * Validates a coupon code against public.coupons (read-only `haat_anon` RLS pool)
 * and returns the exact integer discount without persisting or collecting PII.
 */
export async function POST(request: Request) {
  const originErr = assertSameOriginJson(request);
  if (originErr) {
    return jsonResponse({ valid: false, reason: originErr }, 400);
  }

  const ip = extractClientIp(request);
  const rateLimit = await consumeRateLimit(
    `coupons:validate:ip:${ip}`,
    COUPON_RATE_LIMIT,
    COUPON_RATE_WINDOW_SECONDS
  );
  if (!rateLimit.allowed) {
    return jsonResponse({ valid: false, reason: "rate_limited" }, 429);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ valid: false, reason: "invalid_request" }, 400);
  }

  const parsed = validateCouponRequestSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse({ valid: false, reason: "invalid_request" }, 400);
  }

  const { code, subtotalPaisa } = parsed.data;

  try {
    const coupon = await findCoupon(code);
    if (!coupon) {
      return jsonResponse({ valid: false, reason: "coupon_not_found" });
    }

    const now = Date.now();
    if (coupon.startsAt && coupon.startsAt.getTime() > now) {
      return jsonResponse({ valid: false, reason: "coupon_not_started" });
    }
    if (coupon.expiresAt && coupon.expiresAt.getTime() <= now) {
      return jsonResponse({ valid: false, reason: "coupon_expired" });
    }
    if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
      return jsonResponse({ valid: false, reason: "usage_limit_reached" });
    }
    if (subtotalPaisa < coupon.minSubtotalPaisa) {
      return jsonResponse({ valid: false, reason: "min_subtotal_not_met" });
    }

    const discountPaisa = computeCouponDiscountPaisa(coupon, subtotalPaisa);
    if (discountPaisa <= 0) {
      return jsonResponse({ valid: false, reason: "coupon_not_applicable" });
    }

    return jsonResponse({
      valid: true,
      code: coupon.code.toUpperCase(),
      discountPaisa,
      finalSubtotalPaisa: Math.max(0, subtotalPaisa - discountPaisa),
      descriptionEn: coupon.descriptionEn,
      descriptionBn: coupon.descriptionBn,
    });
  } catch (err: unknown) {
    console.error("[api/coupons/validate] POST error:", err);
    return jsonResponse({ valid: false, reason: "validation_unavailable" }, 500);
  }
}
