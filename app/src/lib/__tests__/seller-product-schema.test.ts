import { describe, expect, it } from "vitest";
import {
  SELLER_PRODUCT_CATEGORIES,
  SELLER_PRODUCT_CATEGORY_SLUGS,
  VERIFIED_HERO_ASSET_OPTIONS,
  VERIFIED_HERO_IMAGE_PATHS,
  VERIFIED_MACRO_ASSET_OPTIONS,
  VERIFIED_MACRO_IMAGE_PATHS,
  authorizeSellerOrAdmin,
  bdtToPaisa,
  createSellerProductSchema,
  slugifyProductTitle,
} from "../seller-product-schema";

const validPayload = {
  categorySlug: "handloom-jamdani",
  titleEn: "Tangail Handloom Table Runner",
  titleBn: "টাঙ্গাইল হ্যান্ডলুম টেবিল রানার",
  descriptionEn: "Handwoven kora cotton runner in natural indigo for everyday dining tables.",
  descriptionBn: "প্রতিদিনের খাবার টেবিলের জন্য প্রাকৃতিক নীলে হাতে বোনা কোরা সুতির রানার।",
  craftOriginEn: "Delduar, Tangail",
  craftOriginBn: "দেলদুয়ার, টাঙ্গাইল",
  priceBdt: 2450.5,
  stockQty: 12,
  variantLabelEn: "Standard 6-seat",
  variantLabelBn: "স্ট্যান্ডার্ড ৬ আসন",
  heroImage: VERIFIED_HERO_ASSET_OPTIONS[0].path,
  macroImage: VERIFIED_MACRO_ASSET_OPTIONS[0].path,
} as const;

