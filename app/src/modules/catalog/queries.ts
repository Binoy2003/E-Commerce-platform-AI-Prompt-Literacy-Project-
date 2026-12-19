import "server-only";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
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
          sellerSlug: sellers.slug,
        })
        .from(products)
        .innerJoin(sellers, eq(sellers.id, products.sellerId))
        .innerJoin(categories, eq(categories.id, products.categoryId))
        .where(and(eq(products.status, "active"), eq(sellers.status, "approved")))
        .orderBy(desc(products.isFeatured), desc(products.createdAt))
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
          variantId: productVariants.id,
          productId: productVariants.productId,
          sku: productVariants.sku,
          labelEn: productVariants.labelEn,
          labelBn: productVariants.labelBn,
          options: productVariants.options,
          pricePaisa: productVariants.pricePaisa,
          compareAtPaisa: productVariants.compareAtPaisa,
          onHand: inventory.onHand,
          reserved: inventory.reserved,
        })
        .from(productVariants)
        .leftJoin(inventory, eq(inventory.variantId, productVariants.id))
        .where(inArray(productVariants.productId, productIds))
        .orderBy(asc(productVariants.pricePaisa), asc(productVariants.sku));

      return activeProducts.map((p): DemoProduct => {
        const pImgs = imgs.filter((i) => i.productId === p.id);
        const heroImg = pImgs.find((i) => i.kind === "hero") ?? pImgs[0];
        const macroImg = pImgs.find((i) => i.kind === "macro");
        const pVars = vars.filter((v) => v.productId === p.id);

        const mappedVariants =
          pVars.length > 0
            ? pVars.map((v) => ({
                variantId: v.variantId,
                sku: v.sku,
                labelEn: v.labelEn,
                labelBn: v.labelBn,
                options: v.options,
                pricePaisa: v.pricePaisa,
                compareAtPaisa: v.compareAtPaisa,
                stockCount: Math.max(0, (v.onHand ?? 0) - (v.reserved ?? 0)),
              }))
            : [
                {
                  sku: p.slug.toUpperCase(),
                  labelEn: "Standard",
                  labelBn: "স্ট্যান্ডার্ড",
                  pricePaisa: p.basePricePaisa,
                  compareAtPaisa: undefined,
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
          sellerSlug: p.sellerSlug,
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

    return { products: rows, source: "postgres_rls" };
  } catch (err) {
    console.error("[catalog/queries] Failed to query active products:", err);
    if (process.env.SKIP_ENV_VALIDATION === "1") {
      return { products: ALL_DEMO_PRODUCTS, source: "static_fallback" };
    }
    return { products: [], source: "postgres_rls" };
  }
}

/**
 * Loads a single active storefront product by slug via the read-only `haat_anon`
 * RLS pool (returns null for drafts/unknown slugs outside static demo fallback).
 */
export async function getStorefrontProductBySlug(slug: string): Promise<{
  product: DemoProduct | null;
  source: "postgres_rls" | "static_fallback";
}> {
  const normalized = slug.trim().toLowerCase();
  if (!normalized || normalized.length > 140) {
    return { product: null, source: "static_fallback" };
  }

  if (process.env.SKIP_ENV_VALIDATION === "1") {
    return {
      product: ALL_DEMO_PRODUCTS.find((item) => item.slug === normalized) ?? null,
      source: "static_fallback",
    };
  }

  try {
    const product = await asAnon(async (tx) => {
      const [row] = await tx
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
          sellerSlug: sellers.slug,
        })
        .from(products)
        .innerJoin(sellers, eq(sellers.id, products.sellerId))
        .innerJoin(categories, eq(categories.id, products.categoryId))
        .where(
          and(
            eq(products.slug, normalized),
            eq(products.status, "active"),
            eq(sellers.status, "approved")
          )
        )
        .orderBy(desc(products.isFeatured), desc(products.createdAt))
        .limit(1);

      if (!row) return null;

      const imgs = await tx
        .select({
          url: productImages.url,
          kind: productImages.kind,
          altEn: productImages.altEn,
          altBn: productImages.altBn,
        })
        .from(productImages)
        .where(eq(productImages.productId, row.id))
        .orderBy(asc(productImages.position));

      const vars = await tx
        .select({
          variantId: productVariants.id,
          sku: productVariants.sku,
          labelEn: productVariants.labelEn,
          labelBn: productVariants.labelBn,
          options: productVariants.options,
          pricePaisa: productVariants.pricePaisa,
          compareAtPaisa: productVariants.compareAtPaisa,
          onHand: inventory.onHand,
          reserved: inventory.reserved,
        })
        .from(productVariants)
        .leftJoin(inventory, eq(inventory.variantId, productVariants.id))
        .where(eq(productVariants.productId, row.id))
        .orderBy(asc(productVariants.pricePaisa), asc(productVariants.sku));

      const heroImg = imgs.find((i) => i.kind === "hero") ?? imgs[0];
      const macroImg = imgs.find((i) => i.kind === "macro");
      const mappedVariants =
        vars.length > 0
          ? vars.map((v) => ({
              variantId: v.variantId,
              sku: v.sku,
              labelEn: v.labelEn,
              labelBn: v.labelBn,
              options: v.options,
              pricePaisa: v.pricePaisa,
              stockCount: Math.max(0, (v.onHand ?? 0) - (v.reserved ?? 0)),
            }))
          : [
              {
                sku: row.slug.toUpperCase(),
                labelEn: "Standard",
                labelBn: "স্ট্যান্ডার্ড",
                pricePaisa: row.basePricePaisa,
                stockCount: 0,
              },
            ];

      return {
        id: row.id,
        slug: row.slug,
        categoryKey: mapCategorySlugToKey(row.categorySlug),
        categorySlug: row.categorySlug,
        titleEn: row.titleEn,
        titleBn: row.titleBn,
        descriptionEn: row.descriptionEn,
        descriptionBn: row.descriptionBn,
        craftOriginEn: row.craftOriginEn,
        craftOriginBn: row.craftOriginBn,
        makerEn: row.makerEn,
        makerBn: row.makerBn,
        sellerSlug: row.sellerSlug,
        pricePaisa: row.basePricePaisa,
        compareAtPaisa: row.compareAtPaisa ?? undefined,
        rating: Number(row.ratingAvg),
        reviewCount: row.ratingCount,
        stockCount: mappedVariants.reduce((sum, v) => sum + v.stockCount, 0),
        heroImage: heroImg?.url ?? "/assets/products/jamdani-saree-hero.webp",
        macroImage: macroImg?.url,
        altEn: heroImg?.altEn ?? row.titleEn,
        altBn: heroImg?.altBn ?? row.titleBn,
        variants: mappedVariants,
      } satisfies DemoProduct;
    });

    return { product, source: "postgres_rls" };
  } catch (err) {
    console.error("[catalog/queries] Failed to query product by slug:", err);
    if (process.env.SKIP_ENV_VALIDATION === "1") {
      return {
        product: ALL_DEMO_PRODUCTS.find((item) => item.slug === normalized) ?? null,
        source: "static_fallback",
      };
    }
    return { product: null, source: "postgres_rls" };
  }
}

