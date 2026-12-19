import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getFeaturedStorefrontCategories,
  getFeaturedStorefrontProducts,
} from "@/modules/catalog/queries";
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

  // Public storefront catalog (active products from approved sellers, ADR-008 RLS).
  const [{ products: catalogProducts }, { categories: catalogCategories }] =
    await Promise.all([
      getFeaturedStorefrontProducts(),
      getFeaturedStorefrontCategories(),
    ]);

  const categoryBySlug = new Map(
    catalogCategories.map((category) => [category.slug, category])
  );

  const suggestions: SuggestionItem[] = catalogProducts
    .map((product) => ({
      product,
      score: scoreProductSearchMatch(q, {
        titleEn: product.titleEn,
        titleBn: product.titleBn,
        categoryNameEn: categoryBySlug.get(product.categorySlug)?.nameEn,
        categoryNameBn: categoryBySlug.get(product.categorySlug)?.nameBn,
        district: `${product.craftOriginEn} ${product.craftOriginBn}`,
        slug: product.slug,
      }),
    }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ product }) => ({
      id: product.id,
      slug: product.slug,
      titleEn: product.titleEn,
      titleBn: product.titleBn,
      pricePaisa: product.pricePaisa,
      heroUrl: product.heroImage,
      categorySlug: product.categorySlug,
      sellerName: product.makerEn,
    }));

  return NextResponse.json(
    { suggestions, normalizedQuery },
    { headers: { "Cache-Control": "no-store" } }
  );
}
