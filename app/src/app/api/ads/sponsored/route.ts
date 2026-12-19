import { NextResponse } from "next/server";
import { and, desc, eq, gte, isNull, lt, lte, or } from "drizzle-orm";
import { asAnon } from "@/db";
import { adCampaigns, products, sellers } from "@/db/schema";
import { AD_PLACEMENTS, type AdPlacement } from "@/lib/ad-market-schema";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;
const PUBLIC_CACHE_HEADERS = { "Cache-Control": "public, s-maxage=30" } as const;
const DEFAULT_LIMIT = 4;
const MAX_LIMIT = 20;

function publicError(title: string, status: number): NextResponse {
  return NextResponse.json({ title, status }, { status, headers: NO_STORE_HEADERS });
}

/**
 * GET /api/ads/sponsored?placement=<placement>&limit=4
 * Public read via the `haat_anon` RLS pool. Returns active campaigns ranked by
 * bid_cpc_paisa DESC with zero private/tenant/billing fields.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const rawPlacement = searchParams.get("placement");
  let placement: AdPlacement | undefined;

  if (rawPlacement !== null && rawPlacement.trim() !== "") {
    const matched = AD_PLACEMENTS.find((item) => item === rawPlacement.trim());
    if (!matched) {
      return publicError("Invalid placement", 400);
    }
    placement = matched;
  }

  const rawLimit = searchParams.get("limit");
  let limit = DEFAULT_LIMIT;

  if (rawLimit !== null && rawLimit.trim() !== "") {
    const parsedLimit = Number(rawLimit);
    if (
      !Number.isInteger(parsedLimit) ||
      parsedLimit < 1 ||
      parsedLimit > MAX_LIMIT
    ) {
      return publicError(`limit must be an integer between 1 and ${MAX_LIMIT}`, 400);
    }
    limit = parsedLimit;
  }

  const now = new Date();

  try {
    const campaigns = await asAnon(async (tx) => {
      const whereClause = and(
        eq(adCampaigns.status, "active"),
        lt(adCampaigns.spentPaisa, adCampaigns.totalBudgetPaisa),
        eq(sellers.status, "approved"),
        eq(products.status, "active"),
        placement ? eq(adCampaigns.placement, placement) : undefined,
        or(isNull(adCampaigns.startsAt), lte(adCampaigns.startsAt, now)),
        or(isNull(adCampaigns.endsAt), gte(adCampaigns.endsAt, now))
      );

      return tx
        .select({
          id: adCampaigns.id,
          productId: adCampaigns.productId,
          title: adCampaigns.title,
          placement: adCampaigns.placement,
        })
        .from(adCampaigns)
        .innerJoin(sellers, eq(sellers.id, adCampaigns.sellerId))
        .innerJoin(products, eq(products.id, adCampaigns.productId))
        .where(whereClause)
        .orderBy(
          desc(adCampaigns.bidCpcPaisa),
          desc(adCampaigns.createdAt)
        )
        .limit(limit);
    });

    return NextResponse.json(
      { campaigns },
      { headers: PUBLIC_CACHE_HEADERS }
    );
  } catch (err: unknown) {
    console.error("[api/ads/sponsored] GET error:", err);
    return NextResponse.json(
      { title: "Could not load sponsored campaigns", status: 500 },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
