import { describe, expect, it } from "vitest";
import {
  ALL_DEMO_PRODUCTS,
  DEMO_CATEGORIES,
  filterDemoProducts,
} from "../demo-catalog";

describe("Expanded 100+ catalog static fallback", () => {
  it("provides at least 108 unique products across all 8 categories", () => {
    expect(ALL_DEMO_PRODUCTS.length).toBeGreaterThanOrEqual(108);
    expect(new Set(ALL_DEMO_PRODUCTS.map((p) => p.id)).size).toBe(ALL_DEMO_PRODUCTS.length);
    expect(new Set(ALL_DEMO_PRODUCTS.map((p) => p.slug)).size).toBe(ALL_DEMO_PRODUCTS.length);
    expect(new Set(ALL_DEMO_PRODUCTS.flatMap((p) => p.variants.map((v) => v.sku))).size).toBe(
      ALL_DEMO_PRODUCTS.flatMap((p) => p.variants).length
    );

    const categorySlugs = new Set(DEMO_CATEGORIES.map((c) => c.slug));
    for (const categorySlug of categorySlugs) {
      const count = ALL_DEMO_PRODUCTS.filter((p) => p.categorySlug === categorySlug).length;
      expect(count, `category ${categorySlug}`).toBeGreaterThanOrEqual(12);
    }
    expect(new Set(ALL_DEMO_PRODUCTS.map((p) => p.categorySlug))).toEqual(categorySlugs);
  });

  it("every product has 3-4 realistic variants with positive stock, bilingual labels, and verified local WebP images", () => {
    for (const product of ALL_DEMO_PRODUCTS) {
      expect(product.variants.length, product.slug).toBeGreaterThanOrEqual(3);
      expect(product.variants.length, product.slug).toBeLessThanOrEqual(4);
      const sumStock = product.variants.reduce((sum, v) => sum + v.stockCount, 0);
      expect(product.stockCount, product.slug).toBe(sumStock);
      expect(product.stockCount, product.slug).toBeGreaterThan(0);
      for (const variant of product.variants) {
        expect(variant.labelEn.trim().length, variant.sku).toBeGreaterThan(0);
        expect(variant.labelBn.trim().length, variant.sku).toBeGreaterThan(0);
        expect(variant.pricePaisa, variant.sku).toBeGreaterThan(0);
        expect(variant.stockCount, variant.sku).toBeGreaterThanOrEqual(0);
      }
      expect(product.heroImage).toMatch(/^\/assets\/products\/.+\.webp$/);
      expect(product.macroImage).toMatch(/^\/assets\/products\/.+\.webp$/);
    }
  });

  it("filters by category slug and search query across English and Bangla copy", () => {
    const terracotta = filterDemoProducts(ALL_DEMO_PRODUCTS, "terracotta-pottery", "");
    expect(terracotta.length).toBeGreaterThanOrEqual(12);
    expect(terracotta.every((p) => p.categorySlug === "terracotta-pottery")).toBe(true);

    const honey = filterDemoProducts(ALL_DEMO_PRODUCTS, "all", "honey");
    expect(honey.length).toBeGreaterThanOrEqual(2);

    const bangla = filterDemoProducts(ALL_DEMO_PRODUCTS, "all", "জামদানি");
    expect(bangla.length).toBeGreaterThanOrEqual(4);

    const none = filterDemoProducts(ALL_DEMO_PRODUCTS, "all", "zzzz-no-match");
    expect(none).toHaveLength(0);
  });
});
