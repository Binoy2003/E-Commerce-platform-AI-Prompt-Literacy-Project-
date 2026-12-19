import { NextResponse } from "next/server";
import { z } from "zod";
import { getPublicSearchIndex } from "@/modules/catalog/queries";
import { createSearchQueryMatcher } from "@/lib/search-normalize";
import { consumeRateLimit, extractClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/** Shared-cache policy for successful suggestion payloads (P1-2). */
const SUGGEST_CACHE_CONTROL = "public, s-maxage=30, stale-while-revalidate=60";
const NO_STORE = "no-store";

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

async function handleSuggestRequest(request: Request): Promise<NextResponse> {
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
          "Cache-Control": NO_STORE,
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
      { status: 400, headers: { "Cache-Control": NO_STORE } }
    );
  }

  const { q, limit } = parsed.data;

  // Normalize the raw query exactly once (P1-2) instead of per catalog item.
  const matcher = createSearchQueryMatcher(q);
  if (!matcher.normalized) {
    return NextResponse.json(
      { suggestions: [], normalizedQuery: "" },
      { headers: { "Cache-Control": SUGGEST_CACHE_CONTROL } }
    );
  }

  // Lightweight public catalog projection — no variant/inventory/description
  // joins and only the hero image (P1-2).
  const { items: catalogItems } = await getPublicSearchIndex();

  const suggestions: SuggestionItem[] = catalogItems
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
    .slice(0, limit)
    .map(({ product }) => ({
      id: product.id,
      slug: product.slug,
      titleEn: product.titleEn,
      titleBn: product.titleBn,
      pricePaisa: product.basePricePaisa,
      heroUrl: product.heroUrl,
      categorySlug: product.categorySlug,
      sellerName: product.makerEn,
    }));

  return NextResponse.json(
    { suggestions, normalizedQuery: matcher.normalized },
    { headers: { "Cache-Control": SUGGEST_CACHE_CONTROL } }
  );
}

export async function GET(request: Request) {
  try {
    return await handleSuggestRequest(request);
  } catch (err) {
    console.error("[search/suggest] Unexpected suggestion failure:", err);
    return NextResponse.json(
      { error: "Search suggestions are temporarily unavailable." },
      { status: 500, headers: { "Cache-Control": NO_STORE } }
    );
  }
}
