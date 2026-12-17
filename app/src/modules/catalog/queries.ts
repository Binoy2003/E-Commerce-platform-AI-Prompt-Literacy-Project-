import "server-only";
import { and, asc, eq, inArray } from "drizzle-orm";
import { asAnon } from "@/db";
import {
  categories,
  inventory,
  productImages,
  products,
  productVariants,
  sellers,
} from "@/db/schema";
import {
  DEMO_CATEGORIES,
  ALL_DEMO_PRODUCTS,
  categoryFilterForSlug,
  type DemoCategory,
  type DemoProduct,
} from "./demo-catalog";

function mapCategorySlugToKey(slug: string): "fashion" | "home" | "craft" {
  const filter = categoryFilterForSlug(slug);
  if (filter === "all") return "craft";
  return filter;
}

/**
 * Loads active storefront products via the read-only `haat_anon` RLS pool (ADR-008).
 * Uses `inArray()` scoped subqueries (zero full-table scans, P1-10) and tracks per-variant
 * available stock (`onHand - reserved`, P1-9).
 */
export async function getFeaturedStorefrontProducts(): Promise<{
  products: DemoProduct[];
  source: "postgres_rls" | "static_fallback";
}> {
  if (process.env.SKIP_ENV_VALIDATION === "1") {
    return { products: ALL_DEMO_PRODUCTS, source: "static_fallback" };
  }

  try {
    const rows = await asAnon(async (tx) => {
      const activeProducts = await tx
        .select({
          id: products.id,
          slug: products.slug,
          titleEn: products.titleEn,
          titleBn: products.titleBn,
          descriptionEn: products.descriptionEn,
          descriptionBn: products.descriptionBn,
          craftOriginEn: products.craftOriginEn,
          craftOriginBn: products.craftOriginBn,
          basePricePaisa: products.basePricePaisa,
          compareAtPaisa: products.compareAtPaisa,
          ratingAvg: products.ratingAvg,
          ratingCount: products.ratingCount,
          categorySlug: categories.slug,
          makerEn: sellers.name,
          makerBn: sellers.nameBn,
        })
        .from(products)
        .innerJoin(sellers, eq(sellers.id, products.sellerId))
        .innerJoin(categories, eq(categories.id, products.categoryId))
        .where(and(eq(products.status, "active"), eq(sellers.status, "approved")))
        .orderBy(asc(products.createdAt))
        .limit(250);

      if (activeProducts.length === 0) return [];

      const productIds = activeProducts.map((p) => p.id);

      const imgs = await tx
        .select()
        .from(productImages)
        .where(inArray(productImages.productId, productIds))
        .orderBy(asc(productImages.position));

      const vars = await tx
        .select({
          productId: productVariants.productId,
          sku: productVariants.sku,
          labelEn: productVariants.labelEn,
          labelBn: productVariants.labelBn,
          pricePaisa: productVariants.pricePaisa,
          onHand: inventory.onHand,
          reserved: inventory.reserved,
        })
        .from(productVariants)
        .leftJoin(inventory, eq(inventory.variantId, productVariants.id))
        .where(inArray(productVariants.productId, productIds));

      return activeProducts.map((p): DemoProduct => {
        const pImgs = imgs.filter((i) => i.productId === p.id);
        const heroImg = pImgs.find((i) => i.kind === "hero") ?? pImgs[0];
        const macroImg = pImgs.find((i) => i.kind === "macro");
        const pVars = vars.filter((v) => v.productId === p.id);

        const mappedVariants =
          pVars.length > 0
            ? pVars.map((v) => ({
                sku: v.sku,
                labelEn: v.labelEn,
                labelBn: v.labelBn,
                pricePaisa: v.pricePaisa,
                stockCount: Math.max(0, (v.onHand ?? 0) - (v.reserved ?? 0)),
              }))
            : [
                {
                  sku: p.slug.toUpperCase(),
                  labelEn: "Standard",
                  labelBn: "স্ট্যান্ডার্ড",
                  pricePaisa: p.basePricePaisa,
                  stockCount: 0,
                },
              ];

        const stockCount = mappedVariants.reduce((sum, v) => sum + v.stockCount, 0);

        return {
          id: p.id,
          slug: p.slug,
          categoryKey: mapCategorySlugToKey(p.categorySlug),
          categorySlug: p.categorySlug,
          titleEn: p.titleEn,
          titleBn: p.titleBn,
          descriptionEn: p.descriptionEn,
          descriptionBn: p.descriptionBn,
          craftOriginEn: p.craftOriginEn,
          craftOriginBn: p.craftOriginBn,
          makerEn: p.makerEn,
          makerBn: p.makerBn,
          pricePaisa: p.basePricePaisa,
          compareAtPaisa: p.compareAtPaisa ?? undefined,
          rating: Number(p.ratingAvg),
          reviewCount: p.ratingCount,
          stockCount,
          heroImage: heroImg?.url ?? "/assets/products/jamdani-saree-hero.webp",
          macroImage: macroImg?.url,
          altEn: heroImg?.altEn ?? p.titleEn,
          altBn: heroImg?.altBn ?? p.titleBn,
          variants: mappedVariants,
        };
      });
    });

    if (rows.length > 0) {
      return { products: rows, source: "postgres_rls" };
    }
    return { products: ALL_DEMO_PRODUCTS, source: "static_fallback" };
  } catch (err) {
    console.error("[catalog/queries] Failed to query active products:", err);
    return { products: ALL_DEMO_PRODUCTS, source: "static_fallback" };
  }
}

/**
 * Loads all storefront categories via the read-only `haat_anon` RLS pool and
 * merges their localized DB labels with the canonical editorial banner manifest.
 */
export async function getFeaturedStorefrontCategories(): Promise<{
  categories: DemoCategory[];
  source: "postgres_rls" | "static_fallback";
}> {
  if (process.env.SKIP_ENV_VALIDATION === "1") {
    return { categories: DEMO_CATEGORIES, source: "static_fallback" };
  }

  try {
    const rows = await asAnon((tx) =>
      tx
        .select({
          id: categories.id,
          slug: categories.slug,
          nameEn: categories.nameEn,
          nameBn: categories.nameBn,
        })
        .from(categories)
        .orderBy(asc(categories.position))
        .limit(8)
    );

    if (rows.length === 0) {
      return { categories: DEMO_CATEGORIES, source: "static_fallback" };
    }

    const rowsBySlug = new Map(rows.map((row) => [row.slug, row]));
    const merged = DEMO_CATEGORIES.map((fallback) => {
      const row = rowsBySlug.get(fallback.slug);
      if (!row) return fallback;
      return {
        ...fallback,
        id: row.id,
        nameEn: row.nameEn,
        nameBn: row.nameBn,
      };
    });

    return { categories: merged, source: "postgres_rls" };
  } catch (err) {
    console.error("[catalog/queries] Failed to query categories:", err);
    return { categories: DEMO_CATEGORIES, source: "static_fallback" };
  }
}
