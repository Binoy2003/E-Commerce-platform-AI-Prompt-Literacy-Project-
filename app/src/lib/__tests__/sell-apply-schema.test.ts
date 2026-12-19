import { describe, expect, it } from "vitest";
import {
  SELLER_PAYOUT_METHODS,
  SELLER_PAYOUT_METHOD_VALUES,
  isSafeSellerLogoUrl,
  isValidSellerPayoutAccount,
  sellApplySchema,
  slugifyStoreName,
} from "../sell-apply-schema";

const validPayload = {
  storeNameEn: "Tangail Loom House",
  storeNameBn: "টাঙ্গাইল তাঁতঘর",
  slug: "tangail-loom-house",
  regionEn: "Delduar, Tangail",
  regionBn: "দেলদুয়ার, টাঙ্গাইল",
  bioEn: "Third-generation family pit loom weaving natural indigo jamdani and kora cotton.",
  bioBn: "প্রাকৃতিক নীল ও কোরা সুতির জামদানি বুননকারী তিন প্রজন্মের পারিবারিক তাঁতঘর।",
  logoUrl: "https://cdn.example.com/logos/tangail-loom.webp",
  payoutMethod: "bkash",
  payoutAccountName: "Karim Mia",
  payoutAccountNumber: "01712345678",
} as const;

describe("sellApplySchema", () => {
  it("accepts a valid bilingual onboarding payload", () => {
    const parsed = sellApplySchema.safeParse(validPayload);
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    expect(parsed.data).toEqual({
      ...validPayload,
      logoUrl: validPayload.logoUrl,
    });
  });

  it("trims strings and treats an empty or missing logo as null", () => {
    const parsed = sellApplySchema.safeParse({
      ...validPayload,
      storeNameEn: "  Tangail Loom House  ",
      payoutAccountName: "  Karim Mia ",
      payoutAccountNumber: " 01712345678 ",
      logoUrl: "   ",
    });
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;
    expect(parsed.data.storeNameEn).toBe("Tangail Loom House");
    expect(parsed.data.payoutAccountNumber).toBe("01712345678");
    expect(parsed.data.logoUrl).toBeNull();

    const withoutLogo = sellApplySchema.safeParse({
      ...validPayload,
      logoUrl: undefined,
    });
    expect(withoutLogo.success).toBe(true);
    if (!withoutLogo.success) return;
    expect(withoutLogo.data.logoUrl).toBeNull();
  });

  it("supports every payout method and validates method-specific account numbers", () => {
    expect(SELLER_PAYOUT_METHODS).toHaveLength(4);
    expect(SELLER_PAYOUT_METHOD_VALUES).toEqual([
      "bkash",
      "nagad",
      "rocket",
      "bank",
    ]);

    for (const method of ["bkash", "nagad", "rocket"] as const) {
      expect(
        sellApplySchema.safeParse({
          ...validPayload,
          payoutMethod: method,
          payoutAccountNumber: "+8801712345678",
        }).success,
        method
      ).toBe(true);
      expect(
        sellApplySchema.safeParse({
          ...validPayload,
          payoutMethod: method,
          payoutAccountNumber: "1234567890123",
        }).success,
        `${method} invalid mobile`
      ).toBe(false);
    }

    expect(
      sellApplySchema.safeParse({
        ...validPayload,
        payoutMethod: "bank",
        payoutAccountNumber: "0123456789012345",
      }).success
    ).toBe(true);
    expect(
      sellApplySchema.safeParse({
        ...validPayload,
        payoutMethod: "bank",
        payoutAccountNumber: "01712345678",
      }).success
    ).toBe(true);
    expect(
      sellApplySchema.safeParse({
        ...validPayload,
        payoutMethod: "bank",
        payoutAccountNumber: "abc-1234",
      }).success
    ).toBe(false);
  });

  it("rejects invalid core fields, slugs, logos and extra keys", () => {
    const invalids: Array<Record<string, unknown>> = [
      { ...validPayload, storeNameEn: "A" },
      { ...validPayload, storeNameBn: "  " },
      { ...validPayload, slug: "Tangail Loom" },
      { ...validPayload, slug: "tangail--loom" },
      { ...validPayload, slug: "-tangail" },
      { ...validPayload, slug: "ab" },
      { ...validPayload, slug: "tangail_loom" },
      { ...validPayload, regionEn: "" },
      { ...validPayload, regionBn: "x" },
      { ...validPayload, bioEn: "too short" },
      { ...validPayload, bioBn: "x".repeat(1201) },
      { ...validPayload, logoUrl: "javascript:alert(1)" },
      { ...validPayload, logoUrl: "http://insecure.example.com/logo.png" },
      { ...validPayload, logoUrl: ["/assets", "..", "secret.svg"].join("/") },
      { ...validPayload, logoUrl: "https://user:pass@example.com/logo.png" },
      { ...validPayload, payoutMethod: "paypal" },
      { ...validPayload, payoutAccountName: "K" },
      { ...validPayload, payoutAccountNumber: "123" },
      {
        ...validPayload,
        status: "approved",
        ownerId: "11111111-1111-4111-8111-111111111111",
      },
    ];

    for (const payload of invalids) {
      expect(
        sellApplySchema.safeParse(payload).success,
        JSON.stringify(payload)
      ).toBe(false);
    }

    expect(sellApplySchema.safeParse(null).success).toBe(false);
    expect(sellApplySchema.safeParse({}).success).toBe(false);
  });
});

describe("seller onboarding helpers", () => {
  it("normalizes safe local asset and HTTPS logos only", () => {
    expect(isSafeSellerLogoUrl("/assets/brand/logo-en.svg")).toBe(true);
    expect(isSafeSellerLogoUrl("https://cdn.example.com/logo.webp")).toBe(true);
    expect(isSafeSellerLogoUrl("data:image/svg+xml;base64,abc")).toBe(false);
    expect(isSafeSellerLogoUrl("/etc/passwd")).toBe(false);
    expect(isSafeSellerLogoUrl("//evil.example.com/logo.png")).toBe(false);
    expect(isSafeSellerLogoUrl("")).toBe(false);
  });

  it("checks payout accounts for mobile wallets and banks", () => {
    expect(isValidSellerPayoutAccount("bkash", "01712345678")).toBe(true);
    expect(isValidSellerPayoutAccount("nagad", "+8801712345678")).toBe(true);
    expect(isValidSellerPayoutAccount("rocket", "01212345678")).toBe(false);
    expect(isValidSellerPayoutAccount("bank", "0123-4567-8901")).toBe(true);
    expect(isValidSellerPayoutAccount("bank", "1234")).toBe(false);
  });

  it("generates URL-safe store slugs", () => {
    expect(slugifyStoreName("  Tangail Loom & Kantha House! ")).toBe(
      "tangail-loom-kantha-house"
    );
    expect(slugifyStoreName("Café Dhaka — Brass")).toBe("cafe-dhaka-brass");
    expect(slugifyStoreName("!!!")).toBe("haat-workshop");
  });
});
