import { describe, expect, it } from "vitest";
import { assignVendorStaffSchema } from "../admin-staff-schema";

const VALID_USER_ID = "44444444-4444-4444-8444-444444444442";
const VALID_SELLER_ID = "22222222-2222-4222-8222-222222222222";

describe("assignVendorStaffSchema", () => {
  it("accepts a valid assign payload", () => {
    const parsed = assignVendorStaffSchema.safeParse({
      userId: VALID_USER_ID,
      sellerId: VALID_SELLER_ID,
      action: "assign",
    });

    expect(parsed.success).toBe(true);
    if (!parsed.success) return;
    expect(parsed.data).toEqual({
      userId: VALID_USER_ID,
      sellerId: VALID_SELLER_ID,
      action: "assign",
    });
  });

  it("accepts a valid revoke payload", () => {
    const parsed = assignVendorStaffSchema.safeParse({
      userId: VALID_USER_ID,
      sellerId: VALID_SELLER_ID,
      action: "revoke",
    });

    expect(parsed.success).toBe(true);
    if (!parsed.success) return;
    expect(parsed.data.action).toBe("revoke");
  });

  it("rejects invalid userId UUIDs", () => {
    for (const userId of ["", "not-a-uuid", "44444444", 123, null, undefined]) {
      expect(
        assignVendorStaffSchema.safeParse({
          userId,
          sellerId: VALID_SELLER_ID,
          action: "assign",
        }).success,
        `userId=${String(userId)}`
      ).toBe(false);
    }
  });

  it("rejects invalid sellerId UUIDs", () => {
    for (const sellerId of ["", "not-a-uuid", "22222222", false, null, undefined]) {
      expect(
        assignVendorStaffSchema.safeParse({
          userId: VALID_USER_ID,
          sellerId,
          action: "revoke",
        }).success,
        `sellerId=${String(sellerId)}`
      ).toBe(false);
    }
  });

  it("rejects invalid action values", () => {
    for (const action of ["", "delete", "active", "ASSIGN", null, undefined, 1]) {
      expect(
        assignVendorStaffSchema.safeParse({
          userId: VALID_USER_ID,
          sellerId: VALID_SELLER_ID,
          action,
        }).success,
        `action=${String(action)}`
      ).toBe(false);
    }
  });

  it("is strict and rejects extra fields or missing fields", () => {
    expect(
      assignVendorStaffSchema.safeParse({
        userId: VALID_USER_ID,
        sellerId: VALID_SELLER_ID,
        action: "assign",
        extra: true,
      }).success
    ).toBe(false);

    expect(
      assignVendorStaffSchema.safeParse({
        userId: VALID_USER_ID,
        sellerId: VALID_SELLER_ID,
        action: "assign",
        role: "admin",
      }).success
    ).toBe(false);

    expect(
      assignVendorStaffSchema.safeParse({
        userId: VALID_USER_ID,
        sellerId: VALID_SELLER_ID,
      }).success
    ).toBe(false);
    expect(assignVendorStaffSchema.safeParse(null).success).toBe(false);
  });
});
