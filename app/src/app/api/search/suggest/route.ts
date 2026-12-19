import { NextResponse } from "next/server";
import { z } from "zod";
import { and, asc, eq, inArray } from "drizzle-orm";
import { asAnon } from "@/db";
import {
  categories,
  productImages,
  products,
  sellers,
} from "@/db/schema";
import {
  ALL_DEMO_PRODUCTS,
  DEMO_CATEGORIES,
} from "@/modules/catalog/demo-catalog";
import {
  normalizeSearchQuery,
  scoreProductSearchMatch,
} from "@/lib/search-normalize";
import { consumeRateLimit, extractClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const suggestionsQuerySchema = z.object({
  q: z.string().trim().min(1).max(80),
  limit: z.coerce.number().int().min(1).max(20).default(8),
});

interface CatalogSearchRow {
  id: string;
  slug: string;
  titleEn: string;
  titleBn: string;
  pricePaisa: number;
  heroUrl: string;
  categorySlug: string;
  categoryNameEn: string;
  categoryNameBn: string;
  sellerName: string;
  district: string;
}

interface SuggestionItem {
  id: string;
  slug: string;
  titleEn: string;
  titleBn: string;
  pricePaisa: number;
  heroUrl: string;
  categorySlug: string;
  sellerName: string;
}

const FALLBACK_HERO_URL = "/assets/products/jamdani-saree-hero.webp";

function fallbackCatalogRows(): CatalogSearchRow[] {
  const categoryBySlug = new Map(DEMO_CATEGORIES.map((category) => [category.slug, category]));
  return ALL_DEMO_PRODUCTS.map((product) => {
    const category = categoryBySlug.get(product.categorySlug);
    return {
      id: product.id,
      slug: product.slug,
      titleEn: product.titleEn,
      titleBn: product.titleBn,
      pricePaisa: product.pricePaisa,
      heroUrl: product.heroImage,
      categorySlug: product.categorySlug,
      categoryNameEn: category?.nameEn ?? product.categorySlug.replace(/-/g, " "),
      categoryNameBn: category?.nameBn ?? "",
      sellerName: product.makerEn,
      district: product.craftOriginEn,
    };
  });
}

async function loadCatalogSearchRows(): Promise<CatalogSearchRow[]> {
  if (process.env.SKIP_ENV_VALIDATION === "1") {
    return fallbackCatalogRows();
  }

  try {
    return await asAnon(async (tx) => {
      const rows = await tx
        .select({
          id: products.id,
          slug: products.slug,
          titleEn: products.titleEn,
          titleBn: products.titleBn,
          pricePaisa: products.basePricePaisa,
          categorySlug: categories.slug,
          categoryNameEn: categories.nameEn,
          categoryNameBn: categories.nameBn,
          sellerName: sellers.name,
          district: sellers.regionEn,
        })
        .from(products)
        .innerJoin(sellers, eq(sellers.id, products.sellerId))
        .innerJoin(categories, eq(categories.id, products.categoryId))
        .where(and(eq(products.status, "active"), eq(sellers.status, "approved")))
        .limit(500);

      if (rows.length === 0) return [];

      const productIds = rows.map((row) => row.id);
      const images = await tx
        .select({
          productId: productImages.productId,
          url: productImages.url,
          kind: productImages.kind,
        })
        .from(productImages)
        .where(inArray(productImages.productId, productIds))
        .orderBy(asc(productImages.position));

      const firstImageByProduct = new Map<string, string>();
      const heroImageByProduct = new Map<string, string>();
      for (const image of images) {
        if (!firstImageByProduct.has(image.productId)) {
          firstImageByProduct.set(image.productId, image.url);
        }
        if (image.kind === "hero" && !heroImageByProduct.has(image.productId)) {
          heroImageByProduct.set(image.productId, image.url);
        }
      }

      return rows.map((row) => ({
        ...row,
        heroUrl:
          heroImageByProduct.get(row.id) ??
          firstImageByProduct.get(row.id) ??
          FALLBACK_HERO_URL,
      }));
    });
  } catch (err) {
    console.error("[api/search/suggest] Failed to query catalog; using static fallback:", err);
    return fallbackCatalogRows();
  }
}

export async function GET(request: Request) {
  const ip = extractClientIp(request);
  const rateLimit = await consumeRateLimit(`search:suggest:ip:${ip}`, 60, 60);
  if (!rateLimit.allowed) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((rateLimit.resetAt.getTime() - Date.now()) / 1000)
    );
    return NextResponse.json(
      { error: "Too many search requests. Please try again shortly." },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfterSeconds),
          "Cache-Control": "no-store",
        },
      }
    );
  }

  const url = new URL(request.url);
  const rawQ = url.searchParams.get("q") ?? "";
  const rawLimit = url.searchParams.get("limit");
  const parsed = suggestionsQuerySchema.safeParse({
    q: rawQ,
    ...(rawLimit !== null ? { limit: rawLimit } : {}),
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Query must be 1-80 characters and limit between 1 and 20." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const { q, limit } = parsed.data;
  const { normalized: normalizedQuery } = normalizeSearchQuery(q);

  if (!normalizedQuery) {
    return NextResponse.json(
      { suggestions: [], normalizedQuery: "" },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const catalogRows = await loadCatalogSearchRows();

  const suggestions: SuggestionItem[] = catalogRows
    .map((row) => ({
      row,
      score: scoreProductSearchMatch(q, {
        titleEn: row.titleEn,
        titleBn: row.titleBn,
        categoryNameEn: row.categoryNameEn,
        categoryNameBn: row.categoryNameBn,
        district: row.district,
        slug: row.slug,
      }),
    }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ row }) => ({
      id: row.id,
      slug: row.slug,
      titleEn: row.titleEn,
      titleBn: row.titleBn,
      pricePaisa: row.pricePaisa,
      heroUrl: row.heroUrl,
      categorySlug: row.categorySlug,
      sellerName: row.sellerName,
    }));

  return NextResponse.json(
    { suggestions, normalizedQuery },
    { headers: { "Cache-Control": "no-store" } }
  );
}