/**
 * Loads all storefront categories via the read-only `haat_anon` RLS pool and
 * merges their localized DB labels with the canonical editorial banner manifest.
 */
export interface StorefrontMaker {
  id: string;
  slug: string;
  nameEn: string;
  nameBn: string;
  regionEn: string;
  regionBn: string;
  bioEn: string;
  bioBn: string;
  ratingAvg: number;
  status: string;
}

const FALLBACK_MAKERS: StorefrontMaker[] = [
  {
    id: "51111111-1111-4111-8111-111111111111",
    slug: "karim-handloom-tangail",
    nameEn: "Karim Handloom Collective",
    nameBn: "করিম হ্যান্ডলুম কালেক্টিভ",
    regionEn: "Delduar, Tangail",
    regionBn: "দেলদুয়ার, টাঙ্গাইল",
    bioEn:
      "Third-generation Jamdani and breathable kora cotton weavers using natural Bengal indigo and madder dyes.",
    bioBn:
      "তিন প্রজন্মের জামদানি ও কোরা সুতির তাঁতি — প্রাকৃতিক নীল ও মঞ্জিষ্ঠা রঙে হাতে বোনা।",
    ratingAvg: 4.92,
    status: "approved",
  },
  {
    id: "52222222-2222-4222-8222-222222222222",
    slug: "padma-kantha-jessore",
    nameEn: "Padma Kantha Guild",
    nameBn: "পদ্মা নকশী কাঁথা সংঘ",
    regionEn: "Jhikargacha, Jashore",
    regionBn: "ঝিকরগাছা, যশোর",
    bioEn:
      "14 women artisans hand-stitching heirloom Nakshi Kantha throws, clayware pairings, and regional gifts.",
    bioBn:
      "ঝিকরগাছার ১৪ জন নারী শিল্পীর হাতে সেলাই করা নকশী কাঁথা ও ঐতিহ্যবাহী কারুশিল্প।",
    ratingAvg: 4.95,
    status: "approved",
  },
  {
    id: "54444444-4444-4444-8444-444444444444",
    slug: "banik-brass-dhamrai",
    nameEn: "Banik Brass Workshop",
    nameBn: "বণিক কাঁসা-পিতল কর্মশালা",
    regionEn: "Dhamrai, Dhaka",
    regionBn: "ধামরাই, ঢাকা",
    bioEn:
      "Fourth-generation Dhamrai metalworkers keeping the 400-year-old lost-wax brass casting and hand-hammered patina craft alive.",
    bioBn:
      "ধামরাইয়ের ৪০০ বছরের ঐতিহ্যবাহী মোম-ছাঁচ ও হাতে পেটানো কাঁসা-পিতলের কারিগর — চার প্রজন্ম ধরে।",
    ratingAvg: 4.91,
    status: "approved",
  },
];

