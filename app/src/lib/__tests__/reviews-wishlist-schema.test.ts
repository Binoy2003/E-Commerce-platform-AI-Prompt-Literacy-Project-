import { describe, expect, it } from "vitest";
import {
  createReviewSchema,
  productIdQuerySchema,
  toggleWishlistSchema,
} from "../reviews-wishlist-schema";

const VALID_PRODUCT_ID = "91111111-1111-4111-8111-111111111111";

const validReview = {
  productId: VALID_PRODUCT_ID,
  rating: 5,
  title: "Beautiful handloom weave",
  body: "The fabric feels soft and the colours are even richer in person.",
};

describe("createReviewSchema", () => {
  it("accepts a valid review and trims title/body", () => {
    const parsed = createReviewSchema.safeParse({
      ...validReview,
      title: "  Beautiful handloom weave  ",
      body: "  The fabric feels soft and the colours are even richer in person.  ",
    });
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    expect(parsed.data).toEqual({
      ...validReview,
      title: "Beautiful handloom weave",
      body: "The fabric feels soft and the colours are even richer in person.",
    });
  });

  it("accepts boundary ratings 1 and 5", () => {
    for (const rating of [1, 5]) {
      expect(createReviewSchema.safeParse({ ...validReview, rating }).success).toBe(
        true
      );
    }
  });

  it("rejects rating bounds 0 and 6 and rejects fractional ratings", () => {
    for (const rating of [0, 6, -1, 4.5, 2.1, Number.NaN, "5"]) {
      expect(
        createReviewSchema.safeParse({ ...validReview, rating }).success,
        `rating=${String(rating)}`
      ).toBe(false);
    }
  });

  it("rejects short titles and bodies (and oversized strings)", () => {
    expect(
      createReviewSchema.safeParse({ ...validReview, title: " a " }).success
    ).toBe(false);
    expect(
      createReviewSchema.safeParse({ ...validReview, title: "x".repeat(121) }).success
    ).toBe(false);
    expect(
      createReviewSchema.safeParse({ ...validReview, body: "hey" }).success
    ).toBe(false);
    expect(
      createReviewSchema.safeParse({ ...validReview, body: "   hi   " }).success
    ).toBe(false);
    expect(
      createReviewSchema.safeParse({ ...validReview, body: "x".repeat(1501) }).success
    ).toBe(false);
  });

  it("accepts title/body boundary lengths after trimming", () => {
    expect(
      createReviewSchema.safeParse({ ...validReview, title: "ab" }).success
    ).toBe(true);
    expect(
      createReviewSchema.safeParse({ ...validReview, title: "a".repeat(120) }).success
    ).toBe(true);
    expect(
      createReviewSchema.safeParse({ ...validReview, body: "abcde" }).success
    ).toBe(true);
    expect(
      createReviewSchema.safeParse({ ...validReview, body: "a".repeat(1500) }).success
    ).toBe(true);
  });

  it("rejects invalid product UUIDs", () => {
    for (const productId of [
      "not-a-uuid",
      "HAAT-JAM-01",
      "91111111-1111-4111-8111-11111111111",
      "",
      123,
      null,
    ]) {
      expect(
        createReviewSchema.safeParse({ ...validReview, productId }).success,
        `productId=${String(productId)}`
      ).toBe(false);
    }
  });

  it("is strict and rejects extra fields, missing fields, and non-objects", () => {
    expect(
      createReviewSchema.safeParse({ ...validReview, verifiedPurchase: true }).success
    ).toBe(false);
    expect(
      createReviewSchema.safeParse({ ...validReview, extra: "nope" }).success
    ).toBe(false);
    expect(
      createReviewSchema.safeParse({ ...validReview, images: [] }).success
    ).toBe(false);
    expect(
      createReviewSchema.safeParse({
        productId: VALID_PRODUCT_ID,
        rating: 5,
        title: "Good",
      }).success
    ).toBe(false);
    expect(createReviewSchema.safeParse(null).success).toBe(false);
    expect(createReviewSchema.safeParse([]).success).toBe(false);
  });
});

describe("toggleWishlistSchema", () => {
  it("accepts a valid product UUID payload", () => {
    const parsed = toggleWishlistSchema.safeParse({
      productId: VALID_PRODUCT_ID,
    });
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;
    expect(parsed.data).toEqual({ productId: VALID_PRODUCT_ID });
  });

  it("rejects invalid product UUIDs", () => {
    for (const productId of ["abc", "", 42, null, undefined]) {
      expect(
        toggleWishlistSchema.safeParse({ productId }).success,
        `productId=${String(productId)}`
      ).toBe(false);
    }
  });

  it("is strict and rejects extra fields or missing productId", () => {
    expect(
      toggleWishlistSchema.safeParse({
        productId: VALID_PRODUCT_ID,
        wishlisted: true,
      }).success
    ).toBe(false);
    expect(toggleWishlistSchema.safeParse({}).success).toBe(false);
    expect(toggleWishlistSchema.safeParse(null).success).toBe(false);
  });
});

describe("productIdQuerySchema", () => {
  it("accepts valid UUIDs and rejects invalid values", () => {
    expect(productIdQuerySchema.safeParse(VALID_PRODUCT_ID).success).toBe(true);
    expect(productIdQuerySchema.safeParse("not-a-uuid").success).toBe(false);
    expect(productIdQuerySchema.safeParse("").success).toBe(false);
  });
});
