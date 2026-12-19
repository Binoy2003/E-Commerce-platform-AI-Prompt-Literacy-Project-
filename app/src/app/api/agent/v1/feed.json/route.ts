import { NextResponse } from "next/server";
import {
  getPublicSearchIndex,
  type PublicSearchIndexEntry,
} from "@/modules/catalog/queries";
import { consumeRateLimit, extractClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const FEED_CACHE_CONTROL = "public, s-maxage=60, stale-while-revalidate=120";
const NO_STORE = "no-store";
const FEED_RATE_LIMIT = 120;
const FEED_RATE_WINDOW_SECONDS = 60;

interface PublicFeedItem {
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

function toPublicFeedItem(item: PublicSearchIndexEntry): PublicFeedItem {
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

async function handleFeedRequest(request: Request): Promise<NextResponse> {
  const ip = extractClientIp(request);
  const rateLimit = await consumeRateLimit(
    `agent:feed:ip:${ip}`,
    FEED_RATE_LIMIT,
    FEED_RATE_WINDOW_SECONDS
  );
  if (!rateLimit.allowed) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((rateLimit.resetAt.getTime() - Date.now()) / 1000)
    );
    return NextResponse.json(
      { error: "Too many agent feed requests. Please try again shortly." },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfterSeconds),
          "Cache-Control": NO_STORE,
        },
      }
    );
  }

  const { items } = await getPublicSearchIndex();
  const publicItems = items.map(toPublicFeedItem);

  return NextResponse.json(
    {
      version: "1.0",
      currency: "BDT",
      count: publicItems.length,
      items: publicItems,
    },
    { headers: { "Cache-Control": FEED_CACHE_CONTROL } }
  );
}

export async function GET(request: Request) {
  try {
    return await handleFeedRequest(request);
  } catch (err) {
    console.error("[agent/feed] Unexpected feed failure:", err);
    return NextResponse.json(
      { error: "Agent product feed is temporarily unavailable." },
      { status: 500, headers: { "Cache-Control": NO_STORE } }
    );
  }
}