describe("Manual Product Insertion schema", () => {
  it("accepts a valid bilingual payload and converts BDT to integer paisa", () => {
    const parsed = createSellerProductSchema.safeParse(validPayload);
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    expect(parsed.data.priceBdt).toBe(2450.5);
    expect(bdtToPaisa(parsed.data.priceBdt)).toBe(245050);
    expect(bdtToPaisa(420)).toBe(42000);
    expect(bdtToPaisa(0.1)).toBe(10);
    expect(Number.isInteger(bdtToPaisa(1999.99))).toBe(true);
  });

  it("supports all 8 seeded categories and exactly 12 verified hero + 12 macro assets", () => {
    expect(SELLER_PRODUCT_CATEGORIES).toHaveLength(8);
    expect(SELLER_PRODUCT_CATEGORY_SLUGS).toHaveLength(8);
    expect(new Set(SELLER_PRODUCT_CATEGORY_SLUGS).size).toBe(8);
    expect(VERIFIED_HERO_ASSET_OPTIONS).toHaveLength(12);
    expect(VERIFIED_MACRO_ASSET_OPTIONS).toHaveLength(12);
    expect(VERIFIED_HERO_IMAGE_PATHS).toHaveLength(12);
    expect(VERIFIED_MACRO_IMAGE_PATHS).toHaveLength(12);

    for (const slug of SELLER_PRODUCT_CATEGORY_SLUGS) {
      const parsed = createSellerProductSchema.safeParse({
        ...validPayload,
        categorySlug: slug,
      });
      expect(parsed.success, `category ${slug}`).toBe(true);
    }

    for (const option of [...VERIFIED_HERO_ASSET_OPTIONS, ...VERIFIED_MACRO_ASSET_OPTIONS]) {
      expect(option.path).toMatch(/^\/assets\/products\/[a-z0-9-]+\.webp$/);
    }
  });

  it("rejects invalid or missing category and bilingual text fields", () => {
    expect(
      createSellerProductSchema.safeParse({ ...validPayload, categorySlug: "unknown-craft" })
        .success
    ).toBe(false);
    expect(createSellerProductSchema.safeParse({ ...validPayload, titleEn: "A" }).success).toBe(
      false
    );
    expect(createSellerProductSchema.safeParse({ ...validPayload, titleBn: "   " }).success).toBe(
      false
    );
    expect(
      createSellerProductSchema.safeParse({
        ...validPayload,
        descriptionBn: "too short",
      }).success
    ).toBe(false);
    expect(
      createSellerProductSchema.safeParse({ ...validPayload, craftOriginEn: "" }).success
    ).toBe(false);
    expect(
      createSellerProductSchema.safeParse({ ...validPayload, variantLabelBn: " " }).success
    ).toBe(false);
  });

  it("validates BDT price bounds/precision and integer non-negative stock", () => {
    const badPrices = [0, -10, 12.345, Number.NaN, Number.POSITIVE_INFINITY, 10_000_001, "2450"];
    for (const priceBdt of badPrices) {
      expect(
        createSellerProductSchema.safeParse({ ...validPayload, priceBdt }).success,
        `price ${String(priceBdt)}`
      ).toBe(false);
    }

    expect(
      createSellerProductSchema.safeParse({ ...validPayload, stockQty: 0 }).success
    ).toBe(true);
    for (const stockQty of [-1, 1.5, "12", Number.NaN, 100_001]) {
      expect(
        createSellerProductSchema.safeParse({ ...validPayload, stockQty }).success,
        `stock ${String(stockQty)}`
      ).toBe(false);
    }
  });

  it("only allows verified local product WebP hero and macro images", () => {
    expect(
      createSellerProductSchema.safeParse({
        ...validPayload,
        heroImage: "https://evil.example/payload.webp",
      }).success
    ).toBe(false);
    expect(
      createSellerProductSchema.safeParse({
        ...validPayload,
        heroImage: "/assets/" + "products/../../secret.webp",
      }).success
    ).toBe(false);
    expect(
      createSellerProductSchema.safeParse({
        ...validPayload,
        heroImage: "/assets/editorial/cat-food.webp",
      }).success
    ).toBe(false);
    expect(
      createSellerProductSchema.safeParse({
        ...validPayload,
        macroImage: "/assets/" + "products/not-a-real-asset.webp",
      }).success
    ).toBe(false);
    // Hero and macro allowlists are intentionally separate.
    expect(
      createSellerProductSchema.safeParse({
        ...validPayload,
        heroImage: validPayload.macroImage,
      }).success
    ).toBe(false);
    expect(
      createSellerProductSchema.safeParse({
        ...validPayload,
        macroImage: validPayload.heroImage,
      }).success
    ).toBe(false);
  });

  it("rejects unexpected extra fields (strict payload)", () => {
    expect(
      createSellerProductSchema.safeParse({
        ...validPayload,
        sellerId: "51111111-1111-4111-8111-111111111111",
        status: "active",
      }).success
    ).toBe(false);
  });

  it("generates URL-safe slugs from English product titles", () => {
    expect(slugifyProductTitle("  Tangail Kora & Indigo Jamdani Saree! ")).toBe(
      "tangail-kora-indigo-jamdani-saree"
    );
    expect(slugifyProductTitle("!!!")).toBe("haat-product");
    expect(slugifyProductTitle("Café — Brass Lamp")).toBe("cafe-brass-lamp");
  });
});

describe("Seller/Admin API auth guard", () => {
  it("returns 401 for guests or sessions without a user id", () => {
    expect(authorizeSellerOrAdmin(null)).toEqual({
      ok: false,
      status: 401,
      title: "Unauthorized",
    });
    expect(authorizeSellerOrAdmin(undefined)).toMatchObject({ ok: false, status: 401 });
    expect(authorizeSellerOrAdmin({})).toMatchObject({ ok: false, status: 401 });
    expect(authorizeSellerOrAdmin({ user: { role: "seller" } })).toMatchObject({
      ok: false,
      status: 401,
    });
    expect(authorizeSellerOrAdmin({ user: { id: "", role: "admin" } })).toMatchObject({
      ok: false,
      status: 401,
    });
  });

  it("returns 403 for customer, pending, and unknown roles", () => {
    for (const role of ["customer", "pending", "anon", "moderator", undefined, null]) {
      const result = authorizeSellerOrAdmin({ user: { id: "user-1", role } });
      expect(result, `role ${String(role)}`).toMatchObject({
        ok: false,
        status: 403,
      });
    }
  });

  it("allows seller and admin roles with their authoritative role preserved", () => {
    expect(authorizeSellerOrAdmin({ user: { id: "seller-1", role: "seller" } })).toEqual({
      ok: true,
      userId: "seller-1",
      role: "seller",
    });
    expect(authorizeSellerOrAdmin({ user: { id: "admin-1", role: "admin" } })).toEqual({
      ok: true,
      userId: "admin-1",
      role: "admin",
    });
  });
});
