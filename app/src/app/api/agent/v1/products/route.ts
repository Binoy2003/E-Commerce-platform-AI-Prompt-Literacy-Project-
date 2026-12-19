import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getPublicSearchIndex,
  type PublicSearchIndexEntry,
} from "@/modules/catalog/queries";
import { createSearchQueryMatcher } from "@/lib/search-normalize";
import { consumeRateLimit, extractClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const PRODUCTS_CACHE_CONTROL = "public, s-maxage=30, stale-while-revalidate=60";
const NO_STORE = "no-store";
const PRODUCTS_RATE_LIMIT = 90;
const PRODUCTS_RATE_WINDOW_SECONDS = 60;

const productsQuerySchema = z.object({
  q: z.string().trim().max(80).default(""),
  category: z
    .string()
    .trim()
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

interface PublicProductItem {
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

function toPublicProductItem(item: PublicSearchIndexEntry): PublicProductItem {
  return {
    id: item.id,
    slug: item.slug,
    titleEn: item.titleEn,
    titleBn: item.titleBn,
    basePricePaisa: item.basePricePaisa,
    categorySlug: item.categorySlug,
    categoryNameEn: item.categoryNameEn,
    categoryNameBn: item.categoryNameBn,
    craftOriginEn: item.craftOriginEn,
    craftOriginBn: item.craftOriginBn,
    makerEn: item.makerEn,
    heroUrl: item.heroUrl,
  };
}

async function handleProductsRequest(request: Request): Promise<NextResponse> {
  const ip = extractClientIp(request);
  const rateLimit = await consumeRateLimit(
    `agent:products:ip:${ip}`,
    PRODUCTS_RATE_LIMIT,
    PRODUCTS_RATE_WINDOW_SECONDS
  );
  if (!rateLimit.allowed) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((rateLimit.resetAt.getTime() - Date.now()) / 1000)
    );
    return NextResponse.json(
      { error: "Too many agent product requests. Please try again shortly." },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfterSeconds),
          "Cache-Control": NO_STORE,
        },
      }
    );
  }

  const url = new URL(request.url);
  const rawQ = url.searchParams.get("q") ?? "";
  const rawCategory = url.searchParams.get("category");
  const rawLimit = url.searchParams.get("limit");

  const parsed = productsQuerySchema.safeParse({
    q: rawQ,
    ...(rawCategory !== null && rawCategory.trim() !== ""
      ? { category: rawCategory.trim().toLowerCase() }
      : {}),
    ...(rawLimit !== null && rawLimit.trim() !== ""
      ? { limit: rawLimit }
      : {}),
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          "Invalid query: q must be at most 80 characters, category must be a slug, and limit must be between 1 and 50.",
      },
      { status: 400, headers: { "Cache-Control": NO_STORE } }
    );
  }

  const { q, category, limit } = parsed.data;
  const matcher = createSearchQueryMatcher(q);
  const { items: catalogItems } = await getPublicSearchIndex();

  const categoryFiltered = category
    ? catalogItems.filter((item) => item.categorySlug === category)
    : catalogItems;

  const ranked = matcher.normalized
    ? categoryFiltered
        .map((product) => ({
          product,
          score: matcher({
            titleEn: product.titleEn,
            titleBn: product.titleBn,
            categoryNameEn: product.categoryNameEn,
            categoryNameBn: product.categoryNameBn,
            district: `${product.craftOriginEn} ${product.craftOriginBn}`,
            slug: product.slug,
          }),
        }))
        .filter((entry) => entry.score > 0)
        .sort((a, b) => b.score - a.score)
    : categoryFiltered.map((product) => ({ product, score: 0 }));

  const items = ranked
    .slice(0, limit)
    .map(({ product }) => toPublicProductItem(product));

  return NextResponse.json(
    {
      items,
      total: ranked.length,
      normalizedQuery: matcher.normalized,
    },
    { headers: { "Cache-Control": PRODUCTS_CACHE_CONTROL } }
  );
}

export async function GET(request: Request) {
  try {
    return await handleProductsRequest(request);
  } catch (err) {
    console.error("[agent/products] Unexpected product search failure:", err);
    return NextResponse.json(
      { error: "Agent product search is temporarily unavailable." },
      { status: 500, headers: { "Cache-Control": NO_STORE } }
    );
  }
}