/**
 * Loads identity-verified approved workshops via the read-only `haat_anon` RLS pool.
 */
export async function getApprovedSellers(): Promise<{
  makers: StorefrontMaker[];
  source: "postgres_rls" | "static_fallback";
}> {
  if (process.env.SKIP_ENV_VALIDATION === "1") {
    return { makers: FALLBACK_MAKERS, source: "static_fallback" };
  }

  try {
    const rows = await asAnon((tx) =>
      tx
        .select({
          id: sellers.id,
          slug: sellers.slug,
          nameEn: sellers.name,
          nameBn: sellers.nameBn,
          regionEn: sellers.regionEn,
          regionBn: sellers.regionBn,
          bioEn: sellers.bioEn,
          bioBn: sellers.bioBn,
          ratingAvg: sellers.ratingAvg,
          status: sellers.status,
        })
        .from(sellers)
        .orderBy(asc(sellers.createdAt))
        .limit(50)
    );

    if (rows.length === 0) {
      return { makers: FALLBACK_MAKERS, source: "static_fallback" };
    }

    return {
      makers: rows.map((row) => ({
        ...row,
        ratingAvg: Number(row.ratingAvg),
      })),
      source: "postgres_rls",
    };
  } catch (err) {
    console.error("[catalog/queries] Failed to query approved sellers:", err);
    return { makers: FALLBACK_MAKERS, source: "static_fallback" };
  }
}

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

/** Minimal catalog projection rendered by the search typeahead. */
export interface PublicSearchIndexEntry {
  id: string;
  slug: string;
  titleEn: string;
  titleBn: string;
  basePricePaisa: number;
  categorySlug: string;
  categoryNameEn: string;
  categoryNameBn: string;
  craftOriginEn: string;
  craftOriginBn: string;
  makerEn: string;
  heroUrl: string;
}

const DEFAULT_HERO_URL = "/assets/products/jamdani-saree-hero.webp";

