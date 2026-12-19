import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { asUser } from "@/db";
import { adCampaigns, products, profiles, sellers } from "@/db/schema";
import { createAdCampaignSchema } from "@/lib/ad-market-schema";
import { assertSameOriginJson, consumeRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

const campaignFields = {
  id: adCampaigns.id,
  sellerId: adCampaigns.sellerId,
  productId: adCampaigns.productId,
  title: adCampaigns.title,
  placement: adCampaigns.placement,
  bidCpcPaisa: adCampaigns.bidCpcPaisa,
  dailyBudgetPaisa: adCampaigns.dailyBudgetPaisa,
  totalBudgetPaisa: adCampaigns.totalBudgetPaisa,
  spentPaisa: adCampaigns.spentPaisa,
  impressions: adCampaigns.impressions,
  clicks: adCampaigns.clicks,
  conversions: adCampaigns.conversions,
  status: adCampaigns.status,
  rejectionReason: adCampaigns.rejectionReason,
  startsAt: adCampaigns.startsAt,
  endsAt: adCampaigns.endsAt,
  createdAt: adCampaigns.createdAt,
  updatedAt: adCampaigns.updatedAt,
};

type CampaignRow = {
  id: string;
  sellerId: string;
  productId: string;
  title: string;
  placement: string;
  bidCpcPaisa: number;
  dailyBudgetPaisa: number;
  totalBudgetPaisa: number;
  spentPaisa: number;
  impressions: number;
  clicks: number;
  conversions: number;
  status: string;
  rejectionReason: string | null;
  startsAt: Date | null;
  endsAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

type ListCampaignsResult =
  | { kind: "ok"; campaigns: CampaignRow[] }
  | { kind: "forbidden" };

type CreateCampaignResult =
  | { kind: "created"; campaign: CampaignRow }
  | { kind: "forbidden" }
  | { kind: "no_seller" }
  | { kind: "product_not_found" }
  | { kind: "product_not_owned" };

/**
 * GET /api/ads/campaigns
 * Lists the caller's seller campaigns, or all campaigns for manager/admin.
 */
export async function GET() {
  const session = await auth();
  const userId = session?.user?.id;
  const sessionRole = session?.user?.role;

  if (!userId || !sessionRole) {
    return NextResponse.json(
      { title: "Unauthorized", status: 401 },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  if (
    sessionRole !== "seller" &&
    sessionRole !== "manager" &&
    sessionRole !== "admin"
  ) {
    return NextResponse.json(
      { title: "Forbidden: seller, manager, or admin role required", status: 403 },
      { status: 403, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const result = await asUser<ListCampaignsResult>(
      { userId, role: sessionRole },
      async (tx) => {
        // Verify live profile.role inside the transaction (P1-6).
        const [profile] = await tx
          .select({ role: profiles.role })
          .from(profiles)
          .where(eq(profiles.id, userId))
          .limit(1);

        if (
          !profile ||
          (profile.role !== "seller" &&
            profile.role !== "manager" &&
            profile.role !== "admin")
        ) {
          return { kind: "forbidden" };
        }

        if (profile.role === "seller") {
          const [ownSeller] = await tx
            .select({ id: sellers.id })
            .from(sellers)
            .where(eq(sellers.ownerId, userId))
            .limit(1);

          if (!ownSeller) {
            return { kind: "ok", campaigns: [] };
          }

          const rows = await tx
            .select(campaignFields)
            .from(adCampaigns)
            .where(eq(adCampaigns.sellerId, ownSeller.id))
            .orderBy(desc(adCampaigns.createdAt));

          return { kind: "ok", campaigns: rows };
        }

        const rows = await tx
          .select(campaignFields)
          .from(adCampaigns)
          .orderBy(desc(adCampaigns.createdAt));

        return { kind: "ok", campaigns: rows };
      }
    );

    if (result.kind === "forbidden") {
      return NextResponse.json(
        { title: "Forbidden: seller, manager, or admin role required", status: 403 },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.json(
      { campaigns: result.campaigns },
      { headers: NO_STORE_HEADERS }
    );
  } catch (err: unknown) {
    const errWithCode = err as
      | { code?: string; cause?: { code?: string } }
      | null;
    const pgCode = errWithCode?.code ?? errWithCode?.cause?.code;

    if (pgCode === "42501") {
      return NextResponse.json(
        { title: "Forbidden: campaign access denied", status: 403 },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    console.error("[api/ads/campaigns] GET error:", err);
    return NextResponse.json(
      { title: "Could not load ad campaigns", status: 500 },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

/**
 * POST /api/ads/campaigns
 * Seller/admin creates a pending campaign after verifying product ownership
 * and budget rules. Moderation happens separately in /api/ads/moderate.
 */
export async function POST(request: Request) {
  const originErr = assertSameOriginJson(request);
  if (originErr) {
    return NextResponse.json(
      { title: originErr, status: 400 },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const session = await auth();
  const userId = session?.user?.id;
  const sessionRole = session?.user?.role;

  if (!userId || !sessionRole) {
    return NextResponse.json(
      { title: "Unauthorized", status: 401 },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  if (sessionRole !== "seller" && sessionRole !== "admin") {
    return NextResponse.json(
      { title: "Forbidden: seller or admin role required", status: 403 },
      { status: 403, headers: NO_STORE_HEADERS }
    );
  }

  const rl = await consumeRateLimit(`ads:campaigns:create:${userId}`, 20, 300);
  if (!rl.allowed) {
    return NextResponse.json(
      { title: "Too many campaign submissions. Please wait a moment.", status: 429 },
      { status: 429, headers: NO_STORE_HEADERS }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { title: "Malformed JSON body", status: 400 },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const parsed = createAdCampaignSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        title: "Invalid campaign fields",
        status: 400,
        errors: parsed.error.flatten().fieldErrors,
      },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const data = parsed.data;

  try {
    const result = await asUser<CreateCampaignResult>(
      { userId, role: sessionRole },
      async (tx) => {
        const [profile] = await tx
          .select({ role: profiles.role })
          .from(profiles)
          .where(eq(profiles.id, userId))
          .limit(1);

        if (
          !profile ||
          (profile.role !== "seller" && profile.role !== "admin")
        ) {
          return { kind: "forbidden" };
        }

        let sellerId: string;

        if (profile.role === "seller") {
          const [ownSeller] = await tx
            .select({ id: sellers.id })
            .from(sellers)
            .where(
              and(
                eq(sellers.ownerId, userId),
                eq(sellers.status, "approved")
              )
            )
            .limit(1);

          if (!ownSeller) {
            return { kind: "no_seller" };
          }

          const [product] = await tx
            .select({ id: products.id, sellerId: products.sellerId })
            .from(products)
            .where(eq(products.id, data.productId))
            .limit(1);

          if (!product) {
            return { kind: "product_not_found" };
          }

          if (product.sellerId !== ownSeller.id) {
            return { kind: "product_not_owned" };
          }

          sellerId = ownSeller.id;
        } else {
          const [product] = await tx
            .select({ id: products.id, sellerId: products.sellerId })
            .from(products)
            .where(eq(products.id, data.productId))
            .limit(1);

          if (!product) {
            return { kind: "product_not_found" };
          }

          sellerId = product.sellerId;
        }

        const [created] = await tx
          .insert(adCampaigns)
          .values({
            sellerId,
            productId: data.productId,
            title: data.title,
            placement: data.placement,
            bidCpcPaisa: data.bidCpcPaisa,
            dailyBudgetPaisa: data.dailyBudgetPaisa,
            totalBudgetPaisa: data.totalBudgetPaisa,
            status: "pending",
            startsAt: data.startsAt ? new Date(data.startsAt) : null,
            endsAt: data.endsAt ? new Date(data.endsAt) : null,
          })
          .returning(campaignFields);

        if (!created) {
          throw new Error("Ad campaign insert returned no row");
        }

        return { kind: "created", campaign: created };
      }
    );

    switch (result.kind) {
      case "forbidden":
        return NextResponse.json(
          { title: "Forbidden: seller or admin role required", status: 403 },
          { status: 403, headers: NO_STORE_HEADERS }
        );
      case "no_seller":
        return NextResponse.json(
          {
            title:
              "An approved seller workshop profile is required before creating ad campaigns.",
            status: 403,
          },
          { status: 403, headers: NO_STORE_HEADERS }
        );
      case "product_not_found":
        return NextResponse.json(
          { title: "Product not found", status: 404 },
          { status: 404, headers: NO_STORE_HEADERS }
        );
      case "product_not_owned":
        return NextResponse.json(
          {
            title: "Forbidden: product does not belong to your seller workshop",
            status: 403,
          },
          { status: 403, headers: NO_STORE_HEADERS }
        );
      case "created":
        return NextResponse.json(
          { campaign: result.campaign },
          { status: 201, headers: NO_STORE_HEADERS }
        );
    }
  } catch (err: unknown) {
    const errWithCode = err as
      | { code?: string; cause?: { code?: string } }
      | null;
    const pgCode = errWithCode?.code ?? errWithCode?.cause?.code;

    if (pgCode === "42501") {
      return NextResponse.json(
        { title: "Forbidden: campaign creation denied", status: 403 },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }
    if (pgCode === "23503") {
      return NextResponse.json(
        { title: "Invalid product or seller reference", status: 400 },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }
    if (pgCode === "23514") {
      return NextResponse.json(
        { title: "Campaign budget or placement violates constraints", status: 400 },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    console.error("[api/ads/campaigns] POST error:", err);
    return NextResponse.json(
      { title: "Could not create ad campaign", status: 500 },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
