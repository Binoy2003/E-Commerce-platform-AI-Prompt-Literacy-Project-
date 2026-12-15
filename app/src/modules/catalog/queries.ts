import "server-only";
import { asc, eq } from "drizzle-orm";
import { asAnon } from "@/db";
import {
  categories,
  inventory,
  productImages,
  products,
  productVariants,
  sellers,
} from "@/db/schema";
import { FLAGSHIP_DEMO_PRODUCTS, type DemoProduct } from "./demo-catalog";

function mapCategorySlugToKey(slug: string): "fashion" | "home" | "craft" {
  if (slug.includes("handloom") || slug.includes("fashion")) return "fashion";
  if (slug.includes("kantha") || slug.includes("living")) return "home";
  return "craft";
}

/**
 * Loads active storefront products via the read-only `haat_anon` RLS pool (ADR-008).
 * Falls back cleanly to FLAGSHIP_DEMO_PRODUCTS only during DB-less static build / preview.
 */
export async function getFeaturedStorefrontProducts(): Promise<{
  products: DemoProduct[];
  source: "postgres_rls" | "static_fallback";
}> {
  if (process.env.SKIP_ENV_VALIDATION === "1") {
    return { products: FLAGSHIP_DEMO_PRODUCTS, source: "static_fallback" };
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
        .where(eq(products.status, "active"))
        .orderBy(asc(products.createdAt))
        .limit(12);

      if (activeProducts.length === 0) return [];

      const imgs = await tx
        .select()
        .from(productImages)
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
        .leftJoin(inventory, eq(inventory.variantId, productVariants.id));

      return activeProducts.map((p): DemoProduct => {
        const pImgs = imgs.filter((i) => i.productId === p.id);
        const heroImg = pImgs.find((i) => i.kind === "hero") ?? pImgs[0];
        const macroImg = pImgs.find((i) => i.kind === "macro");
        const pVars = vars.filter((v) => v.productId === p.id);
        const stockCount = pVars.reduce(
          (sum, v) => sum + Math.max(0, (v.onHand ?? 0) - (v.reserved ?? 0)),
          0
        );

        return {
          id: p.id,
          slug: p.slug,
          categoryKey: mapCategorySlugToKey(p.categorySlug),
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
          variants:
            pVars.length > 0
              ? pVars.map((v) => ({
                  sku: v.sku,
                  labelEn: v.labelEn,
                  labelBn: v.labelBn,
                  pricePaisa: v.pricePaisa,
                }))
              : [
                  {
                    sku: p.slug.toUpperCase(),
                    labelEn: "Standard",
                    labelBn: "স্ট্যান্ডার্ড",
                    pricePaisa: p.basePricePaisa,
                  },
                ],
        };
      });
    });

    if (rows.length > 0) {
      return { products: rows, source: "postgres_rls" };
    }
    return { products: FLAGSHIP_DEMO_PRODUCTS, source: "static_fallback" };
  } catch {
    return { products: FLAGSHIP_DEMO_PRODUCTS, source: "static_fallback" };
  }
}
