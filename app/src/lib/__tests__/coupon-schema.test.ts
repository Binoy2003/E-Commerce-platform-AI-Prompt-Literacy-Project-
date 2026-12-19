import { describe, expect, it } from "vitest";
import {
  DEMO_COUPONS,
  computeCouponDiscountPaisa,
  validateCouponRequestSchema,
  type CouponForDiscount,
  type DemoCoupon,
} from "../coupon-schema";

function getDemoCoupon(code: "EID15" | "BOISHAKH10"): DemoCoupon {
  const coupon = DEMO_COUPONS.find((item) => item.code === code);
  if (!coupon) throw new Error(`Missing demo coupon ${code}`);
  return coupon;
}

describe("DEMO_COUPONS", () => {
  it("defines exactly EID15 and BOISHAKH10 with the launch terms", () => {
    expect(DEMO_COUPONS).toHaveLength(2);

    const eid15 = getDemoCoupon("EID15");
    expect(eid15).toMatchObject({
      code: "EID15",
      type: "percent",
      value: 15,
      minSubtotalPaisa: 150_000,
      maxDiscountPaisa: 100_000,
    });

    const boishakh10 = getDemoCoupon("BOISHAKH10");
    expect(boishakh10).toMatchObject({
      code: "BOISHAKH10",
      type: "percent",
      value: 10,
      minSubtotalPaisa: 100_000,
      maxDiscountPaisa: 50_000,
    });
  });
});

describe("validateCouponRequestSchema", () => {
  it("trims and uppercases the code and accepts integer paisa subtotals", () => {
    const parsed = validateCouponRequestSchema.safeParse({
      code: "  eid15  ",
      subtotalPaisa: 200_000,
    });
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;
    expect(parsed.data).toEqual({ code: "EID15", subtotalPaisa: 200_000 });
  });

  it("accepts boundary code lengths 3 and 32 and subtotal bounds", () => {
    expect(
      validateCouponRequestSchema.safeParse({
        code: "abc",
        subtotalPaisa: 0,
      }).success
    ).toBe(true);
    expect(
      validateCouponRequestSchema.safeParse({
        code: "a".repeat(32),
        subtotalPaisa: 500_000_000,
      }).success
    ).toBe(true);
  });

  it("rejects codes outside 3..32 characters after trimming", () => {
    for (const code of ["ab", "  ab  ", "a".repeat(33), "   ", "", 123]) {
      expect(
        validateCouponRequestSchema.safeParse({
          code,
          subtotalPaisa: 100_000,
        }).success,
        `code=${String(code)}`
      ).toBe(false);
    }
  });

  it("rejects invalid subtotal amounts (negative, float, too large, non-number)", () => {
    for (const subtotalPaisa of [
      -1,
      1.5,
      500_000_001,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      "150000",
    ]) {
      expect(
        validateCouponRequestSchema.safeParse({
          code: "EID15",
          subtotalPaisa,
        }).success,
        `subtotal=${String(subtotalPaisa)}`
      ).toBe(false);
    }
  });

  it("is strict and rejects unknown keys or missing fields", () => {
    expect(
      validateCouponRequestSchema.safeParse({
        code: "EID15",
        subtotalPaisa: 150_000,
        extra: true,
      }).success
    ).toBe(false);
    expect(validateCouponRequestSchema.safeParse({ code: "EID15" }).success).toBe(false);
    expect(validateCouponRequestSchema.safeParse(null).success).toBe(false);
  });
});

describe("computeCouponDiscountPaisa", () => {
  it("computes EID15 15% off with minimum ৳1,500 and maximum ৳1,000 discount", () => {
    const eid15 = getDemoCoupon("EID15");

    expect(computeCouponDiscountPaisa(eid15, 149_999)).toBe(0);
    expect(computeCouponDiscountPaisa(eid15, 150_000)).toBe(22_500);
    expect(computeCouponDiscountPaisa(eid15, 200_000)).toBe(30_000);

    // 15% of ৳10,000 = ৳1,500, capped at ৳1,000 (100,000 paisa)
    expect(computeCouponDiscountPaisa(eid15, 1_000_000)).toBe(100_000);
    expect(computeCouponDiscountPaisa(eid15, 5_000_000)).toBe(100_000);
  });

  it("computes BOISHAKH10 10% off with minimum ৳1,000 and maximum ৳500 discount", () => {
    const boishakh10 = getDemoCoupon("BOISHAKH10");

    expect(computeCouponDiscountPaisa(boishakh10, 99_999)).toBe(0);
    expect(computeCouponDiscountPaisa(boishakh10, 100_000)).toBe(10_000);
    expect(computeCouponDiscountPaisa(boishakh10, 250_000)).toBe(25_000);

    // 10% of ৳6,000 = ৳600, capped at ৳500 (50,000 paisa)
    expect(computeCouponDiscountPaisa(boishakh10, 600_000)).toBe(50_000);
    expect(computeCouponDiscountPaisa(boishakh10, 10_000_000)).toBe(50_000);
  });

  it("supports fixed coupons, enforces minSubtotalPaisa and clamps to subtotal", () => {
    const fixed: CouponForDiscount = {
      type: "fixed",
      value: 75_000,
      minSubtotalPaisa: 100_000,
      maxDiscountPaisa: null,
    };

    expect(computeCouponDiscountPaisa(fixed, 99_999)).toBe(0);
    expect(computeCouponDiscountPaisa(fixed, 100_000)).toBe(75_000);
    // Clamp fixed discount to a smaller subtotal (when min allows it).
    const smallFixed: CouponForDiscount = {
      type: "fixed",
      value: 500_000,
      minSubtotalPaisa: 0,
      maxDiscountPaisa: null,
    };
    expect(computeCouponDiscountPaisa(smallFixed, 12_345)).toBe(12_345);

    expect(
      computeCouponDiscountPaisa(
        { type: "fixed", value: 50_000, minSubtotalPaisa: 0, maxDiscountPaisa: 20_000 },
        100_000
      )
    ).toBe(20_000);
  });

  it("returns exact integer paisa for odd prices and clamps percent above 100", () => {
    const eid15 = getDemoCoupon("EID15");
    // 15% of ৳1,533.33 = ৳229.9995 -> floor to 22,999 paisa
    expect(computeCouponDiscountPaisa(eid15, 153_333)).toBe(22_999);
    expect(Number.isInteger(computeCouponDiscountPaisa(eid15, 153_333))).toBe(true);

    const absurdPercent: CouponForDiscount = {
      type: "percent",
      value: 250,
      minSubtotalPaisa: 0,
      maxDiscountPaisa: null,
    };
    expect(computeCouponDiscountPaisa(absurdPercent, 50_000)).toBe(50_000);
  });

  it("never returns negative or non-integer discounts for invalid inputs", () => {
    const eid15 = getDemoCoupon("EID15");
    expect(computeCouponDiscountPaisa(eid15, -100_000)).toBe(0);
    expect(computeCouponDiscountPaisa(eid15, 0)).toBe(0);
    expect(computeCouponDiscountPaisa(eid15, Number.NaN)).toBe(0);
    expect(computeCouponDiscountPaisa(eid15, Number.POSITIVE_INFINITY)).toBe(0);

    const badValue: CouponForDiscount = {
      type: "fixed",
      value: -500,
      minSubtotalPaisa: 0,
      maxDiscountPaisa: null,
    };
    expect(computeCouponDiscountPaisa(badValue, 100_000)).toBe(0);
  });
});
