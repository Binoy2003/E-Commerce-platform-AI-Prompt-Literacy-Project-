import { describe, expect, it } from "vitest";
import { sellerInventoryUpdateSchema } from "../seller-inventory-schema";

describe("Seller Inventory Update schema", () => {
  const validPayload = {
    variantId: "550e8400-e29b-41d4-a716-446655440000",
    onHand: 100,
    reason: "Restocked from supplier",
  };

  it("accepts a valid payload with required fields", () => {
    const parsed = sellerInventoryUpdateSchema.safeParse(validPayload);
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    expect(parsed.data.variantId).toBe(validPayload.variantId);
    expect(parsed.data.onHand).toBe(validPayload.onHand);
    expect(parsed.data.reason).toBe(validPayload.reason);
  });

  it("accepts optional lowStockThreshold field", () => {
    const payload = {
      ...validPayload,
      lowStockThreshold: 10,
    };
    const parsed = sellerInventoryUpdateSchema.safeParse(payload);
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    expect(parsed.data.lowStockThreshold).toBe(10);
  });

  it("provides default reason when not provided", () => {
    const payload = {
      variantId: "550e8400-e29b-41d4-a716-446655440000",
      onHand: 50,
    };
    const parsed = sellerInventoryUpdateSchema.safeParse(payload);
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    expect(parsed.data.reason).toBe("Manual inventory update");
  });

  it("rejects invalid UUID format for variantId", () => {
    expect(
      sellerInventoryUpdateSchema.safeParse({ ...validPayload, variantId: "not-a-uuid" })
        .success
    ).toBe(false);
    expect(
      sellerInventoryUpdateSchema.safeParse({ ...validPayload, variantId: "550e8400" })
        .success
    ).toBe(false);
    expect(
      sellerInventoryUpdateSchema.safeParse({ ...validPayload, variantId: "" })
        .success
    ).toBe(false);
  });

  it("validates onHand bounds: 0 to 1,000,000", () => {
    const validOnHands = [0, 1, 100, 1000000];
    for (const onHand of validOnHands) {
      expect(
        sellerInventoryUpdateSchema.safeParse({ ...validPayload, onHand }).success,
        `onHand ${onHand}`
      ).toBe(true);
    }

    const invalidOnHands = [
      -1,
      1000001,
      1.5,
      "100",
      Number.NaN,
      Number.POSITIVE_INFINITY,
      null,
    ];
    for (const onHand of invalidOnHands) {
      expect(
        sellerInventoryUpdateSchema.safeParse({ ...validPayload, onHand }).success,
        `onHand ${String(onHand)}`
      ).toBe(false);
    }
  });

  it("validates lowStockThreshold bounds: 0 to 10,000", () => {
    const validThresholds = [0, 1, 3, 100, 10000];
    for (const threshold of validThresholds) {
      expect(
        sellerInventoryUpdateSchema.safeParse({
          ...validPayload,
          lowStockThreshold: threshold,
        }).success,
        `threshold ${threshold}`
      ).toBe(true);
    }

    const invalidThresholds = [
      -1,
      10001,
      1.5,
      "10",
      Number.NaN,
      Number.POSITIVE_INFINITY,
    ];
    for (const threshold of invalidThresholds) {
      expect(
        sellerInventoryUpdateSchema.safeParse({
          ...validPayload,
          lowStockThreshold: threshold,
        }).success,
        `threshold ${String(threshold)}`
      ).toBe(false);
    }
  });

  it("validates reason max length of 120 characters", () => {
    const shortReason = "Updated stock count";
    const maxReason = "a".repeat(120);
    const tooLongReason = "a".repeat(121);

    expect(
      sellerInventoryUpdateSchema.safeParse({ ...validPayload, reason: shortReason })
        .success
    ).toBe(true);
    expect(
      sellerInventoryUpdateSchema.safeParse({ ...validPayload, reason: maxReason })
        .success
    ).toBe(true);
    expect(
      sellerInventoryUpdateSchema.safeParse({ ...validPayload, reason: tooLongReason })
        .success
    ).toBe(false);
  });

  it("rejects non-string reason", () => {
    expect(
      sellerInventoryUpdateSchema.safeParse({ ...validPayload, reason: 123 }).success
    ).toBe(false);
    expect(
      sellerInventoryUpdateSchema.safeParse({ ...validPayload, reason: true }).success
    ).toBe(false);
    expect(
      sellerInventoryUpdateSchema.safeParse({ ...validPayload, reason: null }).success
    ).toBe(false);
  });

  it("rejects extra fields not defined in schema", () => {
    expect(
      sellerInventoryUpdateSchema.safeParse({
        ...validPayload,
        sellerId: "550e8400-e29b-41d4-a716-446655440001",
        updatedAt: new Date().toISOString(),
      }).success
    ).toBe(false);
  });

  it("handles edge case: onHand exactly at boundaries", () => {
    const minCase = sellerInventoryUpdateSchema.safeParse({
      ...validPayload,
      onHand: 0,
    });
    expect(minCase.success).toBe(true);
    if (minCase.success) {
      expect(minCase.data.onHand).toBe(0);
    }

    const maxCase = sellerInventoryUpdateSchema.safeParse({
      ...validPayload,
      onHand: 1_000_000,
    });
    expect(maxCase.success).toBe(true);
    if (maxCase.success) {
      expect(maxCase.data.onHand).toBe(1_000_000);
    }
  });

  it("handles empty reason string", () => {
    const result = sellerInventoryUpdateSchema.safeParse({
      ...validPayload,
      reason: "",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.reason).toBe("");
    }
  });
});
