import { z } from "zod";

/**
 * Shared coupon validation schema and integer-paisa discount helper (P3-06).
 *
 * Pure module (no server-only or database imports) so it can be imported safely
 * from API routes, UI components, and Vitest unit tests.
 */

export const validateCouponRequestSchema = z
  .object({
    code: z.string().trim().toUpperCase().min(3).max(32),
    subtotalPaisa: z.number().int().min(0).max(500_000_000),
  })
  .strict();

export type ValidateCouponRequest = z.infer<typeof validateCouponRequestSchema>;

export type CouponType = "percent" | "fixed";

export interface CouponForDiscount {
  type: CouponType;
  value: number;
  minSubtotalPaisa: number;
  maxDiscountPaisa?: number | null;
}

export interface DemoCoupon extends Omit<CouponForDiscount, "maxDiscountPaisa"> {
  code: "EID15" | "BOISHAKH10";
  maxDiscountPaisa: number | null;
  descriptionEn: string;
  descriptionBn: string;
  startsAt: Date | null;
  expiresAt: Date | null;
  usageLimit: number | null;
  usedCount: number;
}

/**
 * Deterministic fallback coupons used ONLY when `SKIP_ENV_VALIDATION === "1"`
 * (offline demo / build checks without a database).
 *
 * - EID15: 15% off, minimum order ৳1,500 (150,000 paisa), cap ৳1,000 (100,000 paisa)
 * - BOISHAKH10: 10% off, minimum order ৳1,000 (100,000 paisa), cap ৳500 (50,000 paisa)
 */
export const DEMO_COUPONS: readonly DemoCoupon[] = [
  {
    code: "EID15",
    type: "percent",
    value: 15,
    minSubtotalPaisa: 150_000,
    maxDiscountPaisa: 100_000,
    descriptionEn: "Eid special — 15% off orders over ৳1,500 (max ৳1,000 off)",
    descriptionBn: "ঈদ বিশেষ অফার — ৳১,৫০০ এর বেশি অর্ডারে ১৫% ছাড় (সর্বোচ্চ ৳১,০০০)",
    startsAt: null,
    expiresAt: null,
    usageLimit: null,
    usedCount: 0,
  },
  {
    code: "BOISHAKH10",
    type: "percent",
    value: 10,
    minSubtotalPaisa: 100_000,
    maxDiscountPaisa: 50_000,
    descriptionEn: "Boishakh special — 10% off orders over ৳1,000 (max ৳500 off)",
    descriptionBn: "বৈশাখ বিশেষ অফার — ৳১,০০০ এর বেশি অর্ডারে ১০% ছাড় (সর্বোচ্চ ৳৫০০)",
    startsAt: null,
    expiresAt: null,
    usageLimit: null,
    usedCount: 0,
  },
] as const;

/**
 * Computes an exact integer discount in paisa for a valid subtotal.
 *
 * Rules:
 * - Non-finite or negative subtotals return 0.
 * - Subtotal below `minSubtotalPaisa` returns 0.
 * - `"percent"`: floor(subtotal * value / 100) using integer-safe arithmetic.
 * - `"fixed"`: `value` paisa.
 * - Enforces optional `maxDiscountPaisa` cap and clamps to the subtotal.
 */
export function computeCouponDiscountPaisa(
  coupon: CouponForDiscount,
  subtotalPaisa: number
): number {
  if (!Number.isFinite(subtotalPaisa) || subtotalPaisa <= 0) return 0;

  const safeSubtotal = Math.floor(subtotalPaisa);
  if (safeSubtotal <= 0) return 0;

  const minSubtotal = Number.isFinite(coupon.minSubtotalPaisa)
    ? Math.max(0, Math.floor(coupon.minSubtotalPaisa))
    : 0;
  if (safeSubtotal < minSubtotal) return 0;

  if (!Number.isFinite(coupon.value) || coupon.value <= 0) return 0;

  let rawDiscount: number;
  if (coupon.type === "percent") {
    // Keep values bounded to 0–100 so a malformed row can never amplify.
    const percent = Math.min(100, Math.max(0, coupon.value));
    // Product stays within Number.MAX_SAFE_INTEGER for the schema's max subtotal
    // (500,000,000 * 100 = 5e10 < 9e15), so floor() is exact.
    rawDiscount = Math.floor((safeSubtotal * percent) / 100);
  } else if (coupon.type === "fixed") {
    rawDiscount = Math.floor(coupon.value);
  } else {
    return 0;
  }

  if (rawDiscount <= 0) return 0;

  const cap =
    coupon.maxDiscountPaisa !== null &&
    coupon.maxDiscountPaisa !== undefined &&
    Number.isFinite(coupon.maxDiscountPaisa) &&
    coupon.maxDiscountPaisa >= 0
      ? Math.floor(coupon.maxDiscountPaisa)
      : Number.POSITIVE_INFINITY;

  return Math.max(0, Math.min(rawDiscount, cap, safeSubtotal));
}