function staticPublicSearchIndex(): PublicSearchIndexEntry[] {
  const categoryBySlug = new Map(DEMO_CATEGORIES.map((c) => [c.slug, c]));
  return ALL_DEMO_PRODUCTS.map((product) => {
    const category = categoryBySlug.get(product.categorySlug);
    return {
      id: product.id,
      slug: product.slug,
      titleEn: product.titleEn,
      titleBn: product.titleBn,
      basePricePaisa: product.pricePaisa,
      categorySlug: product.categorySlug,
      categoryNameEn:
        category?.nameEn ?? product.categorySlug.replace(/-/g, " "),
      categoryNameBn: category?.nameBn ?? "",
      craftOriginEn: product.craftOriginEn,
      craftOriginBn: product.craftOriginBn,
      makerEn: product.makerEn,
      heroUrl: product.heroImage || DEFAULT_HERO_URL,
    };
  });
}

/**
 * Lightweight public catalog search index (P1-2) for `/api/search/suggest`.
 *
 * Selects only the columns the typeahead renders through the read-only
 * `haat_anon` RLS pool (ADR-008) — no variants, no inventory, no descriptions
 * and only the single `hero` image row instead of the whole `product_images`
 * set — so the suggestion endpoint stays cheap enough to cache.
 */
export async function getPublicSearchIndex(): Promise<{
  items: PublicSearchIndexEntry[];
  source: "postgres_rls" | "static_fallback";
}> {
  if (process.env.SKIP_ENV_VALIDATION === "1") {
    return { items: staticPublicSearchIndex(), source: "static_fallback" };
  }

  try {
    const items = await asAnon(async (tx) => {
      const rows = await tx
        .select({
          id: products.id,
          slug: products.slug,
          titleEn: products.titleEn,
          titleBn: products.titleBn,
          basePricePaisa: products.basePricePaisa,
          categorySlug: categories.slug,
          categoryNameEn: categories.nameEn,
          categoryNameBn: categories.nameBn,
          craftOriginEn: products.craftOriginEn,
          craftOriginBn: products.craftOriginBn,
          makerEn: sellers.name,
        })
        .from(products)
        .innerJoin(sellers, eq(sellers.id, products.sellerId))
        .innerJoin(categories, eq(categories.id, products.categoryId))
        .where(
          and(eq(products.status, "active"), eq(sellers.status, "approved"))
        )
        .orderBy(desc(products.isFeatured), desc(products.createdAt))
        .limit(250);

      if (rows.length === 0) return [];

      const heroRows = await tx
        .select({
          productId: productImages.productId,
          url: productImages.url,
        })
        .from(productImages)
        .where(
          and(
            inArray(
              productImages.productId,
              rows.map((row) => row.id)
            ),
            eq(productImages.kind, "hero")
          )
        )
        .orderBy(asc(productImages.position));

      const heroUrlByProductId = new Map<string, string>();
      for (const row of heroRows) {
        // heroRows is ordered by ascending `position`, so the first row wins:
        // the lowest-position hero image must not be overwritten by a later one.
        if (!heroUrlByProductId.has(row.productId)) {
          heroUrlByProductId.set(row.productId, row.url);
        }
      }

      return rows.map(
        (row): PublicSearchIndexEntry => ({
          ...row,
          heroUrl: heroUrlByProductId.get(row.id) ?? DEFAULT_HERO_URL,
        })
      );
    });

    // Only SKIP_ENV_VALIDATION === "1" may serve the static demo index — an
    // empty live DB must stay an empty live result instead of silently
    // serving demo products that route.ts would cache for 90s (P1-2).
    if (items.length === 0 && process.env.SKIP_ENV_VALIDATION === "1") {
      return { items: staticPublicSearchIndex(), source: "static_fallback" };
    }

    return { items, source: "postgres_rls" };
  } catch (err) {
    console.error("[catalog/queries] Failed to query public search index:", err);
    // A live DB failure must propagate so /api/search/suggest answers
    // HTTP 500 Cache-Control: no-store instead of caching empty 200 OK
    // suggestions for 90s (30s fresh + 60s stale-while-revalidate).
    if (process.env.SKIP_ENV_VALIDATION !== "1") throw err;
    return { items: staticPublicSearchIndex(), source: "static_fallback" };
  }
}
