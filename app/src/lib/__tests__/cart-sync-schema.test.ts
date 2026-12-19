import { describe, expect, it } from "vitest";
import {
  FREE_SHIPPING_THRESHOLD_PAISA,
  cartSyncItemSchema,
  cartSyncRequestSchema,
  computeSellerFreeShippingProgress,
} from "../cart-sync-schema";
import { BD_FREE_SHIPPING_THRESHOLD_PAISA } from "../format";

const VALID_VARIANT_ID = "550e8400-e29b-41d4-a716-446655440000";

function makeItems(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    variantId: VALID_VARIANT_ID,
    quantity: (i % 50) + 1,
  }));
}

describe("cartSyncItemSchema", () => {
  it("accepts a uuid variant id with an integer quantity between 1 and 50", () => {
    const parsed = cartSyncItemSchema.safeParse({
      variantId: VALID_VARIANT_ID,
      quantity: 12,
    });
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    expect(parsed.data.variantId).toBe(VALID_VARIANT_ID);
    expect(parsed.data.quantity).toBe(12);
  });

  it("rejects a non-uuid variant id", () => {
    expect(
      cartSyncItemSchema.safeParse({ variantId: "HAAT-JAM-01", quantity: 1 })
        .success
    ).toBe(false);
  });

  it("rejects quantity below 1, above 50, and non-integers", () => {
    for (const quantity of [0, -3, 51, 50.5, Number.NaN, "3"]) {
      const parsed = cartSyncItemSchema.safeParse({
        variantId: VALID_VARIANT_ID,
        quantity,
      });
      expect(parsed.success, `quantity=${String(quantity)}`).toBe(false);
    }
  });
});

describe("cartSyncRequestSchema", () => {
  it("accepts an empty item list and a full 50-item list", () => {
    expect(cartSyncRequestSchema.safeParse({ items: [] }).success).toBe(true);

    const full = cartSyncRequestSchema.safeParse({ items: makeItems(50) });
    expect(full.success).toBe(true);
  });

  it("rejects more than 50 items", () => {
    const parsed = cartSyncRequestSchema.safeParse({ items: makeItems(51) });
    expect(parsed.success).toBe(false);
  });

  it("rejects any invalid line item inside the array", () => {
    const parsed = cartSyncRequestSchema.safeParse({
      items: [
        { variantId: VALID_VARIANT_ID, quantity: 2 },
        { variantId: VALID_VARIANT_ID, quantity: 0 },
      ],
    });
    expect(parsed.success).toBe(false);
  });

  it("is strict: unknown top-level keys are rejected", () => {
    const parsed = cartSyncRequestSchema.safeParse({
      items: [],
      guestToken: "abc",
      strict: true,
    });
    expect(parsed.success).toBe(false);
    if (parsed.success) return;
    expect(parsed.error.flatten().formErrors.length).toBeGreaterThan(0);
  });

  it("is strict: a payload without `items` is rejected", () => {
    expect(cartSyncRequestSchema.safeParse({}).success).toBe(false);
    expect(cartSyncRequestSchema.safeParse({ items: "all" }).success).toBe(false);
    expect(cartSyncRequestSchema.safeParse(null).success).toBe(false);
  });

  it("tolerates (and strips) unknown keys on an item, since only the envelope is strict", () => {
    const parsed = cartSyncRequestSchema.safeParse({
      items: [{ variantId: VALID_VARIANT_ID, quantity: 2, sku: "HAAT-JAM-01" }],
    });
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;
    expect(parsed.data.items[0]).toEqual({
      variantId: VALID_VARIANT_ID,
      quantity: 2,
    });
  });
});

describe("computeSellerFreeShippingProgress", () => {
  it("returns zero progress at a ৳0 subtotal", () => {
    expect(computeSellerFreeShippingProgress(0)).toEqual({
      remainingPaisa: FREE_SHIPPING_THRESHOLD_PAISA,
      percent: 0,
      qualified: false,
    });
  });

  it("returns partial progress below the threshold", () => {
    expect(computeSellerFreeShippingProgress(125_000)).toEqual({
      remainingPaisa: 125_000,
      percent: 50,
      qualified: false,
    });

    const small = computeSellerFreeShippingProgress(1);
    expect(small).toEqual({ remainingPaisa: 249_999, percent: 0, qualified: false });

    const nearThreshold = computeSellerFreeShippingProgress(248_750);
    expect(nearThreshold.qualified).toBe(false);
    expect(nearThreshold.remainingPaisa).toBe(1_250);
    expect(nearThreshold.percent).toBeLessThanOrEqual(99);

    const onePaisaShort = computeSellerFreeShippingProgress(249_999);
    expect(onePaisaShort.qualified).toBe(false);
    expect(onePaisaShort.remainingPaisa).toBe(1);
    expect(onePaisaShort.percent).toBeLessThanOrEqual(99);
  });

  it("qualifies exactly at ৳2,500 (250,000 paisa)", () => {
    expect(computeSellerFreeShippingProgress(FREE_SHIPPING_THRESHOLD_PAISA)).toEqual({
      remainingPaisa: 0,
      percent: 100,
      qualified: true,
    });
  });

  it("stays qualified above the threshold, never overshooting percent", () => {
    expect(computeSellerFreeShippingProgress(300_000)).toEqual({
      remainingPaisa: 0,
      percent: 100,
      qualified: true,
    });
  });

  it("treats negative and non-finite subtotals as ৳0", () => {
    expect(computeSellerFreeShippingProgress(-5_000)).toEqual({
      remainingPaisa: FREE_SHIPPING_THRESHOLD_PAISA,
      percent: 0,
      qualified: false,
    });
    expect(computeSellerFreeShippingProgress(Number.NaN)).toEqual({
      remainingPaisa: FREE_SHIPPING_THRESHOLD_PAISA,
      percent: 0,
      qualified: false,
    });
    expect(computeSellerFreeShippingProgress(Number.POSITIVE_INFINITY)).toEqual({
      remainingPaisa: FREE_SHIPPING_THRESHOLD_PAISA,
      percent: 0,
      qualified: false,
    });
  });

  it("keeps the shared ৳2,500 threshold in sync with format.ts", () => {
    expect(FREE_SHIPPING_THRESHOLD_PAISA).toBe(250_000);
    expect(FREE_SHIPPING_THRESHOLD_PAISA).toBe(BD_FREE_SHIPPING_THRESHOLD_PAISA);
  });
});
