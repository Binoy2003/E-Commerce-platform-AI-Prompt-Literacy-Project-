import { describe, expect, it } from "vitest";
import {
  BD_COURIERS,
  isAllowedShipmentTransition,
  updateShipmentStatusSchema,
} from "../seller-order-schema";

const VALID_SHIPMENT_ID = "550e8400-e29b-41d4-a716-446655440000";

describe("isAllowedShipmentTransition", () => {
  it("allows pending -> packed and pending -> cancelled", () => {
    expect(isAllowedShipmentTransition("pending", "packed")).toBe(true);
    expect(isAllowedShipmentTransition("pending", "cancelled")).toBe(true);
  });

  it("allows packed -> shipped and packed -> cancelled", () => {
    expect(isAllowedShipmentTransition("packed", "shipped")).toBe(true);
    expect(isAllowedShipmentTransition("packed", "cancelled")).toBe(true);
  });

  it("allows shipped -> delivered only", () => {
    expect(isAllowedShipmentTransition("shipped", "delivered")).toBe(true);
    expect(isAllowedShipmentTransition("shipped", "cancelled")).toBe(false);
    expect(isAllowedShipmentTransition("shipped", "packed")).toBe(false);
    expect(isAllowedShipmentTransition("shipped", "pending")).toBe(false);
  });

  it("allows no transitions out of delivered or cancelled", () => {
    for (const to of [
      "pending",
      "packed",
      "shipped",
      "delivered",
      "cancelled",
    ]) {
      expect(isAllowedShipmentTransition("delivered", to), `delivered -> ${to}`).toBe(false);
      expect(isAllowedShipmentTransition("cancelled", to), `cancelled -> ${to}`).toBe(false);
    }
  });

  it("rejects skipping states and backwards moves", () => {
    expect(isAllowedShipmentTransition("pending", "shipped")).toBe(false);
    expect(isAllowedShipmentTransition("pending", "delivered")).toBe(false);
    expect(isAllowedShipmentTransition("pending", "pending")).toBe(false);
    expect(isAllowedShipmentTransition("packed", "delivered")).toBe(false);
    expect(isAllowedShipmentTransition("packed", "pending")).toBe(false);
    expect(isAllowedShipmentTransition("packed", "packed")).toBe(false);
    expect(isAllowedShipmentTransition("shipped", "shipped")).toBe(false);
  });

  it("rejects unknown or legacy statuses", () => {
    expect(isAllowedShipmentTransition("processing", "shipped")).toBe(false);
    expect(isAllowedShipmentTransition("pending", "processing")).toBe(false);
    expect(isAllowedShipmentTransition("unknown", "packed")).toBe(false);
    expect(isAllowedShipmentTransition("", "packed")).toBe(false);
  });
});

describe("updateShipmentStatusSchema", () => {
  it("accepts a minimal valid payload", () => {
    const parsed = updateShipmentStatusSchema.safeParse({
      shipmentId: VALID_SHIPMENT_ID,
      status: "packed",
    });
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;
    expect(parsed.data).toEqual({
      shipmentId: VALID_SHIPMENT_ID,
      status: "packed",
    });
  });

  it("accepts all valid shipment statuses", () => {
    for (const status of [
      "pending",
      "packed",
      "shipped",
      "delivered",
      "cancelled",
    ]) {
      expect(
        updateShipmentStatusSchema.safeParse({
          shipmentId: VALID_SHIPMENT_ID,
          status,
        }).success,
        `status=${status}`
      ).toBe(true);
    }
  });

  it("rejects invalid shipment statuses", () => {
    for (const status of [
      "processing",
      "refunded",
      "PACKED",
      "",
      null,
      undefined,
      1,
    ]) {
      expect(
        updateShipmentStatusSchema.safeParse({
          shipmentId: VALID_SHIPMENT_ID,
          status,
        }).success,
        `status=${String(status)}`
      ).toBe(false);
    }
  });

  it("rejects invalid shipmentId UUIDs", () => {
    for (const shipmentId of [
      "",
      "not-a-uuid",
      "550e8400",
      null,
      undefined,
      123,
    ]) {
      expect(
        updateShipmentStatusSchema.safeParse({
          shipmentId,
          status: "packed",
        }).success,
        `shipmentId=${String(shipmentId)}`
      ).toBe(false);
    }
  });

  it("accepts every BD courier enum value and rejects unknown couriers", () => {
    expect(BD_COURIERS).toEqual([
      "pathao",
      "steadfast",
      "redx",
      "sundarban",
      "ecourier",
      "haat_express",
    ]);

    for (const courier of BD_COURIERS) {
      const parsed = updateShipmentStatusSchema.safeParse({
        shipmentId: VALID_SHIPMENT_ID,
        status: "shipped",
        courier,
        trackingNumber: "TRK-123456",
      });
      expect(parsed.success, `courier=${courier}`).toBe(true);
    }

    for (const courier of [
      "dhl",
      "Pathao",
      "fedex",
      "",
      null,
      1,
    ]) {
      expect(
        updateShipmentStatusSchema.safeParse({
          shipmentId: VALID_SHIPMENT_ID,
          status: "shipped",
          courier,
          trackingNumber: "TRK-123456",
        }).success,
        `courier=${String(courier)}`
      ).toBe(false);
    }
  });

  it("enforces tracking number trim and length bounds (3..64)", () => {
    const valid = ["ABC", "  TRK-123  ", "a".repeat(64), "PTH-BD-2026001"];
    for (const trackingNumber of valid) {
      const parsed = updateShipmentStatusSchema.safeParse({
        shipmentId: VALID_SHIPMENT_ID,
        status: "shipped",
        courier: "pathao",
        trackingNumber,
      });
      expect(parsed.success, `tracking=${trackingNumber}`).toBe(true);
      if (parsed.success) {
        expect(parsed.data.trackingNumber).toBe(trackingNumber.trim());
      }
    }

    const invalid = [
      "AB",
      "  AB  ",
      "",
      "   ",
      "a".repeat(65),
      " " + "a".repeat(65),
      123,
      null,
    ];
    for (const trackingNumber of invalid) {
      expect(
        updateShipmentStatusSchema.safeParse({
          shipmentId: VALID_SHIPMENT_ID,
          status: "shipped",
          courier: "pathao",
          trackingNumber,
        }).success,
        `tracking=${String(trackingNumber)}`
      ).toBe(false);
    }
  });

  it("is strict and rejects extra fields", () => {
    expect(
      updateShipmentStatusSchema.safeParse({
        shipmentId: VALID_SHIPMENT_ID,
        status: "shipped",
        courier: "steadfast",
        trackingNumber: "STF-999",
        sellerId: "550e8400-e29b-41d4-a716-446655440001",
      }).success
    ).toBe(false);

    expect(
      updateShipmentStatusSchema.safeParse({
        shipmentId: VALID_SHIPMENT_ID,
        status: "packed",
        extra: true,
      }).success
    ).toBe(false);
  });
});
